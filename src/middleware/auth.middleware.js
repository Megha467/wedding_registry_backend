const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, role }
  } catch {
    // Expired, tampered or "Bearer null" from a logged-out client.
    return res.status(401).json({ message: "Invalid token" });
  }

  next();
};
