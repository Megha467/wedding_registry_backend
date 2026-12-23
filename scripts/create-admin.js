// Creates an admin account. Admins can't sign up through the app.
// Usage: npm run create-admin -- admin@example.com
// The password is asked for interactively, so it doesn't end up in shell history.
require("dotenv").config();
const readline = require("node:readline/promises");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../src/models/user.model");
const validate = require("../src/utils/validate");

const run = async () => {
  const email = validate.email(process.argv[2]);

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const password = validate.password(await rl.question("Password (at least 6 characters): "));
  rl.close();

  await mongoose.connect(process.env.MONGO_URI);

  if (await User.exists({ email })) {
    // Not promoted automatically: a couple turned admin would lose their dashboard.
    throw new Error(`${email} is already registered`);
  }

  await User.create({ email, password: await bcrypt.hash(password, 10), role: "admin" });
  console.log(`Admin ${email} created`);
};

run()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
