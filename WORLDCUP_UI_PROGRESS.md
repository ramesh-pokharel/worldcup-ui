# World Cup 2026 — Frontend Progress

Covers `./worldcup-ui` only — see `WORLDCUP_API_SUMMARY.md` for the Spring Boot backend this talks to.

---

## Stack

| Tool | Version | Role |
|---|---|---|
| React | 19.2.5 | UI framework |
| Vite | 8.0.10 | Dev server + bundler (`@vitejs/plugin-react`, SWC-based) |
| Tailwind CSS | 4.2.4 (`@tailwindcss/vite`) | Styling |
| React Router DOM | 7.14.2 | Client-side routing |
| TanStack React Query | 5.100.1 | Server state, caching, mutations |
| Axios | 1.15.2 | HTTP client |
| Context API | built-in | Auth state |

`flag-icons` (7.5.0) is a listed dependency but is effectively unused — flags are actually served as static SVGs from `public/flags/` and rendered via `FlagIcon.jsx`, not through that package's CSS classes. `vercel` (54.21.1) is the deploy CLI, present as a dependency rather than a global install.

No test runner is configured — no Vitest/Jest/Testing Library, no test files under `src/`.

---

## Project structure

```
worldcup-ui/
├── .env                          # VITE_API_URL=/api  (prod-shaped: relies on the Vercel rewrite —
│                                 #   for local dev against a bare backend, point this at
│                                 #   http://localhost:8080/api instead)
├── vite.config.js                # react() + tailwindcss() plugins only
├── vercel.json                   # rewrites /api/:path* → Railway backend; SPA fallback to index.html
├── src/
│   ├── index.css                 # @import "tailwindcss"
│   ├── main.jsx                  # ReactDOM.createRoot → <App />
│   ├── App.jsx                   # All providers + all routes
│   ├── services/
│   │   └── api.js                # Single axios instance + every API function + 401 interceptor
│   ├── context/
│   │   └── AuthContext.jsx       # AuthProvider + useAuth hook
│   ├── components/
│   │   ├── Avatar.jsx
│   │   ├── CommentsSection.jsx   # per-match/team/player comment thread (post/edit/soft-delete/like)
│   │   ├── FavoriteButton.jsx    # ★/☆ toggle, shared across Teams/TeamDetail
│   │   ├── FlagIcon.jsx          # renders /public/flags/*.svg
│   │   ├── Navbar.jsx
│   │   └── ProtectedRoute.jsx
│   └── pages/
│       ├── AboutPage.jsx         # static bio/tech-stack page
│       ├── AdminPage.jsx         # Users tab + Match Results tab
│       ├── CommunityPage.jsx     # wall posts + prediction browser + tournament pick table
│       ├── EmailVerifiedPage.jsx
│       ├── HomePage.jsx          # fixtures + community hub + my favorites
│       ├── LeaderboardPage.jsx
│       ├── LoginPage.jsx
│       ├── MatchDetailPage.jsx
│       ├── MatchesPage.jsx
│       ├── ProfilePage.jsx
│       ├── RegisterPage.jsx
│       ├── TeamDetailPage.jsx
│       ├── TeamsPage.jsx
│       └── VerifyEmailPage.jsx
```

No `hooks/` or `utils/` directory — logic lives directly in pages/components.

---

## Critical backend facts that affect the frontend

### 1. JWT in HttpOnly cookies
Every axios request needs `withCredentials: true`, otherwise the browser strips cookies cross-origin and every call returns 401.
```js
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, withCredentials: true })
```

### 2. SNAKE_CASE JSON everywhere
Backend Jackson config converts every camelCase field to snake_case, in both responses and request bodies:
```
countryName → country_name   groupId → group_id   fifaRanking → fifa_ranking
scheduledAt → scheduled_at   pointsEarned → points_earned   matchId → match_id
```
```js
// WRONG — backend ignores this silently
createPrediction({ matchId: 5, predictedTeam1Score: 2 })
// CORRECT
createPrediction({ match_id: 5, predicted_team1_score: 2 })
```

### 3. Player position strings
Short codes, not full words: `GK CB LB RB LWB RWB CDM CM CAM LM RM LW RW SS ST CF`.

### 4. PredictionDto has no nested match data
Only `match_id` (a Long). `ProfilePage` cross-references the `['matches']` cache to look up team names/dates.

### 5. Registration no longer logs you in
`POST /auth/register` returns `201` with no body and sets no cookies — the account exists but there's no session yet. The user must verify their email (6-digit code) and then log in explicitly. See the [email verification flow](#email-verification-flow-otp) below.

### 6. Login can fail with a specific `EMAIL_NOT_VERIFIED` string
`LoginPage` checks the error body for the literal string `EMAIL_NOT_VERIFIED` (not just any 403) to decide whether to show the "resend verification" banner instead of a generic error message.

