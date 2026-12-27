const router = require("express").Router();
const authenticateToken = require("../middlewares/authenticateToken");
const authorizeAdmin = require("../middlewares/authorizeAdmin");
const { listActivityLogs } = require("../controllers/activityLogController");

router.get("/", authenticateToken, authorizeAdmin, listActivityLogs);
module.exports = router;
