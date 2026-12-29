"use server";

import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "@/sanity/env";
import { isSanityProjectMember } from "@/sanity/lib/verifyUser";

const TMDB_API_KEY = process.env.TMDB_API_KEY;
const TMDB_API_BASE = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/original";

/** How many poster variants to upload to the asset library at most. */
const MAX_POSTERS = 5;

export type TmdbResult<T> =
  | { status: "ok"; data: T }
  | { status: "unauthorized" }
  | { status: "not-found" }
  | { status: "no-more"; assetId: string }
  | { status: "error"; message: string };

/** A resolved TMDB title. `mediaType` decides which endpoints apply below. */
type TmdbTitle = { id: number; poster_path: string | null; mediaType: "movie" | "tv" };

type TmdbVideo = {
  key: string;
  site: string;
  type: string;
  official: boolean;
  name: string;
};

/**
 * Resolves a TMDB title from an IMDb ID via the /find endpoint. The same IMDb ID
 * can be a movie or a series, so we check both result buckets — movies live in
 * `movie_results` and series in `tv_results` — and remember which one matched so
 * the caller hits the right `/movie/…` or `/tv/…` endpoints.
 */
async function findTmdbTitle(imdbID: string): Promise<TmdbTitle | null> {
  const res = await fetch(`${TMDB_API_BASE}/find/${imdbID}?external_source=imdb_id&api_key=${TMDB_API_KEY}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("[tmdb] find failed:", res.status, await res.text());
    return null;
  }
  const data: {
    movie_results?: Omit<TmdbTitle, "mediaType">[];
    tv_results?: Omit<TmdbTitle, "mediaType">[];
  } = await res.json();
  const movie = data.movie_results?.[0];
  if (movie) return { ...movie, mediaType: "movie" };
  const tv = data.tv_results?.[0];
  if (tv) return { ...tv, mediaType: "tv" };
  return null;
}

/**
 * Resolves the numeric TMDB id for an IMDb ID. Stored on the document so the
 * front-end players can be addressed by TMDB id (their canonical identifier).
 */
export async function getTmdbId(imdbID: string, token: string): Promise<TmdbResult<number>> {
  if (!TMDB_API_KEY) {
    console.error("[tmdb] TMDB_API_KEY is not set");
    return { status: "error", message: "TMDB_API_KEY is not configured on the server." };
  }

  const isMember = await isSanityProjectMember(token);
  if (!isMember) return { status: "unauthorized" };

  const title = await findTmdbTitle(imdbID);
  if (!title) return { status: "not-found" };

  return { status: "ok", data: title.id };
}

/**
 * Finds the official YouTube trailer ID for a film. Prefers a video flagged as
 * an official "Trailer", then any trailer, then a teaser, then anything.
 */
export async function getMovieTrailerId(imdbID: string, token: string): Promise<TmdbResult<string>> {
  if (!TMDB_API_KEY) {
    console.error("[tmdb] TMDB_API_KEY is not set");
    return { status: "error", message: "TMDB_API_KEY is not configured on the server." };
  }

  const isMember = await isSanityProjectMember(token);
  if (!isMember) return { status: "unauthorized" };

  const title = await findTmdbTitle(imdbID);
  if (!title) return { status: "not-found" };

  const res = await fetch(`${TMDB_API_BASE}/${title.mediaType}/${title.id}/videos?api_key=${TMDB_API_KEY}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("[tmdb] videos failed:", res.status, await res.text());
    return { status: "error", message: "Failed to fetch videos from TMDB." };
  }

  const data: { results?: TmdbVideo[] } = await res.json();
  const youtube = (data.results ?? []).filter((v) => v.site === "YouTube");

  const pick =
    youtube.find((v) => v.type === "Trailer" && v.official) ??
    youtube.find((v) => v.type === "Trailer") ??
    youtube.find((v) => v.type === "Teaser") ??
    youtube[0];

  if (!pick) return { status: "not-found" };

  console.log("[tmdb] picked trailer:", pick.name, pick.key);
  return { status: "ok", data: pick.key };
}

