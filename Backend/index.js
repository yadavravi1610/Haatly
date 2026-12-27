require("dotenv").config();

const app = require("./app");
const { dbToConnect } = require("./db/db");

const PORT = process.env.PORT || 5000;

if (!process.env.MONGO_DB_URL) {
  console.error("MONGO_DB_URL is missing. Add it to Backend/.env");
  process.exit(1);
}

// Take requests only after the database is connected
dbToConnect().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
