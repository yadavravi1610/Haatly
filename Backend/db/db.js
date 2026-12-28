const mongoose = require("mongoose");

const RETRY_DELAY_MS = 5000;
const DB_NAME = "Haatly"; // Atlas treats capital letters as different

// Resolves once the database is connected: keeps trying until then
const dbToConnect = async () => {
  for (;;) {
    try {
      await mongoose.connect(process.env.MONGO_DB_URL, { dbName: DB_NAME });
      console.log(`Database connected successfully → ${mongoose.connection.name}`);
      return;
    } catch (error) {
      console.error(
        `Database not connected, trying again in ${RETRY_DELAY_MS / 1000} seconds:`,
        error.message
      );
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
};

const isDbConnected = () => mongoose.connection.readyState === 1;

module.exports = { dbToConnect, isDbConnected, DB_NAME };
