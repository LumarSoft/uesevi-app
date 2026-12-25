# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is **pnpm** (`pnpm-lock.yaml`, `pnpm-workspace.yaml`).

```bash
pnpm dev      # next dev — http://localhost:3000
pnpm build    # next build
pnpm lint     # next lint (eslint-config-next)
pnpm start    # next start
pnpm test     # node --test test/*.test.mjs (Node's built-in runner, no dependencies)
```

Tests are minimal: `test/*.test.mjs` cover pure helpers only (affiliates search, Panel de
Pagos "Al día", the first-upload month, the Mejoras list…). They import the `.ts` file directly through
Node's type stripping, so a helper under test must not import other app files at runtime
(`import type` and npm packages are fine; `leerExcelDeclaracion.test.mjs` resolves `@/` with
`registerHooks`). There is no component/browser test setup.

**Before publishing, run `pnpm test`, `npx tsc --noEmit`, `pnpm lint` and `pnpm build`**: there is
no CI, and merging to `main` deploys to production on Vercel.

Production runs through a custom Node server under PM2, not `next start`:
`server.js` (custom `createServer` wrapper, hostname `uesevi.org.ar` in production) launched by
`ecosystem.config.cjs` (`pm2 start ecosystem.config.cjs --env production`).

## Environment

Single variable: `NEXT_PUBLIC_BASE_API_URL` — the base URL of the external REST API
(the production value is hardcoded in `ecosystem.config.cjs`). Read it through
`src/shared/providers/envProvider.ts` or `src/services/mysql/functions.ts`.

## What this app is

Front end for **UESEVI**, an Argentine security-guard union. It is a Next.js 14 App Router
client for a separate REST backend (no Next API routes, no database access from this repo —
`src/services/mysql/` is only an HTTP client despite the name). Everything is in Spanish:
code identifiers, comments, UI copy. Keep it that way.

Three audiences, three route trees:

| Tree | Users | Auth role |
|---|---|---|
| `src/app/(navbar)/` | public site (noticias, escalas, contacto, afiliaciones, alta-empresa) | none |
| `src/app/empresa/(sidebar)/` | member companies uploading DDJJ | `empresa` |
| `src/app/admin/(sidebar)/` | union staff | `admin` |

## Architecture

### Pages are thin; modules hold the work

`src/app/**/page.tsx` files are almost always `"use client"` shells that fetch with
`fetchData` in a `useEffect` and render a component from `src/modules/`. All real UI,
state and business logic lives under `src/modules/<Area>/<Feature>/`, each with
`index.tsx` plus local `components/`, `Table/Columns.tsx` + `Data-Table.tsx`
(TanStack Table), `Dialogs/`, and `helpers.ts`. Add a feature by creating a module
directory and a thin page that mounts it, plus an entry in
`src/shared/constants/side-nav-admin.ts` or `side-nav-company.ts`.

`src/shared/` holds cross-cutting code (types, stores, hooks, utils, Navbar/Sidebar/Header
components); `src/components/ui/` is shadcn/ui (see `components.json`, alias `@/components`,
base color zinc); `@/*` maps to `./src/*`.

### Data access

Every request goes through the five functions in `src/services/mysql/functions.ts`
(`fetchData`, `fetchOneRow`, `postData`, `updateData`, `deleteData`). They:

- prefix `NEXT_PUBLIC_BASE_API_URL`, attach `Authorization: Bearer <token>` from the Zustand store,
- substitute `:id` in endpoint strings (`fetchOneRow("companies/:id", 3)`),
- send **`FormData`** for POST/PUT (never JSON — do not set `Content-Type` yourself),
- normalize failures into `{ ok: false, status, statusCode, message, errors, data: null }`
  instead of throwing, so callers must check `result.ok`,
- on HTTP 401 log out and hard-redirect to `/admin/login` or `/loginempresa`, leaving a
  "sesión vencida" notice the login screen shows once (`shared/utils/sesionVencida.ts`).
  **Except login requests** (`login`, `login/...`): there a 401 means wrong password, so
  nothing is logged out or redirected and the form shows the API `message`.
- never `console.log` request bodies or responses: they carried passwords, the JWT and
  whole DDJJ with CUILs to the browser console. Log errors only.

`errors` carries the backend's row-by-row Excel validation detail; it is rendered by
`src/shared/components/StatementErrorsPanel.tsx`.

`@tanstack/react-query` and `zod` are installed but unused (`src/services/zod/zod.ts` is empty) —
data fetching is hand-rolled `useEffect` + `useState`. Follow the existing pattern rather
than introducing react-query for one screen.

### Auth

JWT only, no NextAuth session and **no middleware.ts**. `userStore`
(`src/shared/stores/userStore.ts`, Zustand + `persist` under key `auth-storage`) is the single
source of truth for the token — never read or write `localStorage` for auth directly.
`src/shared/utils/tokenUtils.ts` decodes the JWT client-side (`decodeJWT`, `isTokenExpired`,
`isAuthenticatedWithRole`). The role check runs in a `useEffect` inside the two `(sidebar)`
layouts and redirects; this is **UX only** — the real enforcement is the backend validating
the bearer token on every request.

