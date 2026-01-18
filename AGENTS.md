# AGENTS.md — Project guidance for Codex

## Project context
This is a Next.js 15 (App Router) + TypeScript + MongoDB (Mongoose) expense-management app.
Core requirements:
- Multi-user authentication (NextAuth Credentials)
- Admin approval workflow: new accounts start as `pending`, admin must approve.
- RBAC + per-project permissions: viewer / viewer_plus / editor.
- Admin-only CSV export (clear HT/TVA/TTC, no accounting account numbers).
- Receipt capture (mobile photo) + upload + OCR Azure Document Intelligence (prebuilt-receipt) + human confirmation.

## Working agreements
- Prefer minimal diffs and small, reviewable commits.
- Do not add new dependencies unless explicitly requested.
- Keep TypeScript strict and avoid `any`.
- Always enforce permissions in API routes (server-side), not only in UI.

## Commands (run after changes)
- Install: `npm i`
- Dev: `npm run dev`
- Lint: `npm run lint` (if present) — do not add ESLint unless requested
- Build: `npm run build` before finalizing a feature

## Code style
- App Router under `src/app`
- Database code under `src/lib/db` and models under `src/lib/db/models`
- Validators with Zod under `src/lib/validators`
- Prefer server actions only if already in use; otherwise keep API routes consistent.
- Use Tailwind classes only (no CSS files unless asked).
- Use Framer Motion for:
  - page transitions
  - modals (approve user, confirm delete)
  - toast notifications
  - subtle table row animations

## Security & data handling
- Never log secrets (env vars, tokens).
- Reject any action if `user.status !== "approved"` (unless admin).
- Never allow non-admin access to `/api/admin/*`.
- Uploads: local storage is MVP only; document non-persistence on Vercel.

## Definition of done (for any task)
- UI works end-to-end
- API routes validate input (Zod) and enforce RBAC
- Errors are handled with clear messages
- No placeholder TODOs left behind unless explicitly permitted
