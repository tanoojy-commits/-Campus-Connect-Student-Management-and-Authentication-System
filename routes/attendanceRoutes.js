const router = require("express").Router();
const authenticateToken = require("../middlewares/authenticateToken");
const authorizeAdmin = require("../middlewares/authorizeAdmin");
const controller = require("../controllers/attendanceController");

router.get("/my-attendance", authenticateToken, controller.myAttendance);
router.get("/my-summary", authenticateToken, controller.mySummary);
router.get("/student/:id", authenticateToken, authorizeAdmin, controller.studentAttendance);
router.get("/", authenticateToken, authorizeAdmin, controller.listAttendance);
router.post("/", authenticateToken, authorizeAdmin, controller.createAttendance);
router.put("/:id", authenticateToken, authorizeAdmin, controller.updateAttendance);
module.exports = router;
