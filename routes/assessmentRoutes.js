const router = require("express").Router();
const authenticateToken = require("../middlewares/authenticateToken");
const authorizeAdmin = require("../middlewares/authorizeAdmin");
const controller = require("../controllers/assessmentController");

router.get("/my", authenticateToken, controller.myAssessments);
router.get("/", authenticateToken, authorizeAdmin, controller.listAssessments);
router.post("/", authenticateToken, authorizeAdmin, controller.createAssessment);
router.put("/:id", authenticateToken, authorizeAdmin, controller.updateAssessment);
router.delete("/:id", authenticateToken, authorizeAdmin, controller.deleteAssessment);
module.exports = router;
