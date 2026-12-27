const router = require("express").Router();
const authenticateToken = require("../middlewares/authenticateToken");
const authorizeAdmin = require("../middlewares/authorizeAdmin");
const controller = require("../controllers/leaveController");

router.get("/my", authenticateToken, controller.myLeaves);
router.post("/", authenticateToken, controller.applyForLeave);
router.put("/:id/cancel", authenticateToken, controller.cancelLeave);
router.get("/", authenticateToken, authorizeAdmin, controller.listLeaves);
router.put("/:id/review", authenticateToken, authorizeAdmin, controller.reviewLeave);
module.exports = router;
