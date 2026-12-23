# Wedding Registry – Backend

REST API for a wedding gift registry.

**For the couple:**
- Sign up and get a wedding page with a gift list.
- Manage the wedding details, gifts and guest invites from a private dashboard.

**For admins:** created with a script, never through signup (admin tools are coming).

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

### Scripts

| Command | What it does |
|---|---|
| `npm run migrate-users` | One-time migration for the roles change: renames the `couples` collection to `users` and lowercases every email. Safe to run again. |
| `npm run create-admin -- admin@example.com` | Creates an admin account. Asks for the password, so it stays out of shell history. Refuses emails that are already registered. |

The server listens on `http://localhost:5000` by default.

### Environment variables (`.env`)

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Secret used to sign login tokens. The server refuses to start without it. |
| `PORT` | no | Defaults to `5000` |
| `CORS_ORIGINS` | no | Comma-separated list of allowed frontend origins, e.g. `https://mywedding.com,http://localhost:3000`. If unset, any origin is allowed (fine for local development, not for production). |
| `TRUST_PROXY` | no | Set to `1` when deployed behind a proxy (Render, Railway, Nginx…). Rate limiting then uses each visitor's real IP instead of the proxy's. |
| `FRONTEND_URL` | for emails | Public address of the site, e.g. `https://our-wedding.com`. Used for the links in invite emails. If unset, the address the dashboard is open on is used (fine locally, but `localhost` links only work on your own computer). |
| `SMTP_HOST` | for emails | SMTP server, e.g. `smtp.gmail.com` |
| `SMTP_PORT` | no | Defaults to `587`. Use `465` for SSL (Gmail works with either). |
| `SMTP_SECURE` | no | `true`/`false`. Defaults to `true` only for port 465. |
| `SMTP_USER` | for emails | SMTP login, e.g. `you@gmail.com` |
| `SMTP_PASS` | for emails | SMTP password. For Gmail this is an **app password** (Google Account → Security → 2-Step Verification → App passwords), not your normal password. |
| `MAIL_FROM` | no | Sender shown to guests, e.g. `"Asha & Ravi <you@gmail.com>"`. Defaults to `SMTP_USER`. |

Without the `SMTP_*` settings everything works except sending invite emails, which returns a clear 503 error.

Example for Gmail:

```
FRONTEND_URL=https://our-wedding.com
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=you@gmail.com
SMTP_PASS=abcdabcdabcdabcd
MAIL_FROM="Asha & Ravi <you@gmail.com>"
```

Gmail allows about 500 emails a day. For more, use a provider such as Brevo, Resend or SendGrid; they all give SMTP settings that go in the same variables.

`.env` is git-ignored. Never commit it.

---

## Project structure

```
server.js                     app setup, CORS, routes, error handling
src/
  db/connection.js            MongoDB connection
  models/                     User, Wedding, Gift, Wish, Invite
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
    requireRole.middleware.js   403 unless req.user has one of the given roles
    error.middleware.js         404 handler, JSON error responses
    validateId.middleware.js    rejects malformed MongoDB ids (400)
    rateLimit.middleware.js     limits for auth and public writes
  utils/
    httpError.js                error type carrying an HTTP status
    validate.js                 input validation helpers
    ownWedding.js               finds the logged-in couple's wedding
scripts/
  migrate-users.js            couples -> users, lowercase emails
  create-admin.js             creates an admin account
```

## Data model

- **User** (collection `users`): an account: `role` (`couple` | `admin`), `email` (unique, stored lowercase), `password` (bcrypt hash, never returned by the API), `coupleName` (required for couples only). Guests have no account; their invite link identifies them.
- **Wedding**: one per couple: `title`, `date` (the day, midnight UTC), `time` (`HH:mm` at the venue), `timeZone` (IANA, e.g. `Asia/Kolkata`), `venue`, `description`, `cardTemplate` (`floral` | `classic` | `minimal` | `royal`), `rsvpDeadline` (last day guests can reply or change their answer, midnight UTC; RSVPs close at the end of that day UTC).
- **Gift**: belongs to a wedding: `name`, `description`, `link`, `price`, `isBooked`, `bookedBy`, `bookedAt`.
- **Wish**: a guest message: `senderName`, `relation`, `message`, `approved`. New wishes are saved with `approved: false` and only appear on the public page once the couple approves them. Wishes created before this field existed have no value and count as approved. Guests never see `senderName` or `relation` (wishes are anonymous on the public page).
- **MoneyGift**: a guest's note that they'll give money at the wedding (nothing is paid in the app): `senderName`, `relation`, `amount`, `message`. Only the couple sees these.
- **Invite**: a guest on the couple's list: `name`, `email`, `phone`, `relation`, `note` (private), `guestMessage` (shown to the guest on the invite page and in the email), `songRequest` (the guest's optional song for the DJ, from the RSVP), `guestsCount`, a unique `inviteCode`, `rsvpStatus` (`pending` | `attending` | `declined`), `attendingCount`, `respondedAt`, `emailSentAt` / `emailSentCount` (invite emails sent from the app).

---

## API

All responses are JSON. Errors always look like `{ "message": "..." }`, with one of these statuses:

| Status | Meaning |
|---|---|
| `400` | Invalid input |
| `401` | Not logged in, or invalid/expired token |
| `403` | Logged in, but the role isn't allowed here (e.g. an admin calling the couple dashboard) |
| `404` | Not found |
| `409` | Conflict: email taken, gift already booked, or deleting a booked gift |
| `429` | Too many requests |
| `500` | Server error |

