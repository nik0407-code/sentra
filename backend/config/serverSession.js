const crypto = require("crypto");

// Unique identifier generated once each time the backend server process starts.
// Any JWT issued during a previous server run will fail validation after restart.
const SERVER_BOOT_ID = crypto.randomUUID();

module.exports = {
  SERVER_BOOT_ID,
};
