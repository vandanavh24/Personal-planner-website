const express = require("express");
const eventController = require("../controllers/event.controller");
const { protect } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { createEventSchema, updateEventSchema } = require("../validators/event.validator");

const router = express.Router();

router.use(protect);

router.get("/", eventController.listEvents);
router.post("/", validate(createEventSchema), eventController.createEvent);
router.put("/:id", validate(updateEventSchema), eventController.updateEvent);
router.delete("/:id", eventController.deleteEvent);

module.exports = router;
