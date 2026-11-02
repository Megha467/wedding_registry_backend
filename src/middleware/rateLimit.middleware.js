const rateLimit = require("express-rate-limit");

const limiter = (limit, windowMinutes) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: "Too many requests, please try again later" },
  });

// Login / signup: slows down password guessing.
exports.authLimiter = limiter(20, 15);

// Public writes (wishes, gift booking, RSVP): stops spam.
exports.publicWriteLimiter = limiter(30, 15);
