# worldcup-ui

React frontend for a social World Cup 2026 fan platform — browse teams/players/matches, predict scores, comment, favorite, post to a community wall, and (for admins) manage live results and users.

For a full deep-dive (every page, every API call, the auth/401 flow, mobile pass), see [`../WORLDCUP_UI_PROGRESS.md`](../WORLDCUP_UI_PROGRESS.md).

## Stack

React 19 · Vite 8 · Tailwind CSS 4 · React Router 7 · TanStack React Query 5 · Axios

## Prerequisites

- Node.js (see `.nvmrc` if present, otherwise a current LTS)
- A running instance of [`worldcup-api`](../worldcup-api) — either local (`http://localhost:8080`) or deployed

## Quick start

```bash
npm install
```

Set `VITE_API_URL` in `.env`:

```bash
# Local backend
VITE_API_URL=http://localhost:8080/api

# Deployed backend behind a same-origin proxy (see vercel.json)
VITE_API_URL=/api
```

**Note:** the committed `.env` currently ships with the prod-shaped `VITE_API_URL=/api`, which only resolves correctly when Vercel's `/api/**` rewrite (in `vercel.json`) is in front of it. For local dev against a bare backend on `:8080`, change this to the full URL above.

```bash
npm run dev       # dev server, http://localhost:5173
npm run build     # production build → dist/
npm run preview   # preview the production build locally
npm run lint      # eslint
```

## Auth model

The backend issues JWTs as `HttpOnly` cookies, not `Authorization` headers — the axios instance in `src/services/api.js` sets `withCredentials: true` to send them. Registration no longer logs you in automatically: after `POST /auth/register` you're routed to a 6-digit email verification code screen, then you log in explicitly.

A 401 response interceptor in `src/services/api.js` transparently refreshes the session (or redirects to `/login` if the refresh token is also expired) — see [`WORLDCUP_UI_PROGRESS.md`](../WORLDCUP_UI_PROGRESS.md#the-401-interceptor) for the exact rules around when it does and doesn't fire.

## Project layout

```
src/
├── services/api.js      # single axios instance + every API call + 401 interceptor
├── context/AuthContext.jsx
├── components/          # Navbar, ProtectedRoute, FavoriteButton, CommentsSection, FlagIcon, Avatar
└── pages/                # one file per route — see the route table in WORLDCUP_UI_PROGRESS.md
```

## Deployment

Deployed on Vercel. `vercel.json` rewrites `/api/:path*` to the Railway-hosted backend (keeping API calls same-origin from the browser's perspective) and falls back all other paths to `index.html` for client-side routing.

## Testing

None configured yet — no Vitest/Jest/Testing Library and no test files under `src/`.

## What's not built yet

Dedicated knockout bracket visualization (admins can assign bracket teams via the admin panel, but there's no bracket UI), password reset/change (no backend support either). Full list in [`WORLDCUP_UI_PROGRESS.md`](../WORLDCUP_UI_PROGRESS.md#whats-still-not-built).
