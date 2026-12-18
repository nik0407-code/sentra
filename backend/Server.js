require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const { backfillAndMigrateStaffIncidents } = require("./controllers/incidentController");

const app = express();
const routes = require("./routes/routes");

// Middleware
app.use(cors());
app.use(express.json());

// Connect MongoDB, backfill missing referenceIds, and safely migrate legacy staff reports
connectDB();
mongoose.connection.once("open", () => {
  backfillAndMigrateStaffIncidents().catch((err) => {
    console.error("Incident backfill/migration error:", err.message);
  });
});

// Use routes
app.use("/", routes);

// Server
const PORT = process.env.PORT;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});