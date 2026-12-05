const { z } = require("zod");

const parsedDate = (label) =>
  z
    .union([z.string().min(1), z.date()])
    .transform((val) => {
      const d = new Date(val);
      return Number.isNaN(d.getTime()) ? null : d;
    })
    .refine((val) => val instanceof Date, {
      message: `Valid ${label} is required`,
    });

const createEventSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Event title is required")
      .max(160, "Event title cannot exceed 160 characters"),
    description: z.string().trim().max(2000).optional().default(""),
    startDate: parsedDate("start date"),
    endDate: parsedDate("end date"),
    allDay: z.boolean().optional().default(false),
    category: z.string().trim().min(1).max(50).optional().default("Schedule"),
    color: z.string().trim().max(30).optional().default("#4f46e5"),
    location: z.string().trim().max(160).optional().default(""),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must be after or equal to start date",
    path: ["endDate"],
  });

const updateEventSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(2000).optional(),
  startDate: parsedDate("start date").optional(),
  endDate: parsedDate("end date").optional(),
  allDay: z.boolean().optional(),
  category: z.string().trim().min(1).max(50).optional(),
  color: z.string().trim().max(30).optional(),
  location: z.string().trim().max(160).optional(),
});

module.exports = { createEventSchema, updateEventSchema };