/**
 * Downloads the TMDB poster for a film and uploads it as a Sanity image asset
 * using the caller's token. The download and upload both happen server-side, so
 * no image bytes have to cross CORS in the browser.
 *
 * TMDB usually has several poster variants per film, so we upload up to
 * MAX_POSTERS of them to the asset library — they become selectable via the
 * field's built-in "Select" browser. The first asset id is returned so the
 * caller can patch it into the field straight away (so it's never empty). Once
 * every poster is uploaded, "no-more" carries the top-ranked one for reuse.
 */
export async function uploadMoviePosters(
  imdbID: string,
  token: string,
  filmName?: string,
): Promise<TmdbResult<{ assetIds: string[] }>> {
  if (!TMDB_API_KEY) {
    console.error("[tmdb] TMDB_API_KEY is not set");
    return { status: "error", message: "TMDB_API_KEY is not configured on the server." };
  }

  const isMember = await isSanityProjectMember(token);
  if (!isMember) return { status: "unauthorized" };

  const title = await findTmdbTitle(imdbID);
  if (!title) return { status: "not-found" };

  // Pull all poster variants; fall back to the single primary poster.
  let posterPaths: string[] = [];
  const imagesRes = await fetch(
    `${TMDB_API_BASE}/${title.mediaType}/${title.id}/images?api_key=${TMDB_API_KEY}&include_image_language=en,null`,
    { cache: "no-store" },
  );
  if (imagesRes.ok) {
    const data: { posters?: { file_path: string }[] } = await imagesRes.json();
    posterPaths = (data.posters ?? []).map((p) => p.file_path);
  } else {
    console.error("[tmdb] images failed:", imagesRes.status);
  }
  if (posterPaths.length === 0 && title.poster_path) posterPaths = [title.poster_path];
  if (posterPaths.length === 0) return { status: "not-found" };

  const writeClient = createClient({ projectId, dataset, apiVersion, token, useCdn: false });

  // Find which of these TMDB posters we've already uploaded (tagged via the
  // asset's `source`), so repeated clicks fetch the *next* batch instead of the
  // same ones.
  const alreadyUploaded = await writeClient.fetch<{ _id: string; path: string }[]>(
    `*[_type == "sanity.imageAsset" && source.name == "tmdb" && source.id in $ids]{ _id, "path": source.id }`,
    { ids: posterPaths },
  );
  const uploadedIds = new Map(alreadyUploaded.map((asset) => [asset.path, asset._id]));

  const remaining = posterPaths.filter((path) => !uploadedIds.has(path));
  if (remaining.length === 0) return { status: "no-more", assetId: uploadedIds.get(posterPaths[0])! };

  // Take the next batch, keeping TMDB's order (index 0 is the top-ranked of the
  // remaining posters).
  const selected = remaining.slice(0, MAX_POSTERS);

  const results = await Promise.all(
    selected.map(async (path) => {
      try {
        const imgRes = await fetch(`${TMDB_IMAGE_BASE}${path}`);
        if (!imgRes.ok) {
          console.error("[tmdb] poster download failed:", path, imgRes.status);
          return null;
        }
        const buffer = Buffer.from(await imgRes.arrayBuffer());
        const asset = await writeClient.assets.upload("image", buffer, {
          filename: `${imdbID}-${path.replace(/^\//, "")}`,
          title: filmName ? `${filmName} — poster` : `${imdbID} poster`,
          contentType: imgRes.headers.get("content-type") ?? "image/jpeg",
        });
        // Tag the asset with its TMDB source so the next fetch skips it. We patch
        // (rather than rely on the upload metadata) so it sticks even when Sanity
        // deduplicates to a pre-existing asset.
        await writeClient
          .patch(asset._id)
          .set({ source: { _type: "sanity.assetSourceData", name: "tmdb", id: path } })
          .commit();
        return asset._id;
      } catch (err) {
        console.error("[tmdb] poster upload failed:", path, err);
        return null;
      }
    }),
  );

  const assetIds = results.filter((id): id is string => Boolean(id));
  if (assetIds.length === 0) {
    return { status: "error", message: "Failed to upload posters to Sanity." };
  }

  console.log("[tmdb] uploaded poster assets:", assetIds);
  return { status: "ok", data: { assetIds } };
}
