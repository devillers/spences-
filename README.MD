## Spences — Gestion de dépenses (Next.js 15)

### Fonctionnalités (MVP)
- Auth multi-users (NextAuth Credentials)
- Workflow d’approbation: nouveaux comptes `pending` (admin obligatoire)
- Projets (création par utilisateur approuvé)
- Dépenses: CRUD + filtres par dates + tableau
- ACL par projet: `viewer` / `viewer_plus` / `editor`
- Ticket: upload + OCR Azure Document Intelligence (prebuilt-receipt) + pré-remplissage
- Admin: validation users, gestion permissions, export CSV (HT/TVA/TTC)

### Bootstrap admin
Le **premier compte créé** via `/register` est automatiquement `admin` + `approved` (bootstrap).
Tous les comptes suivants sont `pending` et doivent être approuvés.

### Setup
1) Installer:
```bash
npm i
```

2) Variables d’environnement:
```bash
cp .env.example .env
```

3) Lancer en dev:
```bash
npm run dev
```

### Notes
- Uploads: stockage local dans `public/uploads` (non persistant sur Vercel).
- OCR: nécessite `AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT` + `AZURE_DOCUMENT_INTELLIGENCE_KEY`.
