const { z } = require("zod");

const optionalDate = z
  .union([z.string(), z.date(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === "") return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? "INVALID_DATE" : d;
  })
  .refine((val) => val !== "INVALID_DATE", {
    message: "Invalid due date format",
  });

const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Task title is required")
    .max(160, "Task title cannot exceed 160 characters"),
  description: z.string().trim().max(2000).optional().default(""),
  dueDate: optionalDate,
  priority: z.enum(["High", "Medium", "Low"]).optional().default("Medium"),
  category: z.string().trim().min(1).max(50).optional().default("General"),
  status: z.enum(["To Do", "In Progress", "Completed"]).optional().default("To Do"),
});

const updateTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Task title cannot be empty")
    .max(160, "Task title cannot exceed 160 characters")
    .optional(),
  description: z.string().trim().max(2000).optional(),
  dueDate: optionalDate,
  priority: z.enum(["High", "Medium", "Low"]).optional(),
  category: z.string().trim().min(1).max(50).optional(),
  status: z.enum(["To Do", "In Progress", "Completed"]).optional(),
});

module.exports = { createTaskSchema, updateTaskSchema };
