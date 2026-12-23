const rateLimit = require("express-rate-limit");

const limiter = (limit, windowMinutes, options = {}) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: "Too many requests, please try again later" },
    ...options,
  });

// Login / signup: slows down password guessing. Only failed attempts count,
// so couples logging in normally never hit it.
exports.authLimiter = limiter(20, 15, { skipSuccessfulRequests: true });

// Public writes (wishes, gift booking, RSVP): stops spam. Generous because
// guests at the venue share one Wi-Fi (or carrier) IP address.
exports.publicWriteLimiter = limiter(300, 15);
