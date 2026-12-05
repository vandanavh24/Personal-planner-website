const express = require("express");
const habitController = require("../controllers/habit.controller");
const { protect } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const {
  createHabitSchema,
  updateHabitSchema,
  toggleHabitSchema,
} = require("../validators/habit.validator");

const router = express.Router();

router.use(protect);

router.get("/", habitController.listHabits);
router.get("/history", habitController.getHabitHistory);
router.post("/", validate(createHabitSchema), habitController.createHabit);
router.put("/:id", validate(updateHabitSchema), habitController.updateHabit);
router.post("/:id/toggle", validate(toggleHabitSchema), habitController.toggleHabitCompletion);
router.delete("/:id", habitController.deleteHabit);

module.exports = router;
