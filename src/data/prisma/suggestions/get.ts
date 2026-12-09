"use server";

import { err, ok } from "@/lib/action-helpers";
import { requireAdmin } from "@/lib/admin-auth";
import { db } from "@/prisma/db";

export async function getAllMovieSuggestions() {
  try {
    await requireAdmin();
    const suggestions = await db.orm.public.MovieSuggestions.all();

    return ok(suggestions);
  } catch {
    return err("Failed to fetch movie suggestions!");
  }
}