### 7. Leaderboard is top 5, not top 50
`GET /leaderboard` returns only the top 5 rows now — `LeaderboardPage`'s own subtitle says "top 5."

---

## `src/services/api.js` — every exported function

```js
// Auth
register(payload)              POST   /auth/register              { email, password } — 201, no cookies
login(payload)                 POST   /auth/login                 { email, password }
logout()                       DELETE /auth/logout
refreshToken()                 POST   /auth/refresh
getUser()                      GET    /auth/me
updateMe(payload)               PUT   /users/me
verifyEmail(payload)           POST   /auth/verify-email           { email, code }
resendVerification(email)      POST   /auth/resend-verification    { email }

// Teams / Players / Matches / Stadiums (public catalog)
getTeams(group?)                GET   /teams?group=A
getTeamById(id)                 GET   /teams/:id
getPlayers(params)              GET   /players                     { teamId, page?, size? }
getPlayerById(id)                GET  /players/:id
getMatches(params)              GET   /matches                     { stage?, status?, group? }
getMatchById(id)                 GET  /matches/:id
getStadiums()                    GET  /stadiums

// Leaderboard
getLeaderboard()                 GET  /leaderboard                 top 5

// Match predictions
getMatchPredictions(matchId)     GET  /predictions?matchId=N
getMyPredictions()               GET  /predictions/me
createPrediction(payload)       POST  /predictions                 { match_id, predicted_team1_score, predicted_team2_score }
updatePrediction(id, payload)    PUT  /predictions/:id              { predicted_team1_score, predicted_team2_score }

// Tournament predictions
getAllTournamentPredictions()    GET  /tournament-predictions/all   public, everyone's picks + points
getMyTournamentPrediction()      GET  /tournament-predictions/me
createTournamentPrediction(p)   POST  /tournament-predictions
updateTournamentPrediction(p)    PUT  /tournament-predictions

// Favorites
getFavoriteTeams()               GET  /favorites/teams
addFavoriteTeam(id)             POST  /favorites/teams/:id
removeFavoriteTeam(id)        DELETE  /favorites/teams/:id
getFavoritePlayers()             GET  /favorites/players
addFavoritePlayer(id)           POST  /favorites/players/:id
removeFavoritePlayer(id)      DELETE  /favorites/players/:id

// Comments (per match/team/player)
getComments(params)              GET  /comments                    { matchId | teamId | playerId }
createComment(payload)          POST  /comments
updateComment(id, body)          PUT  /comments/:id
deleteComment(id)              DELETE /comments/:id
likeComment(id)                 POST  /comments/:id/likes
unlikeComment(id)              DELETE /comments/:id/likes

// Community
getCommunityStats()              GET  /community/stats              top teams/players + prediction consensus
getCommunityPosts()              GET  /community/posts              global wall, most recent first
createCommunityPost(body)       POST  /community/posts
deleteCommunityPost(id)        DELETE /community/posts/:id

// Admin
adminGetUsers(page, size)        GET  /admin/users
adminUpdateUser(id, payload)    PATCH /admin/users/:id              { role?, is_active? }
adminDeleteUser(id)            DELETE /admin/users/:id
adminUpdateMatch(id, payload)   PATCH /admin/matches/:id            status/scores/team1_id/team2_id/scheduled_at/stadium_id
recalculateLeaderboard()        POST  /admin/leaderboard/recalculate
```

### The 401 interceptor

Runs on every failed response:
- If `401`, and the request isn't already a retry, and it's not hitting `/auth/refresh`, `/auth/login`, or `/auth/me`, and the browser isn't currently on a public page (`/login`, `/register`, `/verify-email`, `/email-verified`):
  1. Calls `POST /auth/refresh` using the refresh cookie
  2. On success, silently retries the original request — the user never sees an error
  3. On failure, redirects to `/login`
- Concurrent 401s (e.g. favorites/teams + favorites/players firing together) are queued behind a single in-flight refresh via an `isRefreshing` flag + pending-request array — only one refresh call fires, then everything queued retries together.

**Why exclude `/auth/me` from triggering a refresh:** `/auth/me` is the query `AuthContext` polls on mount to check if a session exists at all. Treating its 401 as "try to refresh" would spin up a doomed refresh cycle for a user who was never logged in.

**Why exclude public pages entirely:** without this, an expired session on `/login` itself would trigger refresh → fail → redirect to `/login` → page reloads → `/auth/me` fires again → infinite redirect loop. Passing the 401 through untouched lets `AuthContext`'s catch block quietly return `null` and the login page just renders normally.

---

## `src/context/AuthContext.jsx`

Holds the current user globally; any component calls `useAuth()` for `{ user, isLoading }`.

