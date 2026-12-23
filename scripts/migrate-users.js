// One-time migration for the roles change. Safe to run more than once.
//   1. Renames the "couples" collection to "users" (the model is now User).
//   2. Lowercases every email, so login is no longer case-sensitive.
// Usage: npm run migrate-users
require("dotenv").config();
const mongoose = require("mongoose");

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;

  const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);
  if (names.includes("couples")) {
    // Starting the server first creates an empty "users" (for its email index); that one can go.
    const usersInUse = names.includes("users") && (await db.collection("users").countDocuments()) > 0;
    if (usersInUse) {
      throw new Error('Both "couples" and "users" have accounts. Merge them by hand before running this.');
    }
    await db.renameCollection("couples", "users", { dropTarget: true });
    console.log('Renamed collection "couples" to "users"');
  } else {
    console.log('No "couples" collection, nothing to rename');
  }

  const users = db.collection("users");
  const all = await users.find({}, { projection: { email: 1 } }).toArray();

  // Two accounts differing only in case would clash on the unique index; leave those for a human.
  const byLower = new Map();
  for (const user of all) {
    const key = String(user.email).toLowerCase();
    byLower.set(key, [...(byLower.get(key) || []), user]);
  }

  let updated = 0;
  for (const [lower, group] of byLower) {
    if (group.length > 1) {
      console.warn(`Skipped, several accounts use ${lower}: ${group.map((u) => u._id).join(", ")}`);
      continue;
    }
    if (group[0].email !== lower) {
      await users.updateOne({ _id: group[0]._id }, { $set: { email: lower } });
      updated += 1;
    }
  }
  console.log(`Lowercased ${updated} of ${all.length} emails`);
};

run()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
