const router = require("express").Router();
const authenticateToken = require("../middlewares/authenticateToken");
const authorizeAdmin = require("../middlewares/authorizeAdmin");
const controller = require("../controllers/announcementController");

router.get("/", authenticateToken, controller.listAnnouncements);
router.get("/:id", authenticateToken, controller.getAnnouncement);
router.post("/", authenticateToken, authorizeAdmin, controller.createAnnouncement);
router.put("/:id", authenticateToken, authorizeAdmin, controller.updateAnnouncement);
router.delete("/:id", authenticateToken, authorizeAdmin, controller.deleteAnnouncement);
module.exports = router;
