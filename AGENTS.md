<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Prisma 8

- The contract is `prisma/contract.prisma`; migrations live in `prisma/migrations/`. After changing the contract run `pnpm prisma contract emit` and commit the emitted `src/prisma/contract.json` and `contract.d.ts` (there is no `prisma generate`).
- The client is `db` in `src/prisma/db.ts`; when code needs a model type, add it to `src/prisma/types.ts` as `Scalars<Models.public_X>`. Better Auth uses it through `prismaAdapter(db)` from `@prisma/orm-better-auth`, which must stay on the same version as `@prisma/orm-postgres`.
- Schema changes always go through migrations: `pnpm prisma contract emit`, `pnpm prisma migration plan --name <change>`, review its SQL, `pnpm prisma db migrate`, commit `prisma/migrations/`. Never use `prisma db update` or `db init` on the Neon DB; `db migrate` touches the real DB, so ask first.
- After changing Better Auth plugins or fields, check the contract with `pnpx auth@latest check`.
