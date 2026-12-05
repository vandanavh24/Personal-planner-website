const express = require("express");
const goalController = require("../controllers/goal.controller");
const { protect } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const {
  createGoalSchema,
  updateGoalSchema,
  updateGoalProgressSchema,
} = require("../validators/goal.validator");

const router = express.Router();

router.use(protect);

router.get("/", goalController.listGoals);
router.post("/", validate(createGoalSchema), goalController.createGoal);
router.put("/:id", validate(updateGoalSchema), goalController.updateGoal);
router.patch(
  "/:id/progress",
  validate(updateGoalProgressSchema),
  goalController.updateGoalProgress
);
router.delete("/:id", goalController.deleteGoal);

module.exports = router;