- `useQuery(['me'], staleTime: Infinity, retry: false)` calling `GET /auth/me` once on mount
- Valid cookie → `user` = the user object; 401 → caught, `user = null`
- **`staleTime: Infinity` means the session is never automatically re-checked** — the UI only updates its idea of "who's logged in" via explicit `invalidateQueries(['me'])` calls after login/logout, not via periodic refetch or window-focus refetch. This is deliberate but worth knowing: a token that expires mid-session is handled by the 401 interceptor above, not by AuthContext re-polling.

Provider order in `App.jsx` (matters — `AuthProvider` needs `QueryClientProvider` above it):
```jsx
<QueryClientProvider>
  <AuthProvider>
    <BrowserRouter>
      <Navbar />
      <Routes />
    </BrowserRouter>
  </AuthProvider>
</QueryClientProvider>
```

---

## Routes

| Path | Component | Auth required |
|---|---|---|
| `/` | HomePage | No |
| `/login` | LoginPage | No |
| `/register` | RegisterPage | No |
| `/verify-email` | VerifyEmailPage | No |
| `/email-verified` | EmailVerifiedPage | No |
| `/teams` | TeamsPage | No |
| `/teams/:id` | TeamDetailPage | No |
| `/matches` | MatchesPage | No |
| `/matches/:id` | MatchDetailPage | No |
| `/leaderboard` | LeaderboardPage | No |
| `/community` | CommunityPage | No |
| `/about` | AboutPage | No |
| `/profile` | ProfilePage | **Yes** (`ProtectedRoute`) |
| `/admin` | AdminPage | **Yes** (`ProtectedRoute` for login, plus an in-component `role !== 'ADMIN'` redirect) |

`ProtectedRoute` only checks whether `user` exists — it does not check role. `AdminPage` itself guards role with `if (user?.role !== 'ADMIN') return <Navigate to="/" replace/>`.

---

## Pages

### Email verification flow (OTP)
1. **RegisterPage** — on success, navigates to `/verify-email` passing `{ state: { email } }` (no auto-login; register no longer sets cookies).
2. **VerifyEmailPage** — a 6-digit code entry form, email pre-filled from router state, large monospace input, a resend button (`resendVerification`).
3. **EmailVerifiedPage** — plain success screen shown after `verifyEmail` succeeds.

### LoginPage
- Local `email`/`password` state, `useMutation` → `login()`.
- On success: `invalidateQueries(['me'])` → `AuthContext` refetches → Navbar updates → redirect to `/`.
- If the error body is exactly `EMAIL_NOT_VERIFIED`: shows a verification banner with a separate `useMutation` "Resend verification email" button, then an inline "check your inbox" message on success.

### TeamsPage
- Group filter buttons A–L (12 groups, 48 teams).
- `queryKey: ['teams', group]` re-fetches on filter change.
- Cards show `flag_emoji`/`FlagIcon`, `country_name`, `group_id`, `fifa_ranking`, `manager`, plus a `FavoriteButton` star in the corner.

### TeamDetailPage
- Fetches team + players (`size: 50`); handles both paginated (`{ content: [] }`) and plain-array player responses.
- Players grouped by position category from the short codes (GK → Goalkeepers; CB/LB/RB/LWB/RWB → Defenders; CDM/CM/CAM/LM/RM → Midfielders; LW/RW/SS/ST/CF → Forwards).
- `FavoriteButton` on the team header and on each player row in the Squad tab.
- `CommentsSection` for team-level comments.

### MatchesPage
- Fetches all 104 matches once (`queryKey: ['matches']`); stage + status filters applied client-side with `useMemo` — no extra network calls.
- Cards show flags, team names, score or "vs", venue, date; scores hidden while `SCHEDULED`.

### MatchDetailPage — prediction flow
- Fetches match + (conditionally) predictions:
  ```js
  enabled: !!match && (!isScheduled || !!user)
  // SCHEDULED → must be logged in (backend returns only your own prediction)
  // not SCHEDULED → public endpoint, always fetch
  ```
- While `SCHEDULED`: `predictions[0]` is your own prediction; a `useEffect` pre-fills the score inputs if one exists. One `savePrediction` mutation calls `updatePrediction` if a prediction already exists, else `createPrediction`.
- Once not `SCHEDULED`: shows the full predictions list with `author_name` and `points_earned`.
- `CommentsSection` for match-level comments.

### ProfilePage (protected)
- Shows user email + role from `AuthContext`.
- Fetches `getMyPredictions()` (no nested match data) and `getMatches({})`, builds a `matchById` map via `useMemo` to cross-reference team names/dates/group/result per prediction row. Total points via `reduce` over `points_earned`.
- **`TournamentPredictionCard`** — winner/runner-up/top-scorer picking form. Top-scorer selection is a cascading pair of dropdowns: pick a team first, then a player from that team. Once the backend has scored the tournament (`points_earned` present), shows the breakdown (2 pts for a correct winner, 1 pt for a correct top scorer, per the on-page copy).

