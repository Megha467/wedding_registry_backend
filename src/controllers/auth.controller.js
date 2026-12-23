const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const Wedding = require("../models/wedding.model");
const Gift = require("../models/gift.model");
const HttpError = require("../utils/httpError");
const validate = require("../utils/validate");

const signToken = (couple) =>
  jwt.sign(
    { id: couple._id, role: couple.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

exports.toUser = (couple) => ({
  coupleId: couple._id,
  coupleName: couple.coupleName,
  email: couple.email,
  role: couple.role,
});

const parseGiftNames = (gifts) => {
  if (gifts === undefined || gifts === null) return [];
  if (!Array.isArray(gifts)) throw new HttpError(400, "gifts must be a list");
  if (gifts.length > 200) throw new HttpError(400, "At most 200 gifts");
  return gifts.map((name) => validate.text(name, "Gift name", { required: true, max: 100 }));
};

exports.signup = async (req, res) => {
  const body = req.body || {};
  const coupleName = validate.text(body.coupleName, "coupleName", { required: true, max: 100 });
  const email = validate.email(body.email);
  const password = validate.password(body.password);
  const weddingTitle =
    validate.text(body.weddingTitle, "weddingTitle", { max: 150 }) || `${coupleName} Wedding`;
  const weddingDate = validate.date(body.weddingDate, "weddingDate");
  const giftNames = parseGiftNames(body.gifts);

  if (await User.exists({ email })) {
    throw new HttpError(409, "Email already registered");
  }

  const couple = await User.create({
    coupleName,
    email,
    password: await bcrypt.hash(password, 10),
  });

  // No transaction (needs a replica set), so undo by hand if a later step fails.
  let wedding;
  try {
    wedding = await Wedding.create({
      coupleId: couple._id,
      title: weddingTitle,
      date: weddingDate,
    });
    await Gift.insertMany(giftNames.map((name) => ({ weddingId: wedding._id, name })));
  } catch (err) {
    if (wedding) await Wedding.deleteOne({ _id: wedding._id });
    await User.deleteOne({ _id: couple._id });
    throw err;
  }

  res.status(201).json({
    success: true,
    message: "Signup successful",
    token: signToken(couple),
    weddingId: wedding._id,
    user: exports.toUser(couple),
  });
};

exports.login = async (req, res) => {
  const body = req.body || {};
  const email = validate.text(body.email, "email", { required: true, max: 254 }).toLowerCase();
  const { password } = body;
  if (typeof password !== "string" || !password) {
    throw new HttpError(400, "password is required");
  }

  const user = await User.findOne({ email }).select("+password");
  // Same answer for unknown email and wrong password, so emails can't be probed.
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new HttpError(401, "Invalid email or password");
  }

  // Admins have no wedding.
  const wedding =
    user.role === "couple" ? await Wedding.findOne({ coupleId: user._id }).select("_id") : null;

  res.json({
    token: signToken(user),
    weddingId: wedding?._id ?? null,
    user: exports.toUser(user),
  });
};
