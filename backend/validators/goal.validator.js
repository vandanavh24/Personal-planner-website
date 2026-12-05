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
    message: "Invalid target date format",
  });

const milestoneItem = z.object({
  title: z.string().trim().min(1).max(120),
  completed: z.boolean().optional().default(false),
});

const createGoalSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Goal title is required")
    .max(160, "Goal title cannot exceed 160 characters"),
  description: z.string().trim().max(2000).optional().default(""),
  category: z.string().trim().min(1).max(50).optional().default("Personal"),
  targetDate: optionalDate,
  progress: z.number().min(0).max(100).optional().default(0),
  status: z.enum(["Active", "Completed", "Paused"]).optional().default("Active"),
  milestones: z.array(milestoneItem).optional().default([]),
});

const updateGoalSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(2000).optional(),
  category: z.string().trim().min(1).max(50).optional(),
  targetDate: optionalDate,
  progress: z.number().min(0).max(100).optional(),
  status: z.enum(["Active", "Completed", "Paused"]).optional(),
  milestones: z.array(milestoneItem).optional(),
});

const updateGoalProgressSchema = z.object({
  progress: z.number().min(0).max(100),
});

module.exports = {
  createGoalSchema,
  updateGoalSchema,
  updateGoalProgressSchema,
};
