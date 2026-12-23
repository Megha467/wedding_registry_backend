// Use after auth.middleware: router.use(auth, requireRole("couple")).
module.exports = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return res.status(403).json({ message: "You don't have access to this" });
  }
  next();
};
