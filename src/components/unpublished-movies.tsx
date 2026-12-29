import Link from "next/link";
import { FiPlay } from "react-icons/fi";
import SanityImage from "@/components/sanity-image";
import { getUnpublishedMovies } from "@/data/sanity/movies/drafts";

export async function UnpublishedMovies() {
  const result = await getUnpublishedMovies();

  if (!result.ok)
    return (
      <p className="rounded-2xl border border-zinc-800 bg-zinc-900 px-5 py-6 text-sm text-red-400">{result.error}</p>
    );

  if (result.data.length === 0)
    return (
      <p className="rounded-2xl border border-dashed border-zinc-700 px-5 py-6 text-center text-sm text-default-500">
        Nothing unpublished. Movies you add in Studio stay here until you publish them.
      </p>
    );

  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {result.data.map((movie) => (
        <li key={movie.id}>
          <Link
            href={`/admin/movies/${movie.id}`}
            className="group flex items-center gap-4 rounded-2xl border border-zinc-700 bg-zinc-900 p-3 transition-colors hover:border-zinc-600 hover:bg-zinc-800/60"
          >
            {movie.poster ? (
              <SanityImage
                src={movie.poster}
                width={56}
                height={84}
                alt=""
                className="h-21 w-14 shrink-0 rounded-lg object-cover"
              />
            ) : (
              <div className="h-21 w-14 shrink-0 rounded-lg bg-zinc-800" />
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="truncate font-medium text-foreground">{movie.filmName ?? "Untitled"}</p>
              <p className="text-sm text-default-500">
                {[movie.series ? "Series" : "Movie", movie.releaseDate].filter(Boolean).join(" · ")}
              </p>
            </div>
            <FiPlay className="mr-2 shrink-0 text-lg text-default-400 transition-colors group-hover:text-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
