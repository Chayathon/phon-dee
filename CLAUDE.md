# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

- `npm run dev` — dev server at http://localhost:4000 (Turbopack; port is set in the script). Note: `next dev` rewrites the agent-rules block in `AGENTS.md`.
- `npm run build` — production build; also the main type-check gate (there is no separate `tsc` script).
- `npm run lint` — ESLint 9 flat config (`eslint.config.mjs`, `next/core-web-vitals` + `next/typescript`). Lint one file: `npx eslint app/page.tsx`.
- No test framework is set up yet.
- Prisma: the config file is named `prisma7.config.ts` (not the default `prisma.config.ts`), so the CLI won't pick it up automatically — pass `--config prisma7.config.ts` (e.g. `npx prisma migrate dev --config prisma7.config.ts`). It reads `DATABASE_URL` from `.env` (gitignored). After schema changes run `prisma generate` — the client is output to `app/generated/prisma` (gitignored), so a fresh checkout must generate it before anything compiles.

## Stack and project state

Next.js 16.4, React 19.3, TypeScript strict, Tailwind CSS v4, Prisma 7 on Postgres via the Neon driver adapter, shadcn/ui (`base-nova` style, built on `@base-ui/react`, lucide icons), LINE LIFF SDK (`@line/liff`, not wired up yet), npm.

Early-stage app ("phon-dee", a loan-management app with USER and ADMIN roles). Login is LINE LIFF (`app/(auth)/liff-login.tsx` → `loginWithLine` in `app/actions/auth.ts`).

## Architecture

- **Route groups:** `app/(main)/(user)/` (user-facing, `/home`) and `app/(main)/manage/` (admin, `/manage`). Each has its own layout wrapping `SidebarProvider` + a role-specific sidebar (`components/sidebar/user-sidebar.tsx` / `manage-sidebar.tsx`) + `SiteHeader`. Shared sidebar pieces are `nav-group`, `nav-menu`, `nav-user`.
- **Auth/role gating:** sessions are an HS256 JWT in the httpOnly `phondee_session` cookie (`lib/jwt.ts`, `lib/session.ts`; needs `SESSION_SECRET` ≥ 32 chars). `proxy.ts` (Next 16's replacement for `middleware.ts`) matches `/home/*` and `/manage/*`: no valid session → redirect to `/`; non-`ADMIN` on `/manage` → redirect to `/home`. That check uses the role baked into the JWT and is optimistic only — every server action and data read must call `isAdmin()` / `getSessionUser()` (`lib/guard.ts` re-reads the role from the DB).
- **Actions vs queries:** `app/actions/**` files with `"use server"` hold mutations only (each is a public POST endpoint). Reads for server components live in `*.queries.ts` files marked `import "server-only"`. Throw `ActionError` (`lib/action.ts`) for messages the user may see; `fail()` logs anything else and returns a generic message.
- **Data layer:** `prisma/schema.prisma` models `User` (`Role` enum), `Loan` (products with allowed `installments`, `Frequency`/`InterestMethod` enums), `LoanApplication` (`LoanApplicationStatus` enum), `Debt`, `Installment` (`paid` + `paidAt`), `Setting` (key/value), with real FK relations. Money columns are `Decimal @db.Decimal(12,2)`: convert with `.toNumber()` when reading (Decimal objects can't be passed to client components); writes accept numbers. `Loan.availableAmount` is a running balance maintained only through `lib/loan-balance.ts` (draw on debt creation, return principal on payment/deletion); multi-step writes on a debt or loan take a `lockRow(tx, ...)` `FOR UPDATE` lock first. Review generated migrations before applying — `migrate diff` drops and re-adds columns on type changes. Use the singleton client from `lib/prisma.ts` (`import prisma from "@/lib/prisma"`), which builds `PrismaClient` with the `PrismaNeon` adapter and caches on `globalThis` in dev.
- **UI:** shadcn components live in `components/ui` (config in `components.json`; aliases `@/components`, `@/lib/utils`, `@/hooks`). Add new ones with `npx shadcn add <name>`. Code style in app code is 4-space indent with double quotes (the scaffolded `layout.tsx`/`page.tsx` use 2 spaces).

Things that differ from older Next.js conventions — check `node_modules/next/dist/docs/` before relying on memory:

- **App Router only**, no `src/` directory. Path alias `@/*` maps to the repo root.
- **`cacheComponents: true`** and **`partialPrefetching: true`** are enabled in `next.config.ts`, which changes caching/rendering semantics (data fetching is dynamic by default; caching is opt-in via `"use cache"`, and uncached dynamic data must sit under `<Suspense>`). Read the caching docs before adding data fetching.
- `experimental.agentFeedback` is enabled.
- Route props use the globally generated helper types (e.g. `LayoutProps<"/">`, `PageProps<"/...">`) rather than hand-written prop interfaces.
- **Tailwind is wired through a Turbopack loader rule** (`@tailwindcss/turbopack` on `*.css` in `next.config.ts`), not PostCSS — there is no `postcss.config`. Theme tokens are defined with `@theme inline` in `app/globals.css` (CSS variables for background/foreground and the Geist fonts loaded via `next/font/google` in the root layout); there is no `tailwind.config` file.

## Agent skills

`.agents/skills/`, `.claude/skills/` and `.windsurf/skills/` contain vendored Prisma skills (tracked by `skills-lock.json`); they are tooling, not app code.
