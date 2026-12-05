const { z } = require("zod");

const createHabitSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Habit name is required")
    .max(120, "Habit name cannot exceed 120 characters"),
  description: z.string().trim().max(500).optional().default(""),
  frequency: z.enum(["daily", "weekly"]).optional().default("daily"),
  targetDaysPerWeek: z.number().int().min(1).max(7).optional().default(7),
  category: z.string().trim().min(1).max(50).optional().default("Wellness"),
  color: z.string().trim().max(30).optional().default("#10b981"),
});

const updateHabitSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  frequency: z.enum(["daily", "weekly"]).optional(),
  targetDaysPerWeek: z.number().int().min(1).max(7).optional(),
  category: z.string().trim().min(1).max(50).optional(),
  color: z.string().trim().max(30).optional(),
  archived: z.boolean().optional(),
});

const toggleHabitSchema = z.object({
  dateKey: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "dateKey must follow YYYY-MM-DD format")
    .optional(),
  notes: z.string().trim().max(250).optional(),
});

module.exports = { createHabitSchema, updateHabitSchema, toggleHabitSchema };
