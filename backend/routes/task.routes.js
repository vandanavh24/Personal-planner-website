const express = require("express");
const taskController = require("../controllers/task.controller");
const { protect } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { createTaskSchema, updateTaskSchema } = require("../validators/task.validator");

const router = express.Router();

router.use(protect);

router.get("/", taskController.listTasks);
router.post("/", validate(createTaskSchema), taskController.createTask);
router.get("/:id", taskController.getTask);
router.put("/:id", validate(updateTaskSchema), taskController.updateTask);
router.patch("/:id/toggle", taskController.toggleTask);
router.delete("/:id", taskController.deleteTask);

module.exports = router;
