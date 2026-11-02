const Couple = require("../models/couple.model");
const Wedding = require("../models/wedding.model");
const HttpError = require("./httpError");

// The logged-in couple's wedding. Accounts left without one by the old signup
// bug get an empty wedding created instead of a broken dashboard.
module.exports = async (req) => {
  const wedding = await Wedding.findOne({ coupleId: req.user.id });
  if (wedding) return wedding;

  const couple = await Couple.findById(req.user.id);
  if (!couple) throw new HttpError(401, "Invalid token");

  return Wedding.create({
    coupleId: couple._id,
    title: `${couple.coupleName} Wedding`,
  });
};
