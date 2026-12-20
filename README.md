# NexTurn Web

The NexTurn website: customers book visits and follow their place in line, businesses run appointments and the live queue. React 19, Vite, Tailwind CSS. All data comes from the NexTurn API (a separate Django repository).

## Run it on your computer

You need Node.js 20.19 or newer, and the API running on port 8000.

```bash
cp .env.example .env
npm install
npm run dev
```
Open http://localhost:3000. The API must allow this address: `FRONTEND_BASE_URL` and `CORS_ALLOWED_ORIGINS` in its `.env` are `http://localhost:3000` by default.

| Command | Use |
|---|---|
| `npm run dev` | Development server |
| `npm run lint` | Type check |
| `npm test` | Unit tests |
| `npm run build` | Files for production, in `dist/` |

There are no demo accounts. Create an account on the website, then register a business. A Super Admin approves it in the admin panel of the API.

## Where things are

```
src/
  api/          everything that talks to the API
    client.ts     base address, sign-in header, one shared token refresh
    session.ts    access token in memory, refresh token in localStorage
    customer.ts   hooks for the customer pages
    workspace.ts  hooks for the console: useManage (read), useManageAction (write)
  pages/        client/ (customers), admin/ (console), account/ (sign in, sign up, ...)
  components/   ui/ (buttons, inputs, ...), shared/, client/, admin/
  routes/       addresses and who may open them
  utils/        dates, money, phone numbers
```

- Show times with the helpers in `utils/formatters.js`. They use the time zone of the business.
- Live pages ask for changes every 10 seconds while the tab is visible.
- Hidden buttons are only for comfort. The API checks every permission.
- SMS and WhatsApp alerts are simulated by the API. The website says so next to them.

## Put it online (free)

Cloudflare Workers (static files, see `wrangler.jsonc`): build command `npm run build`, deploy command `npx wrangler deploy`, **build** variable `VITE_API_URL=https://<api>.onrender.com/api/v1`. The full guide is `docs/DEPLOYMENT.md` in the API repository.
