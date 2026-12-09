import { defineConfig } from "oxfmt";

export default defineConfig({
  printWidth: 120,
  // Prisma writes these files; keep them as generated
  ignorePatterns: ["prisma/migrations", "src/prisma/contract.json", "src/prisma/contract.d.ts"],
  sortTailwindcss: {
    stylesheet: "./src/app/globals.css",
    functions: ["cn"],
    attributes: ["classNames", "tw"],
  },
  sortImports: {
    newlinesBetween: false,
  },
});
