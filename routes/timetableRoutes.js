const router = require("express").Router();
const authenticateToken = require("../middlewares/authenticateToken");
const authorizeAdmin = require("../middlewares/authorizeAdmin");
const controller = require("../controllers/timetableController");

router.get("/my", authenticateToken, controller.myTimetable);
router.get("/", authenticateToken, authorizeAdmin, controller.listTimetables);
router.post("/", authenticateToken, authorizeAdmin, controller.createTimetable);
router.put("/:id", authenticateToken, authorizeAdmin, controller.updateTimetable);
router.delete("/:id", authenticateToken, authorizeAdmin, controller.deleteTimetable);
module.exports = router;
