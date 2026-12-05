const { z } = require("zod");

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name cannot exceed 80 characters")
    .optional(),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address")
    .optional(),
  themePreference: z.enum(["light", "dark", "system"]).optional(),
  notificationPreferences: z
    .object({
      taskReminders: z.boolean().optional(),
      eventReminders: z.boolean().optional(),
      overdueAlerts: z.boolean().optional(),
      reminderLeadMinutes: z.number().int().min(5).max(1440).optional(),
    })
    .optional(),
});

const deleteAccountSchema = z.object({
  password: z.string().min(1, "Password confirmation is required to delete account"),
});

module.exports = { updateProfileSchema, deleteAccountSchema };
