# African Mafia — unified site (Netlify)

One Next.js app serves:

| URL | What |
|-----|------|
| `/` | Official public editorial landing (`public/index.html`) |
| `/login` | Member sign-in |
| `/app/*` | Private desk |
| `/api/clearance` | Clearance form from landing |
| `/api/ingest/grok/report` | Grok Bot Night Wire ingest |

## Local

```bash
cp .env.local.example .env.local   # fill keys
npm install
npm run dev
```

Open **http://127.0.0.1:3000/** — landing + desk on one origin.

## Netlify

Repo root has `netlify.toml` with `base = "platform"`. Import **BilalMdinoman/african-mafia** — Netlify auto-detects base directory.

Env vars: see `.env.local.example` and `docs/GROK-INGEST-V1.json`.

After deploy, Grok outbound URL:

`https://YOUR-SITE.netlify.app/api/ingest/grok/report`