const express = require("express");
const userController = require("../controllers/user.controller");
const { protect } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { uploadAvatar } = require("../middleware/upload");
const {
  updateProfileSchema,
  deleteAccountSchema,
} = require("../validators/user.validator");

const router = express.Router();

router.use(protect);

router.get("/profile", userController.getProfile);
router.put("/profile", validate(updateProfileSchema), userController.updateProfile);
router.post("/avatar", uploadAvatar.single("avatar"), userController.uploadAvatar);
router.delete("/account", validate(deleteAccountSchema), userController.deleteAccount);

module.exports = router;
