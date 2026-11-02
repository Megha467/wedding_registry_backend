# Wedding Registry – Backend

REST API for a wedding gift registry.

**For the couple:**
- Sign up and get a wedding page with a gift list.
- Manage the wedding details, gifts and guest invites from a private dashboard.

**For guests (no login needed):**
- Open the wedding page to send wishes and reserve gifts, so that no two people buy the same thing.
- Reply to their own invite link with an RSVP.

The React frontend lives in the sibling folder `../wedding_registry`.

**Stack:** Node.js, Express 5, MongoDB with Mongoose 9, JWT auth, bcrypt password hashing, `express-rate-limit`.

---

## Getting started

```bash
npm install
# create .env (see below)
npm run dev     # with nodemon
# or
npm start
```

The server listens on `http://localhost:5000` by default.

### Environment variables (`.env`)

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Secret used to sign login tokens. The server refuses to start without it. |
| `PORT` | no | Defaults to `5000` |
| `CORS_ORIGINS` | no | Comma-separated list of allowed frontend origins, e.g. `https://mywedding.com,http://localhost:3000`. If unset, any origin is allowed (fine for local development, not for production). |
| `TRUST_PROXY` | no | Set to `1` when deployed behind a proxy (Render, Railway, Nginx…). Rate limiting then uses each visitor's real IP instead of the proxy's. |

`.env` is git-ignored. Never commit it.

---

## Project structure

```
server.js                     app setup, CORS, routes, error handling
src/
  db/connection.js            MongoDB connection
  models/                     Couple, Wedding, Gift, Wish, Invite
  controllers/                request handlers
    auth.controller.js          signup, login
    private_dashboard.controller.js  dashboard, profile, password, wedding details
    gift.controller.js          public gift list and booking, couple gift management
    wish.controller.js          public wishes
    wedding.controller.js       public wedding page
    invite.controller.js        couple invite management, public RSVP
  routes/                     URL → controller mapping
  middleware/
    auth.middleware.js          verifies the Bearer token, sets req.user
    error.middleware.js         404 handler, JSON error responses
    validateId.middleware.js    rejects malformed MongoDB ids (400)
    rateLimit.middleware.js     limits for auth and public writes
  utils/
    httpError.js                error type carrying an HTTP status
    validate.js                 input validation helpers
    ownWedding.js               finds the logged-in couple's wedding
```

## Data model

- **Couple**: the account: `coupleName`, `email` (unique), `password` (bcrypt hash, never returned by the API), `role` (`couple` | `admin`).
- **Wedding**: one per couple: `title`, `date`, `venue`, `description`.
- **Gift**: belongs to a wedding: `name`, `description`, `link`, `price`, `isBooked`, `bookedBy`, `bookedAt`.
- **Wish**: a guest message: `senderName`, `relation`, `message`.
- **Invite**: a guest on the couple's list: `name`, `email`, `phone`, `relation`, `note` (private), `guestsCount`, a unique `inviteCode`, `rsvpStatus` (`pending` | `attending` | `declined`), `attendingCount`, `respondedAt`.

---

## API

All responses are JSON. Errors always look like `{ "message": "..." }`, with one of these statuses:

| Status | Meaning |
|---|---|
| `400` | Invalid input |
| `401` | Not logged in, or invalid/expired token |
| `404` | Not found |
| `409` | Conflict: email taken, gift already booked, or deleting a booked gift |
| `429` | Too many requests |
| `500` | Server error |