### AdminPage (protected + role-gated)
- **Users tab** — paginated table (`adminGetUsers`, 20/page). Per-row actions: Promote/Demote (toggles `role`), Ban/Unban (toggles `is_active`), Delete (two-click confirm — first click reveals Confirm/Cancel, second click fires `adminDeleteUser`; avoids a modal). Self row shows `(you)` with all action buttons hidden, matching the backend's self-modification guard.
- **Match Results tab** — all matches sorted Live → Upcoming → Finished; click a row to expand an inline edit form. Beyond just status + scores, this form now also edits `team1_id`/`team2_id` (team selectors — how knockout bracket teams get assigned, since there's no automatic advancement), `scheduled_at` (datetime-local input), and `stadium_id` (venue selector). Saves via `adminUpdateMatch` → `PATCH /admin/matches/:id`.

### HomePage
Three sections, top to bottom:
1. **`MatchdaySection`** — today's matches if any exist, else the next 4 `SCHEDULED` matches; shows a guest sign-in CTA for logged-out visitors.
2. **Community Hub** (public) — `TopTeams`, `TopPlayers`, and prediction-consensus bars, sourced from `getCommunityStats()`.
3. **My Favorites** (logged-in only) — `MyTeamChips`/`MyPlayerChips`, your starred teams/players as chips, sourced from the favorites endpoints.

### CommunityPage
Three cards:
1. **Community Wall** — global posts, create/list/delete-own, via `getCommunityPosts`/`createCommunityPost`/`deleteCommunityPost`. Separate feature from per-match/team/player comments — no threading, no likes.
2. **Match Predictions** — browse by stage, click a match to expand and see fans' predictions.
3. **Tournament Predictions** — public table of everyone's winner/runner-up/top-scorer picks and points (`getAllTournamentPredictions`).

### LeaderboardPage
Top 5 (matches the backend's `findTop5...` cap), columns: rank, user, total points, exact scores, correct results, and **tournament points** — a column not present in earlier docs, backed by `prediction_leaderboard.tournament_points`.

### AboutPage
Static page — developer bio/photo, feature list, tech stack blurb. No API calls.

---

## Navbar

- `NavLink` active-state styling on the primary nav links.
- "Admin" link shown only when `user?.role === 'ADMIN'` (desktop and mobile) — the backend enforces this too, but hiding it client-side avoids a confusing 403 for non-admins who'd otherwise see the link.
- **Mobile (< 768px):** desktop links hidden; a hamburger (☰) / close (✕) button opens a drawer (`max-h-0` → `max-h-96` transition, ~300ms, no animation library). Route changes auto-close the drawer.
- **Desktop-nav-title swap on mobile:** most pages hide their own `<h1>` below `md` (`hidden md:block`) and instead rely on the Navbar rendering a per-route title from a `MOBILE_TITLES` map (`getMobileTitle()`), keeping the mobile header compact instead of stacking a page title under the bar.
- Console logging on state changes (`[Navbar] route changed → ... `, `[Navbar] hamburger menu opened/closed`, `[Navbar] mobile link clicked: "..."`) — left in intentionally as lightweight debug visibility, not stripped for production.
- Logged in: email → `/profile` link + Logout. Logged out: Login link + Register button.

---

## Mobile responsiveness pass

Applied across HomePage, TeamDetailPage, and the chip/list components:

| Problem | Before | After |
|---|---|---|
| H1 too large on phones | `text-4xl` | `text-2xl sm:text-4xl` |
| Outer padding too wide | `px-6 py-10` | `px-4 sm:px-6 py-8 sm:py-10` |
| Card padding cramped at 360px | `p-6` | `p-4 sm:p-6` |
| Player rows: too many elements fighting for space | team name always visible | `hidden sm:inline` — team name hidden below 640px |
| Player name overflow | no truncation | `flex-1 truncate min-w-0` |
| `MyPlayerChips` wrapped badly with long names | wide pill layout | switched to stacked rows (like `TopPlayers`) |
| `MyTeamChips` had no touch feedback | hover-only | added `active:bg-gray-600` |
| Community hub section gap too loose on one column | `gap-8` | `gap-6` |
| Subtitles too large | `text-lg` | `text-base` |

The two-column grid (`grid-cols-1 md:grid-cols-2`) for teams/players was already correct and untouched.

---

## What's still not built

| Feature | Backend ready? |
|---|---|
| Knockout bracket visualization | Partially — admin can assign teams via `PATCH /admin/matches/:id`, but there's no dedicated bracket UI; matches just show "TBD" until assigned |
| Password reset / change | No endpoint exists on the backend either |
| Frontend automated tests | N/A — no test runner configured at all |
