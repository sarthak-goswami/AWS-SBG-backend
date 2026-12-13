# AWS SBG Backend API

REST API for the AWS Student Builder Group website, Hindu College of Engineering, Sonipat. Built for the separate React + Vite frontend.

**Stack:** Node.js (ES modules), Express 4, MongoDB + Mongoose, JWT (access + rotating refresh), bcrypt, Zod validation, Helmet, CORS allowlist, express-rate-limit, Morgan. Tests: Vitest + Supertest.

## Setup

```bash
npm install
cp .env.example .env        # then fill in the two JWT secrets
npm run dev                 # http://localhost:5000/api/v1/health
```

Generate each secret separately: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
The server validates `.env` at startup and refuses to boot with missing, short (<32 chars) or identical secrets, and it will not start if MongoDB is unreachable.

**MongoDB:** local (`mongodb://127.0.0.1:27017/aws_sbg`) or an Atlas connection string in `MONGODB_URI`. For Atlas, allow your server's IP in Network Access.

**First admin:** public registration only creates `member`s.
```bash
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='StrongPass123' ADMIN_NAME='Your Name' ADMIN_ROLL_NO=ADMIN01 npm run create-admin
```
Then use `PATCH /users/:id/role` to promote others.

## Scripts
| Script | Purpose |
|---|---|
| `npm run dev` | nodemon |
| `npm start` | production start |
| `npm test` | Vitest suite (needs MongoDB; see below) |
| `npm run create-admin` | create or promote an admin |

## Tests
Set `MONGODB_URI_TEST` (default `mongodb://127.0.0.1:27017/aws_sbg_test`). The suite **refuses to run unless the database name ends in `_test`** and drops that database afterwards. It covers registration, login, expired/invalid tokens, refresh rotation and reuse detection, logout, password change, RBAC, draft visibility, pagination/filtering, project ownership and approval.

## Structure
```
src/
  config/       env (validated), db, cors allowlist
  models/       User, RefreshToken, Event, Project  (schemas only)
  validators/   Zod schemas (strict: unknown keys are rejected)
  middleware/   auth, role, validate, sanitize, rate limits, error, notFound
  services/     business logic and DB access
  controllers/  HTTP in/out only
  routes/       wiring only
  utils/        ApiError, ApiResponse, asyncHandler, tokens, cookies, slugify
scripts/createAdmin.js    docs/openapi.yaml    tests/
```

## Response format
```json
{ "success": true, "message": "Events fetched successfully", "data": [], "meta": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 } }
{ "success": false, "message": "Validation failed", "errors": [{ "field": "email", "message": "Invalid email" }] }
```
Expired access tokens return `401` with `"code": "TOKEN_EXPIRED"` so the frontend knows to refresh.

## Authentication flow
1. `POST /auth/login` returns `{ user, accessToken }` (15 min) and sets the refresh token as an **HttpOnly** cookie `sbg_refresh` (7 days, path `/api/v1/auth`).
2. The frontend keeps the access token **in memory** and sends `Authorization: Bearer <token>`.
3. On `401 TOKEN_EXPIRED`, call `POST /auth/refresh`. The server atomically revokes the used refresh token and issues a new one (rotation).
4. If an already-used refresh token is presented again, the whole token family is revoked (theft detection) and the user must log in again.
5. `POST /auth/logout` revokes the session family and clears the cookie.
6. Changing the password bumps a token version (killing all access tokens) and revokes every refresh token; the current device gets a fresh session.

Only SHA-256 hashes of refresh tokens are stored. Roles are never put in tokens; the user is loaded from MongoDB on every request, so role changes and deactivation apply immediately to refresh and to the next request.

**Logout limitation:** access tokens are stateless, so one stolen before logout stays valid until it expires (max 15 minutes). That is why they are short-lived. Password change and account deactivation cut this window to zero.

## Roles
| Action | Public | member | event_manager | project_manager | admin | super_admin |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Read published events / approved+published projects | yes | yes | yes | yes | yes | yes |
| See draft events | | | yes | | yes | yes |
| Create / edit events, change event status | | | yes | | yes | yes |
| Delete events | | | | | yes | yes |
| Submit projects | | yes | yes | yes | yes | yes |
| Edit / delete own **pending** project | | yes | yes | yes | yes | yes |
| Edit any project, approve / reject / publish | | | | yes | yes | yes |
| Delete any project | | | | | yes | yes |
| Change roles up to project_manager | | | | | yes | yes |
| Grant or remove admin / super_admin | | | | | | yes |

