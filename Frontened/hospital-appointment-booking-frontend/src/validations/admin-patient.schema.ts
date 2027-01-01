import { z } from "zod";
import { registerSchema } from "@/validations/form.schema";

export const adminPatientCreateSchema = registerSchema.extend({
    age: z.string()
        .regex(/^\d+$/, "Age must be a whole number.")
        .refine(
            value => Number(value) >= 1 && Number(value) <= 120,
            "Age must be between 1 and 120."
        ),

    verifiedByAdmin: z.literal(true, {
        error: "Confirm that you have verified the patient's email address."
    })
});

export type AdminPatientCreateData = z.infer<
    typeof adminPatientCreateSchema
>;