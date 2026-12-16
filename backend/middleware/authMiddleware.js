const jwt = require("jsonwebtoken");
const { SERVER_BOOT_ID } = require("../config/serverSession");

const authMiddleware = (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication token required",
      });
    }

    // Extract token
    const token = authHeader.split(" ")[1];

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Reject tokens issued before the current backend server startup
    if (!decoded.serverBootId || decoded.serverBootId !== SERVER_BOOT_ID) {
      return res.status(401).json({
        message: "Session expired due to server restart. Please sign in again.",
        code: "SESSION_INVALIDATED",
      });
    }

    // Store user information in request
    req.user = decoded;

    // Continue to the next middleware/controller
    next();
  } catch (error) {
    console.error("Authentication Error:", error.message);

    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

module.exports = authMiddleware;
