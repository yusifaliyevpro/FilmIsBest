import "server-only";
import { err, ok } from "@/lib/action-helpers";
import { requireAdmin } from "@/lib/admin-auth";
import { serverEnv } from "@/lib/env.server";
import { client } from "@/sanity/lib/client";

// Drafts skip Studio validation, so any field can still be missing.
export type DraftMovie = {
  id: string;
  filmName: string | null;
  series: boolean | null;
  tmdbId: number | null;
  poster: string | null;
  posterlqip: string | null;
  releaseDate: number | null;
  movieTime: number | null;
  imdbpuan: number | null;
  description: string | null;
  FraqmanLink: string | null;
};

const DRAFT_MOVIE_PROJECTION = `{
  "id": string::split(_id, "drafts.")[1],
  filmName,
  series,
  tmdbId,
  "poster": poster.asset->url,
  "posterlqip": poster.asset->metadata.lqip,
  releaseDate,
  movieTime,
  imdbpuan,
  description,
  FraqmanLink
}`;

async function fetchDrafts<T>(query: string, params: Record<string, string> = {}) {
  try {
    await requireAdmin();
    const token = serverEnv.SANITY_API_READ_TOKEN;
    if (!token) return err("SANITY_API_READ_TOKEN is not set.");

    // Never add "use cache" here: drafts must not reach a shared cache.
    return ok(await client.withConfig({ token, perspective: "raw" }).fetch<T>(query, params));
  } catch (error) {
    console.error("[drafts]", error);
    return err("Failed to load unpublished movies.");
  }
}

/** Movies that exist only as a draft; pending edits of published movies are left out. */
export async function getUnpublishedMovies() {
  return fetchDrafts<DraftMovie[]>(`
    *[
      _type == "Movie-studio"
      && _id in path("drafts.**")
      && !defined(*[_id == string::split(^._id, "drafts.")[1]][0]._id)
    ] | order(_createdAt desc) ${DRAFT_MOVIE_PROJECTION}
  `);
}

export async function getUnpublishedMovie(id: string) {
  return fetchDrafts<DraftMovie | null>(`*[_type == "Movie-studio" && _id == $draftId][0] ${DRAFT_MOVIE_PROJECTION}`, {
    draftId: `drafts.${id}`,
  });
}
