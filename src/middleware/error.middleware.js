exports.notFound = (req, res) => {
  res.status(404).json({ message: "Route not found" });
};

// Every error reaches the client as JSON { message }.
exports.errorHandler = (err, req, res, next) => {
  // 5xx messages are hidden unless the error was made to be shown (err.expose).
  if (err.status && (err.status < 500 || err.expose)) {
    return res.status(err.status).json({ message: err.message });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ message: `Invalid ${err.path}` });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: err.message });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "Already exists" });
  }

  console.error(err);
  res.status(500).json({ message: "Server error" });
};
