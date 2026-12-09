const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

(async () => {
  await mongoose.connect("mongodb://localhost:27017/humber");

  const email = "admin@humber.com";
  const plain = "Admin@123";
  const hash = await bcrypt.hash(plain, 10);

  const users = mongoose.connection.db.collection("users");
  const existing = await users.findOne({ email });

  if (existing) {
    await users.updateOne(
      { email },
      {
        $set: {
          password: hash,
          isActive: true,
          isDeleted: false,
          role: "Admin",
          fullName: "Local Admin",
        },
      },
    );
    console.log("UPDATED existing user");
  } else {
    await users.insertOne({
      email,
      password: hash,
      role: "Admin",
      fullName: "Local Admin",
      username: "admin",
      isActive: true,
      isDeleted: false,
      isLocked: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log("CREATED new user");
  }

  const u = await users.findOne(
    { email },
    { projection: { email: 1, role: 1, isActive: 1, fullName: 1 } },
  );
  console.log(JSON.stringify(u, null, 2));
  console.log("LOGIN_EMAIL=" + email);
  console.log("LOGIN_PASSWORD=" + plain);
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