### Auth (public, rate limited to 20 failed attempts / 15 min per IP)

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/api/auth/signup` | `coupleName`, `email`, `password` (≥ 6 chars), optional `weddingTitle`, `weddingDate`, `gifts` (array of names) | Creates the couple, wedding and gifts. Returns `token`, `weddingId` and `user`. |
| POST | `/api/auth/login` | `email` (any case), `password` | Returns `token` (valid 7 days), `weddingId` (`null` for admins) and `user` (with `role`) |

### Couple dashboard (needs `Authorization: Bearer <token>` of a `couple`; other roles get 403)

| Method | Path | Body / notes |
|---|---|---|
| GET | `/api/dashboard` | Returns `couple`, `wedding`, `gifts` (including who booked them), `wishes`, `invites` and `stats` |
| PUT | `/api/dashboard/profile` | `coupleName?`, `email?` |
| PUT | `/api/dashboard/password` | `currentPassword`, `newPassword` |
| PUT | `/api/dashboard/wedding` | `title?`, `date?`, `time?` (`HH:mm`), `timeZone?`, `venue?`, `description?`, `cardTemplate?`, `rsvpDeadline?` |
| POST | `/api/dashboard/gifts` | `name`, `description?`, `link?`, `price?` |
| PUT | `/api/dashboard/gifts/:giftId` | any gift field |
| POST | `/api/dashboard/gifts/:giftId/release` | Un-books a gift |
| DELETE | `/api/dashboard/gifts/:giftId` | Returns 409 if the gift is booked (release it first) |
| DELETE | `/api/dashboard/money-gifts/:moneyGiftId` | Removes a money gift entry (they are listed in `GET /api/dashboard` as `moneyGifts`) |
| GET | `/api/dashboard/invites` | List invites |
| POST | `/api/dashboard/invites` | `name`, `email?`, `phone?`, `relation?`, `note?`, `guestMessage?`, `guestsCount?` (1–20) |
| PUT | `/api/dashboard/invites/:inviteId` | any invite field, and/or `rsvpStatus` + `attendingCount` to record an RSVP manually |
| DELETE | `/api/dashboard/invites/:inviteId` | |
| POST | `/api/dashboard/invites/:inviteId/send` | Emails (or re-emails) the invitation card and RSVP link to that guest. Returns the updated invite. |
| POST | `/api/dashboard/invites/send-unsent` | Emails every guest with an email address who hasn't been emailed yet (max 200 per call). Returns `{ sent: [invites], failed: [{ name, email, error }] }`. |
| PUT | `/api/dashboard/wishes/:wishId` | `{ approved: true }` shows the wish on the public page, `false` hides it |
| DELETE | `/api/dashboard/wishes/:wishId` | |

`PUT` endpoints are partial updates: send only the fields you want to change. Sending `""` clears an optional field.

### Public (guests)

| Method | Path | Body / notes |
|---|---|---|
| GET | `/api/wedding/:weddingId` | Wedding info (with `coupleName`), gifts and wishes |
| GET | `/api/wedding/:weddingId/gifts` | Gift list; who booked a gift is hidden |
| POST | `/api/wedding/:weddingId/gifts/:giftId/book` | `bookedBy`. Returns 409 if someone booked it first. |
| POST | `/api/wedding/:weddingId/money-gifts` | `senderName`, `amount` (≥ 1), `relation?`, `message?`. Only the couple sees it. |
| GET | `/api/wedding/:weddingId/wishes` | Approved wishes, newest first (`message` and `createdAt` only) |
| POST | `/api/wedding/:weddingId/wishes` | `senderName`, `relation?`, `message` (≤ 1000 chars) |
| GET | `/api/invites/:inviteCode` | The guest's invite and the wedding info, including `cardTemplate`, `rsvpDeadline` and `rsvpOpen` |
| POST | `/api/invites/:inviteCode/rsvp` | `status` (`attending` \| `declined`), `attendingCount?`, `songRequest?` ("" clears it). Guests can change their answer until the RSVP deadline; after it, 403. |

Public write endpoints (wishes, booking, RSVP) are rate limited to 300 requests per 15 minutes per IP. The limit is high because guests at the venue share one Wi-Fi or carrier IP.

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

### Phase 3: Roles and auth (branch `feature/roles-and-auth`)
- `Couple` model renamed to `User`, with roles `couple` and `admin`. Run `npm run migrate-users` once on existing databases.
- Admins are created with `npm run create-admin`. The couple dashboard API returns 403 for other roles.
- Emails are case-insensitive (stored lowercase).
- Weddings have a `time` and `timeZone`.
- Auth rate limit counts only failed attempts; the public write limit is raised for shared venue Wi-Fi.

### Next steps
- [ ] Frontend: update the React app for the new API. The full brief is in `../frontend_update_prompt.md`.
- [ ] Add automated tests to the repo (Jest + Supertest + mongodb-memory-server).
- [ ] Send invites by email or WhatsApp from the backend (they are currently shared as links by the couple).
- [ ] Admin dashboard: couple signups, analytics, access management (branch `feature/admin-dashboard`).
- [ ] Gift images, and gift categories or priorities.
- [ ] Password reset by email.
- [ ] Deployment: set `CORS_ORIGINS`, `TRUST_PROXY` and a strong `JWT_SECRET` in production.
