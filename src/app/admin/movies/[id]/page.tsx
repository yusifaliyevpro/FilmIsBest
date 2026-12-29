import type { Metadata } from "next";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { FiArrowLeft } from "react-icons/fi";
import AdminSignIn from "@/components/admin-signin";
import { DraftPlayer } from "@/components/draft-player";
import { getUnpublishedMovie } from "@/data/sanity/movies/drafts";
import { getAdminSession } from "@/lib/admin-auth";
import messages from "../../../../../messages/en.json";

export const metadata: Metadata = {
  title: "Unpublished movie",
  robots: { follow: false, index: false },
};

export default function UnpublishedMoviePage({ params }: PageProps<"/admin/movies/[id]">) {
  return (
    <Suspense>
      <UnpublishedMovieContent params={params} />
    </Suspense>
  );
}

async function UnpublishedMovieContent({ params }: Pick<PageProps<"/admin/movies/[id]">, "params">) {
  const [session, { id }] = await Promise.all([getAdminSession(), params]);
  if (!session) return <AdminSignIn />;

  const result = await getUnpublishedMovie(id);
  if (!result.ok) return <Notice>{result.error}</Notice>;

  const movie = result.data;
  if (!movie) return <Notice>This movie is already published or no longer exists.</Notice>;
  if (!movie.tmdbId) return <Notice>This movie has no TMDB ID yet. Fetch its data in Studio first.</Notice>;

  const details = [
    movie.releaseDate,
    movie.movieTime ? `${movie.movieTime} min` : null,
    movie.imdbpuan ? `IMDb ${movie.imdbpuan.toFixed(1)}` : null,
  ].filter(Boolean);

  return (
    <div className="w-full max-w-4xl px-1 pt-6 pb-20 sm:px-6">
      <BackLink />
      <div className="mt-6 flex flex-col items-center gap-2 px-3 text-center">
        <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-400">
          Not published
        </span>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{movie.filmName ?? "Untitled"}</h1>
        <p className="text-sm text-default-500">{details.join(" · ")}</p>
      </div>
      <DraftPlayer
        messages={{ MovieBar: messages.Movie.MovieBar }}
        movie={{
          filmName: movie.filmName ?? "Untitled",
          series: movie.series ?? false,
          tmdbId: movie.tmdbId,
          FraqmanLink: movie.FraqmanLink ?? "",
        }}
      />
      {movie.description && <p className="px-3 text-default-600">{movie.description}</p>}
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/admin"
      className="inline-flex items-center gap-2 px-3 text-sm text-default-500 transition-colors hover:text-foreground"
    >
      <FiArrowLeft /> Admin Console
    </Link>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-lg font-semibold">{children}</p>
      <BackLink />
    </div>
  );
}
