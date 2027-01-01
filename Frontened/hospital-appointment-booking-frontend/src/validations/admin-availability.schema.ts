import { z } from "zod";
import { availabilityDateSchema } from "@/validations/availability.schema";

const timeSchema = z.string().regex(
    /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/
);

export const adminAvailabilitySlotSchema = z.object({
    slotid: z.number().int().positive(),
    start_time: timeSchema,
    end_time: timeSchema,
    status: z.enum(["AVAILABLE", "BOOKED"])
});

export const adminAvailabilityDoctorSchema = z.object({
    doctorid: z.number().int().positive(),
    fullname: z.string(),
    specialization: z.string(),
    isActive: z.boolean(),
    isEmailVerified: z.boolean(),
    slots: z.array(adminAvailabilitySlotSchema)
});

export const adminAvailabilityResponseSchema = z.object({
    slotDate: availabilityDateSchema,
    today: availabilityDateSchema,
    doctors: z.array(adminAvailabilityDoctorSchema)
});

export type AdminAvailabilityDoctor = z.infer<
    typeof adminAvailabilityDoctorSchema
>;

export type AdminAvailabilitySlot = z.infer<
    typeof adminAvailabilitySlotSchema
>;

export type AdminAvailabilityResponse = z.infer<
    typeof adminAvailabilityResponseSchema
>;