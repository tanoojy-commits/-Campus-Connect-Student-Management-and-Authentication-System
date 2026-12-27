const router = require("express").Router();
const authenticateToken = require("../middlewares/authenticateToken");
const authorizeAdmin = require("../middlewares/authorizeAdmin");
const controller = require("../controllers/timetableController");
const mongoose = require("mongoose");

// Keep this module out of any previously configured database.
router.use((_req, res, next) => {
  if (mongoose.connection.readyState !== 1 || mongoose.connection.name !== "authentication_system_db") {
    return res.status(503).json({ success: false, message: "Timetable database is not configured." });
  }
  return next();
});

router.get("/my", authenticateToken, controller.myTimetable);
router.get("/", authenticateToken, authorizeAdmin, controller.listTimetables);
router.post("/", authenticateToken, authorizeAdmin, controller.createTimetable);
router.put("/:id", authenticateToken, authorizeAdmin, controller.updateTimetable);
router.delete("/:id", authenticateToken, authorizeAdmin, controller.deleteTimetable);
module.exports = router;
