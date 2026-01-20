require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./src/db/connection");

connectDB();

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/auth", require("./src/routes/auth.routes"));
app.use("/api/wedding", require("./src/routes/wedding.routes"));
app.use("/api/dashboard", require("./src/routes/private_dashboard.routes"));
//app.use("/api/wedding", require("./src/routes/wedding.routes"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`Server running on porttt ${PORT}`)
);