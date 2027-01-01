import { z } from "zod";
import { emailSchema } from "./form.schema";

export const bloodGroups = [
    "A+", "A-",
    "B+", "B-",
    "AB+", "AB-",
    "O+", "O-"
] as const;

const ageSchema = z.string().trim()
    .min(1, "Age is required.")
    .regex(/^\d+$/, "Age must be a whole number.")
    .transform(Number)
    .pipe(
        z.number().int()
            .min(1, "Age must be at least 1.")
            .max(120, "Age cannot exceed 120.")
    );

const consultationFeeSchema = z.string().trim()
    .min(1, "Consultation fee is required.")
    .regex(
        /^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/,
        "Enter a valid fee with up to two decimal places."
    )
    .transform(Number)
    .pipe(
        z.number()
            .min(0, "Consultation fee cannot be negative.")
            .max(99999999.99, "Consultation fee exceeds the allowed limit.")
    );

const experienceSchema = z.string().trim()
    .min(1, "Experience is required.")
    .regex(/^\d+$/, "Experience must be a whole number.")
    .transform(Number)
    .pipe(
        z.number().int()
            .min(0, "Experience cannot be negative.")
            .max(100, "Experience cannot exceed 100 years.")
    );

export const adminDoctorUpdateSchema = z.object({
    specialization: z.string().trim()
        .min(1, "Specialization is required.")
        .max(50, "Specialization cannot exceed 50 characters."),
    consultationFee: consultationFeeSchema,
    experienceYear: experienceSchema
});

export const adminDoctorCreateSchema = adminDoctorUpdateSchema.extend({
    fullname: z.string().trim()
        .min(1, "Full name is required.")
        .max(100, "Full name cannot exceed 100 characters."),

    email: emailSchema.transform(value => value.toLowerCase()),

    contact: z.string().trim()
        .min(1, "Contact number is required.")
        .max(20, "Contact number cannot exceed 20 characters."),

    age: ageSchema,

    gender: z.enum(["male", "female", "others"], {
        error: "Please select a gender."
    }),

    bloodgroup: z.enum(bloodGroups, {
        error: "Please select a blood group."
    }),

    password: z.string()
        .min(8, "Password must contain at least 8 characters.")
        .max(20, "Password cannot exceed 20 characters."),

    specialization: z.string().trim()
        .min(3, "Specialization must contain at least 3 characters.")
        .max(50, "Specialization cannot exceed 50 characters.")
});