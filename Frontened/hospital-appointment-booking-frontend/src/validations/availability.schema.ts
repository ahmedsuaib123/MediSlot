import { z } from "zod";

export const availabilityDateSchema = z.iso.date(
    "Select a valid date."
);

const startTimeSchema = z.string().regex(
    /^(0[89]|1\d|2[01]):(00|30)$/,
    "Select a valid 30-minute slot."
);

export const availabilitySchema = z.strictObject({
    slotDate: availabilityDateSchema,

    startTimes: z.array(startTimeSchema)
        .max(28, "Maximum 28 slots can be selected.")
        .refine(
            values => new Set(values).size === values.length,
            "Duplicate slots are not allowed."
        )
});

const availabilitySlotSchema = z.object({
    start_time: startTimeSchema,
    end_time: z.string(),
    slotid: z.number().int().positive().nullable(),
    selected: z.boolean(),
    status: z.enum(["AVAILABLE", "BOOKED", "UNSELECTED"]),
    locked: z.boolean(),
    blockedByLegacy: z.boolean()
});

const legacySlotSchema = z.object({
    slotid: z.number().int().positive(),
    doctorid: z.number().int().positive(),
    doctorname: z.string(),
    slotDate: availabilityDateSchema,
    start_time: z.string(),
    end_time: z.string(),
    status: z.enum(["AVAILABLE", "BOOKED"])
});

export const availabilityResponseSchema = z.object({
    doctorId: z.number().int().positive(),
    slotDate: availabilityDateSchema,
    today: availabilityDateSchema,
    minDate: availabilityDateSchema,
    maxDate: availabilityDateSchema,
    canEdit: z.boolean(),
    slots: z.array(availabilitySlotSchema)
        .length(28)
        .refine(
            slots => new Set(
                slots.map(slot => slot.start_time)
            ).size === 28,
            "Invalid availability slots."
        ),
    legacySlots: z.array(legacySlotSchema)
});

export type AvailabilityInput = z.infer<typeof availabilitySchema>;
export type AvailabilitySlot = z.infer<typeof availabilitySlotSchema>;
export type AvailabilityResponse = z.infer<typeof availabilityResponseSchema>;