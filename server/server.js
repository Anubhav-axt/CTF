require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");
const seedDatabase = require("./config/seed");

const port = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  await seedDatabase();

  app.listen(port, () => {
    console.log(`CyberCTF running on http://localhost:${port}`);
  });
};

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
