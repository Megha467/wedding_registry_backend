require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./src/db/connection");
const { notFound, errorHandler } = require("./src/middleware/error.middleware");

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is not set");
  process.exit(1);
}

connectDB();

const app = express();

// Behind a hosting proxy (Render, Railway, Nginx...) set TRUST_PROXY=1 so
// rate limiting sees each visitor's real IP instead of the proxy's.
if (process.env.TRUST_PROXY) {
  app.set("trust proxy", Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
}

// CORS_ORIGINS="https://my-site.com,http://localhost:3000"; unset allows any origin (dev).
const corsOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
app.use(cors(corsOrigins.length ? { origin: corsOrigins } : undefined));

app.use(express.json({ limit: "100kb" }));

app.use("/api/auth", require("./src/routes/auth.routes"));
app.use("/api/wedding", require("./src/routes/wedding.routes"));
app.use("/api/dashboard", require("./src/routes/private_dashboard.routes"));
app.use("/api/invites", require("./src/routes/invite.routes"));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`Server running on port ${PORT}`)
);
