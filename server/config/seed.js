require("dotenv").config();

const connectDB = require("./db");
const User = require("../models/User");
const Question = require("../models/Question");
const Submission = require("../models/Submission");
const { challenges, users } = require("./seedData");

const seedDatabase = async ({ force = false } = {}) => {
  const userCount = await User.countDocuments();
  const questionCount = await Question.countDocuments();

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Question.deleteMany({}),
      Submission.deleteMany({})
    ]);
  }

  if (force || questionCount === 0) {
    await Question.deleteMany({});
    await Question.insertMany(challenges);
  }

  if (force || userCount === 0) {
    await User.deleteMany({});
    await User.create({
      username: "admin",
      email: process.env.ADMIN_EMAIL || "admin@cyberctf.local",
      password: process.env.ADMIN_PASSWORD || "AdminPass123!",
      role: "admin",
      avatar: "https://api.dicebear.com/9.x/thumbs/svg?seed=admin"
    });
    await User.create(users);
  }
};

if (require.main === module) {
  connectDB()
    .then(() => seedDatabase({ force: process.argv.includes("--force") }))
    .then(() => {
      console.log("CyberCTF database seeded");
      process.exit(0);
    })
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = seedDatabase;
