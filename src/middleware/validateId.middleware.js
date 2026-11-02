const mongoose = require("mongoose");

// For router.param: rejects malformed ObjectIds with 400 before they reach a query.
module.exports = (req, res, next, value, name) => {
  if (!mongoose.isValidObjectId(value)) {
    return res.status(400).json({ message: `Invalid ${name}` });
  }
  next();
};
