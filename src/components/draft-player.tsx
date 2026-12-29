"use client";

import { type Messages, NextIntlClientProvider } from "next-intl";
import type { ComponentProps } from "react";
import MovieBar from "@/components/movie-bar";

type DraftPlayerProps = {
  movie: ComponentProps<typeof MovieBar>["movie"];
  messages: Pick<Messages["Movie"], "MovieBar">;
};

// Must stay a client component: next-intl's server provider reads the [locale] param, which /admin doesn't have.
export function DraftPlayer({ movie, messages }: DraftPlayerProps) {
  return (
    <NextIntlClientProvider locale="en" messages={{ Movie: messages }}>
      <MovieBar movie={movie} />
    </NextIntlClientProvider>
  );
}
