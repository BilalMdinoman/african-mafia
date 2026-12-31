# African Mafia — public landing

**Continue work:** read [`CURRENT-STATE.md`](./CURRENT-STATE.md) first (done vs next, URLs, Night Wire model).

Static editorial landing page. Deployed via GitHub Pages.

Local preview:

```bash
python -m http.server 8790 --directory .
```

Open `http://127.0.0.1:8790/index.html`

Private desk (Next.js in `platform/`):

```bash
cd platform
cp .env.local.example .env.local   # fill Supabase keys
npm install
npm run dev
```

Open `http://127.0.0.1:3000/login` — clearance form on the landing posts to `http://127.0.0.1:3000/api/clearance` during local dev.