## Domain rules that are easy to get wrong

**Declaración jurada (DDJJ)**: a company uploads a monthly Excel of employees; the system
computes union contributions. The upload/validation flow is
`src/modules/company/empleados/importacion/` with the column contract in
`constants/excelSchema.ts` (`REQUIRED_COLUMNS`, header keys are accent-stripped and
snake_cased: `categora`, `sueldo_bsico`). `src/shared/utils/validateStatementRows.ts` mirrors
the backend's `employeeImportValidation.js` so companies see per-row errors before uploading —
if backend validation changes, change both. The file is read by
`src/shared/utils/leerExcelDeclaracion.ts`: SheetJS drops cells holding a formula error, so they
look empty and would count as $0; `importesConError` tells them apart.

**Contributions**: aporte sindical 3% (affiliated only), FAS 1%, aporte solidario 2%
(non-affiliated only). Read the long comment block at the top of
`src/shared/utils/aportes.ts` before touching any contribution math. The solidario formula
is **versioned by the DDJJ's load date** (`declaraciones_juradas.fecha`), not by its period:
use `calcularAporteSolidarioPorPeriodo` for displaying existing declarations (table, totals,
PDF, admin and company alike) and `calcularAporteSolidario` for new uploads and
rectificaciones. Collapsing the two branches silently corrupts historical amounts. The
`presentismo` and `sueldo_basico` used are the **category** values frozen on the `sueldos`
row, not the salary the company declared.

**Antiguas / old-***: `src/modules/Admin/Antiguas/` and the `old-companies` / `old-statements`
/ `old-contracts` endpoints are a parallel legacy dataset with its own types
(`IOld*.ts`). Do not merge them with the current declaraciones code paths.

**Panel de Pagos** (`src/modules/Admin/PanelPagos/`): the summary cards toggle between
`mode=periodo` (accrual) and `mode=caja` (by actual payment date); the grid is deliberately
always by period. Month selects are labeled "mes (mes vencido)" via `mesConVencido`.
"Al día" means nothing owed in **any** year since 2025, not just the selected one: always go
through `estaAlDia` / `tienePendientes` / `tieneSinDdjj` in `helpers.ts`, which read the API's
`deuda_otros_anios`. In `ConfirmarPago.tsx` the interest is calculated on open only when the
period has nothing saved in the panel yet; once saved, only user actions (changing the date,
re-checking the box) recalculate it: a saved amount must survive opening the dialog.
Deleting a paid DDJJ keeps its payment: the API returns it as an extra history row with
`ddjj_eliminada` (it can only be unmarked; `suma_en_periodo: false` means the month already counts
another payment) and as `cobro_eliminada` in the grid cell and the
proposal. An approved DDJJ (`estado = 1`) is **not** a paid one: approving only validates the amount.
Declaraciones also lists the DDJJ of deleted companies (`empresa_eliminada`), via `NombreEmpresa`.

## Conventions

- **Mejoras log (changelog)**: the admin panel's "Mejoras" page reads
  `src/modules/Admin/Mejoras/mejoras.ts`. Every user-visible change that matters to the
  people using the system (a feature, a fix they suffered, something faster) adds an entry
  at the TOP of that list in the same PR — not minor cosmetic tweaks (an icon, a color,
  a spacing) — dated the day it reaches production, written for
  UESEVI staff (what changes for them, no file or table names): `detalle` is shown under
  "Qué cambia" and the optional `dondeVerlo` bullets under "Dónde verlo" (only steps you
  are sure of). `test/mejoras.test.mjs` checks format and order. Entries dated after
  `NOVEDADES_DESDE` (`modules/Admin/Mejoras/novedades.ts`, the launch date — never move it)
  are "unseen news": the admin sidebar shows their count on "Mejoras" until the page is
  opened (per browser, localStorage) and that visit marks them "Novedad". The page also has a
  "Propuestas" tab (`modules/Admin/Mejoras/propuestas/`, API `/propuestas`): staff propose,
  and only the API's `MEJORAS_RESPONSABLES` emails see "Responder". The one-time welcome +
  guided tour live in `modules/Admin/Mejoras/recorrido/` (mounted in the admin layout; tour
  targets are `data-recorrido="..."` attributes — keep them when editing those elements).
- DDJJ due-date badge and interest days come from `shared/utils/vencimientoDeclaracion.ts`
  (admin and company views, screen and PDF). An approved DDJJ without `fecha_pago` accrues
  no interest; the interest formula itself lives in each Total/PDF and must not change.
- Commit messages: Conventional Commits with Spanish (occasionally English) subjects; feature
  branches merged to `main` via PRs from `LumarSoft/<slug>`.
- Currency/date formatting is `es-AR` / ARS (`formatCurrency` in module `helpers.ts`).
- Toasts use `react-toastify` (`ToastContainer` mounted in the root layout).
- PDFs: `@react-pdf/renderer` in `PDFGenerator.tsx` / `PDFDownloadButton.tsx`;
  Excel read/write: `xlsx` and `exceljs`.
- `next.config.mjs` sets `images.unoptimized: true` and allows remote images from `uesevi.org.ar`.