### Auth (public, rate limited to 20 requests / 15 min per IP)

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/api/auth/signup` | `coupleName`, `email`, `password` (≥ 6 chars), optional `weddingTitle`, `weddingDate`, `gifts` (array of names) | Creates the couple, wedding and gifts. Returns `token`, `weddingId` and `user`. |
| POST | `/api/auth/login` | `email`, `password` | Returns `token` (valid 7 days), `weddingId` and `user` |

### Couple dashboard (needs `Authorization: Bearer <token>`)

| Method | Path | Body / notes |
|---|---|---|
| GET | `/api/dashboard` | Returns `couple`, `wedding`, `gifts` (including who booked them), `wishes`, `invites` and `stats` |
| PUT | `/api/dashboard/profile` | `coupleName?`, `email?` |
| PUT | `/api/dashboard/password` | `currentPassword`, `newPassword` |
| PUT | `/api/dashboard/wedding` | `title?`, `date?`, `venue?`, `description?` |
| POST | `/api/dashboard/gifts` | `name`, `description?`, `link?`, `price?` |
| PUT | `/api/dashboard/gifts/:giftId` | any gift field |
| POST | `/api/dashboard/gifts/:giftId/release` | Un-books a gift |
| DELETE | `/api/dashboard/gifts/:giftId` | Returns 409 if the gift is booked (release it first) |
| GET | `/api/dashboard/invites` | List invites |
| POST | `/api/dashboard/invites` | `name`, `email?`, `phone?`, `relation?`, `note?`, `guestsCount?` (1–20) |
| PUT | `/api/dashboard/invites/:inviteId` | any invite field, and/or `rsvpStatus` + `attendingCount` to record an RSVP manually |
| DELETE | `/api/dashboard/invites/:inviteId` | |

`PUT` endpoints are partial updates: send only the fields you want to change. Sending `""` clears an optional field.

### Public (guests)

| Method | Path | Body / notes |
|---|---|---|
| GET | `/api/wedding/:weddingId` | Wedding info (with `coupleName`), gifts and wishes |
| GET | `/api/wedding/:weddingId/gifts` | Gift list; who booked a gift is hidden |
| POST | `/api/wedding/:weddingId/gifts/:giftId/book` | `bookedBy`. Returns 409 if someone booked it first. |
| GET | `/api/wedding/:weddingId/wishes` | Wishes, newest first |
| POST | `/api/wedding/:weddingId/wishes` | `senderName`, `relation?`, `message` (≤ 1000 chars) |
| GET | `/api/invites/:inviteCode` | The guest's invite and the wedding info |
| POST | `/api/invites/:inviteCode/rsvp` | `status` (`attending` \| `declined`), `attendingCount?` |

Public write endpoints (wishes, booking, RSVP) are rate limited to 30 requests per 15 minutes per IP.

---

## Progress

### Phase 1: Core registry (done)
- Couple signup and login with hashed passwords and JWT.
- One wedding per couple, with a gift list created at signup.
- A public wedding page where guests send wishes and book gifts.
- A private couple dashboard showing gifts (with who booked them) and wishes.

### Phase 2: Dashboard features and hardening (done, not yet committed)

**New features**
- The couple can edit their profile (name, email) and change their password.
- The couple can edit the wedding details: title, date, and the new venue and description fields.
- Gift management: add, edit, release and delete gifts. Gifts now have description, link and price fields.
- **Invites and RSVP:**
  - The couple manages a guest list.
  - Each invite has a private link (`/invite/<inviteCode>`) where the guest can RSVP without logging in.
  - The couple can also record RSVPs they received by phone.
- The dashboard now returns stats: gifts booked, wishes, RSVP counts, and guests invited versus attending.

**Fixes**
- **Gift double-booking:** booking is now a single atomic update, so of several guests booking at once, exactly one succeeds. Booking also checks that the gift belongs to the wedding in the URL.
- **Signup:**
  - Input is validated before anything is saved.
  - If a step fails part-way, the partly created account is removed.
  - Gifts are optional.
  - Signup now returns a token.
- **Invalid or expired tokens** return 401 instead of crashing.
- **Unknown or malformed ids** return 404 or 400 instead of a crash or an empty `200` response.
- **Consistent error responses:** every error is returned as JSON.
- **Privacy:**
  - Guests can no longer see who booked a gift.
  - The public wish fields are the same on every endpoint.
  - The password hash is never returned.
- **Login** gives the same message for an unknown email and a wrong password, so nobody can check whether an email is registered.
- **Other hardening:**
  - Rate limiting on login/signup and on public writes.
  - A 100 kb request body limit.
  - CORS restricted through an environment variable.
- **Cleanup:**
  - Removed the duplicate gift list that was stored on the wedding.
  - Renamed `auth.middleware` to `auth.middleware.js`.
  - Fixed typos.

**Verified** with a 45-check end-to-end run against an in-memory MongoDB. It covered signup/login, tokens, profile/wedding/password updates, gift CRUD and release, concurrent booking, wishes, invites and RSVP, and the dashboard stats.

### Next steps
- [ ] Frontend: update the React app for the new API. The full brief is in `../frontend_update_prompt.md`.
- [ ] Add automated tests to the repo (Jest + Supertest + mongodb-memory-server).
- [ ] Send invites by email or WhatsApp from the backend (they are currently shared as links by the couple).
- [ ] Use the `admin` role (it exists on the model but nothing uses it yet).
- [ ] Gift images, and gift categories or priorities.
- [ ] Password reset by email.
- [ ] Deployment: set `CORS_ORIGINS`, `TRUST_PROXY` and a strong `JWT_SECRET` in production.
