const Event = require("../models/Event");
const { AppError } = require("../middleware/errorHandler");

async function listEvents(req, res, next) {
  try {
    const { start, end, category } = req.query;
    const filter = { user: req.user._id };

    if (category && category !== "All") {
      filter.category = category;
    }

    if (start && end) {
      filter.endDate = { $gte: new Date(start) };
      filter.startDate = { $lte: new Date(end) };
    }

    const events = await Event.find(filter).sort({ startDate: 1 }).lean();
    res.json({
      success: true,
      count: events.length,
      events,
    });
  } catch (err) {
    next(err);
  }
}

async function createEvent(req, res, next) {
  try {
    const event = await Event.create({
      ...req.body,
      user: req.user._id,
    });
    res.status(201).json({
      success: true,
      message: "Event created",
      event,
    });
  } catch (err) {
    next(err);
  }
}

async function updateEvent(req, res, next) {
  try {
    const event = await Event.findOne({ _id: req.params.id, user: req.user._id });
    if (!event) {
      return next(new AppError("Event not found", 404));
    }

    Object.assign(event, req.body);
    if (event.endDate < event.startDate) {
      return next(new AppError("End date must be after or equal to start date", 400));
    }
    await event.save();

    res.json({
      success: true,
      message: "Event updated",
      event,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteEvent(req, res, next) {
  try {
    const event = await Event.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!event) {
      return next(new AppError("Event not found", 404));
    }
    res.json({
      success: true,
      message: "Event deleted",
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listEvents,
  createEvent,
  updateEvent,
  deleteEvent,
};
