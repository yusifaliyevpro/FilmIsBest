"use server";

import { err, ok } from "@/lib/action-helpers";
import { requireAdmin } from "@/lib/admin-auth";
import { type MovieSuggestionFormData, movieSuggestionSchema } from "@/lib/validation";
import { db } from "@/prisma/db";

export type ActionState = {
  success: boolean;
  data: Partial<MovieSuggestionFormData>;
  errors?: Partial<Record<keyof MovieSuggestionFormData, string>>;
};

export async function submitMovieSuggestion(_: ActionState, formData: FormData): Promise<ActionState> {
  const formDataObject = Object.fromEntries(formData);
  const result = movieSuggestionSchema.safeParse(formDataObject);

  if (!result.success) {
    const errors: ActionState["errors"] = {};
    for (const issue of result.error.issues) {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      const field = issue.path[0] as keyof MovieSuggestionFormData;
      errors[field] = issue.message;
    }

    return { success: false, data: formDataObject, errors };
  }

  try {
    await db.orm.public.MovieSuggestions.create(result.data);

    return { success: true, data: {} };
  } catch {
    return { success: false, data: {} };
  }
}

export async function removeMovieSuggestion(id: string) {
  await requireAdmin();

  try {
    const deleted = await db.orm.public.MovieSuggestions.where({ id }).deleteFirst();
    if (!deleted) return err("Movie suggestion not found!");
    return ok();
  } catch {
    return err("Failed to delete movie suggestion!");
  }
}

export async function updateMovieSuggestion(id: string, isAdded: boolean) {
  await requireAdmin();

  try {
    const updated = await db.orm.public.MovieSuggestions.where({ id }).updateFirst({ isAdded });
    if (!updated) return err("Movie suggestion not found!");
    return ok();
  } catch {
    return err("Failed to update movie suggestion!");
  }
}
