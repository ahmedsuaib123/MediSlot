import { z } from "zod";

export const emailSchema = z.string().trim()
    .min(1, "Email address is required.")
    .max(150, "Email cannot exceed 150 characters.")
    .pipe(z.email("Enter a valid email address."));

const passwordSchema = z.string()
    .min(8, "Password must contain at least 8 characters.")
    .max(20, "Password cannot exceed 20 characters.");

const otpSchema = z.string()
    .regex(/^\d{6}$/, "OTP must be exactly 6 digits.");

const nameSchema = z.string().trim()
    .min(3, "Full name must contain at least 3 characters.")
    .max(100, "Full name cannot exceed 100 characters.");

const phoneSchema = z.string().trim().regex(
    /^(?:\+8801|8801|01)[3-9]\d{8}$/,
    "Enter a valid Bangladesh mobile number."
);

// Login
export const loginSchema = z.object({
    email: emailSchema,
    password: z.string().min(1, "Password is required."),
});

// Patient Registration
export const registerSchema = z.object({
    fullName: nameSchema,
    email: emailSchema,
    contact: phoneSchema,
    password: passwordSchema,
    age: z.string()
        .regex(/^\d+$/, "Age must be a whole number.")
        .refine(
            value => Number(value) >= 0 && Number(value) <= 120,
            "Age must be between 0 and 120."
        ),
    gender: z.enum(["male", "female", "others"], {
        error: "Please select your gender.",
    }),
    bloodGroup: z.enum(
        ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
        { error: "Please select your blood group." }
    ),
    address: z.string().trim()
        .min(1, "Address is required.")
        .max(1000, "Address cannot exceed 1000 characters."),
    emergencyContact: phoneSchema,
});

// Doctor Registration
export const doctorRegisterSchema = registerSchema
    .omit({
        address: true,
        emergencyContact: true,
    })
    .extend({
        age: z.string()
            .regex(/^\d+$/, "Age must be a whole number.")
            .refine(
                value => Number(value) >= 18 && Number(value) <= 120,
                "Age must be between 18 and 120."
            ),
        specialization: z.string().trim()
            .min(1, "Specialization is required.")
            .max(50, "Specialization cannot exceed 50 characters."),
        consultationFee: z.string()
            .regex(
                /^\d+(\.\d{1,2})?$/,
                "Enter a valid consultation fee."
            )
            .refine(
                value =>
                    Number.isFinite(Number(value)) &&
                    Number(value) >= 0,
                "Consultation fee must be a valid non-negative number."
            ),
        experienceYear: z.string()
            .regex(/^\d+$/, "Experience must be a whole number.")
            .refine(
                value => Number(value) >= 0 && Number(value) <= 60,
                "Experience must be between 0 and 60 years."
            ),
    });

// Email Verification
export const verifyEmailSchema = z.object({
    email: emailSchema,
    otp: otpSchema,
});

// Reset Password
export const resetPasswordSchema = z.object({
    email: emailSchema,
    otp: otpSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(
        1,
        "Please confirm your password."
    ),
}).refine(data => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
});

// Appointment Booking
export const bookingSchema = z.object({
    slotId: z.number().int().positive(
        "Please select an available time."
    ),
    reason: z.string().trim()
        .min(1, "Appointment reason is required.")
        .max(500, "Appointment reason cannot exceed 500 characters."),
});

// Doctor Slot
const timeSchema = z.string().regex(
    /^([01]\d|2[0-3]):[0-5]\d$/,
    "Select a valid time."
);

export const slotSchema = z.object({
    slotDate: z.iso.date("Select a valid date."),
    start_time: timeSchema,
    end_time: timeSchema,
}).refine(data => data.start_time < data.end_time, {
    path: ["end_time"],
    message: "End time must be after start time.",
}).refine(
    data => Date.parse(
        `${data.slotDate}T${data.start_time}:00+06:00`
    ) > Date.now(),
    {
        path: ["start_time"],
        message: "Select a future date and start time.",
    }
);

// Profile Information
export const accountSchema = z.object({
    contact: phoneSchema,
}).strict();

// Patient Profile
export const patientProfileSchema = z.object({
    address: z.string().trim()
        .max(1000, "Address cannot exceed 1000 characters."),
    emergencyContact: z.string().trim().refine(
        value => value === "" || phoneSchema.safeParse(value).success,
        "Enter a valid emergency contact."
    ),
});

// Profile Picture
export const pictureSchema = z.file()
    .min(1, "Choose an image.")
    .max(2 * 1024 * 1024, "Image cannot exceed 2 MB.")
    .mime(
        ["image/jpeg", "image/png", "image/webp"],
        "Choose a JPG, PNG or WebP image."
    );

// Convert Zod Errors Into Form Field Errors
export function getFieldErrors<T extends string>(
    schema: z.ZodType,
    data: unknown
) {
    const result = schema.safeParse(data);
    const errors: Partial<Record<T, string>> = {};

    if (!result.success) {
        for (const issue of result.error.issues) {
            const field = issue.path[0];
            if (
                typeof field === "string" &&
                !errors[field as T]
            ) {
                errors[field as T] = issue.message;
            }
        }
    }
    return errors;
}