## Endpoints
Base: `/api/v1`. Full detail in `docs/openapi.yaml` (import into Swagger Editor, Postman or Insomnia).

| Method | Path | Access |
|---|---|---|
| GET | `/health` | public |
| POST | `/auth/register` `/auth/login` `/auth/refresh` `/auth/logout` | public (rate limited) |
| GET / PATCH | `/auth/me` | any user |
| PATCH | `/auth/change-password` | any user |
| PATCH | `/users/:id/role` | admin, super_admin |
| GET | `/events`, `/events/:idOrSlug` | public (staff also see drafts) |
| POST / PATCH / PATCH status | `/events`, `/events/:id`, `/events/:id/status` | event_manager+ |
| DELETE | `/events/:id` | admin+ |
| GET | `/projects`, `/projects/:idOrSlug` | public (`?mine=true` for own) |
| POST / PATCH / DELETE | `/projects`, `/projects/:id` | see roles table |
| PATCH | `/projects/:id/status` | project_manager+ |

Query params: events take `page, limit (max 50), search, category, when=upcoming|past, sort, status (staff)`. Projects take `page, limit, search, technology, category, sort, mine, status (reviewers)`.

### Examples
```http
POST /api/v1/auth/register
{ "name": "Student Name", "email": "student@example.com", "password": "StrongPassword123", "rollno": "24011001104", "branch": "CSE", "year": "2nd Year" }
-> 201 { "success": true, "message": "Registration successful", "data": { "user": { "_id": "...", "role": "member", ... } } }

POST /api/v1/events        (Authorization: Bearer ...)
{ "title": "Intro to AWS", "description": "A beginner session on cloud.", "category": "Workshop", "date": "2027-01-20", "startTime": "10:00", "venue": "Auditorium" }
-> 201, created as "draft"; then PATCH /events/:id/status { "status": "published" }
```

## Frontend integration
```js
// axios
const api = axios.create({ baseURL: 'http://localhost:5000/api/v1', withCredentials: true }) // required for the refresh cookie
let accessToken = null                                   // keep in memory, not localStorage
api.interceptors.request.use((c) => { if (accessToken) c.headers.Authorization = `Bearer ${accessToken}`; return c })

let refreshing = null // share ONE refresh call between concurrent requests
api.interceptors.response.use(null, async (err) => {
  const { config, response } = err
  if (response?.data?.code === 'TOKEN_EXPIRED' && !config._retried) {
    config._retried = true
    refreshing ??= api.post('/auth/refresh').finally(() => (refreshing = null))
    accessToken = (await refreshing).data.data.accessToken
    return api(config)
  }
  throw err
})
```
With plain `fetch`, pass `credentials: 'include'`. On page load, call `/auth/refresh` once to restore the session (the access token is lost on reload by design).

**Important:** never fire two refresh calls at the same time from different tabs or code paths: the second looks like token reuse and ends the session.

## Security notes
- Helmet; CORS allowlist from `FRONTEND_URL` (comma-separated); `x-powered-by` removed; 64 KB body limit.
- bcrypt (12 rounds by default); passwords max 72 bytes (bcrypt's limit); constant-time-ish login (dummy hash for unknown emails); generic login errors.
- Strict Zod schemas reject unknown fields, so `role`, `status`, `createdBy` etc. cannot be mass-assigned. Keys starting with `$` or containing `.` are stripped from input (NoSQL injection). Search text is regex-escaped. Only `http(s)` URLs are accepted.
- Rate limits: login 10/15 min (failures only), register 5/hour, refresh 60/15 min, per IP. Set `TRUST_PROXY=1` behind one proxy or limits will see the proxy's IP.
- Morgan logs method, URL and status only, never bodies, cookies or Authorization headers.

## Deployment cookies
Frontend and API on the **same site** (e.g. `app.example.com` + `api.example.com`): `COOKIE_SAME_SITE=lax`, `COOKIE_SECURE=true`.
On **different sites** (e.g. `*.vercel.app` + `*.onrender.com`): `COOKIE_SAME_SITE=none`, `COOKIE_SECURE=true`, and note that some browsers block third-party cookies; a custom domain for both is more reliable. Production refuses to start with `COOKIE_SECURE=false`.
