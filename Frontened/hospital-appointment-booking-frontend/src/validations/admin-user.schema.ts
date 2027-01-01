import { z } from "zod";

export const adminUserUpdateSchema = z.object({
    fullname: z.string()
        .trim()
        .min(1, "Full name is required.")
        .max(100, "Full name cannot exceed 100 characters."),

    contact: z.string()
        .trim()
        .min(1, "Contact number is required.")
        .max(20, "Contact number cannot exceed 20 characters.")
}).strict();

export type AdminUserUpdate = z.infer<typeof adminUserUpdateSchema>;