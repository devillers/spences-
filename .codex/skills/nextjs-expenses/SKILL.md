---
name: nextjs-expenses
description: Build and maintain the Next.js expense app (auth approval, RBAC, expenses, CSV export, receipts OCR).
metadata:
  short-description: Expense app workflow
---

## When to use
Use this skill for any change related to:
- NextAuth + user approval (pending / approved / rejected)
- Project permissions (viewer / viewer_plus / editor)
- Expenses CRUD + admin CSV export
- Receipt capture/upload + Azure OCR

## Workflow
1. Identify impacted models, routes, and components
2. Update Zod validators first
3. Implement API routes with strict RBAC
4. Implement UI with Framer Motion
5. Verify end-to-end flow (approved vs pending user)    

## Guardrails
- Never weaken server-side permission checks
- Never bypass user.status === "approved"
- Do not add new dependencies
- Keep diffs minimal and clean
