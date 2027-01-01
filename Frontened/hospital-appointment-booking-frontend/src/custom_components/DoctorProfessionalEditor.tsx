"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import FormInput from "@/custom_components/FormInput";
import type { DoctorProfile } from "@/types/profile";
import { adminDoctorUpdateSchema } from "@/validations/admin-doctor.schema";

type Props = {
    doctor: DoctorProfile;
    disabled?: boolean;
};

type FieldName = "specialization" | "consultationFee" | "experienceYear";
type FieldErrors = Partial<Record<FieldName, string>>;

export default function DoctorProfessionalEditor({
    doctor,
    disabled: parentDisabled = false
}: Props) {
    const router = useRouter();
    const requestLock = useRef(false);
    const [busy, setBusy] = useState(false);
    const [pending, startTransition] = useTransition();
    const [errors, setErrors] = useState<FieldErrors>({});
    const [feedback, setFeedback] = useState<{
        error: boolean;
        message: string;
    } | null>(null);

    const [values, setValues] = useState({
        specialization: doctor.specialization,
        consultationFee: String(doctor.consultationFee),
        experienceYear: String(doctor.experienceYear)
    });

    const disabled = parentDisabled || busy || pending;

    function changeField(field: FieldName, value: string) {
        setValues(previous => ({
            ...previous,
            [field]: value
        }));

        setErrors(previous => ({
            ...previous,
            [field]: undefined
        }));

        setFeedback(null);
    }

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (disabled || requestLock.current) return;

        const validation = adminDoctorUpdateSchema.safeParse(values);

        setFeedback(null);

        if (!validation.success) {
            const fieldErrors: FieldErrors = {};

            for (const issue of validation.error.issues) {
                const field = issue.path[0];

                if (
                    field === "specialization" ||
                    field === "consultationFee" ||
                    field === "experienceYear"
                ) {
                    if (!fieldErrors[field]) {
                        fieldErrors[field] = issue.message;
                    }
                }
            }

            setErrors(fieldErrors);
            return;
        }

        setErrors({});
        requestLock.current = true;
        setBusy(true);

        try {
            const response = await fetch("/api/profile/doctor", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(values)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Unable to update professional information."
                );
            }

            if (!result.profile || result.profile.doctorid !== doctor.doctorid) {
                throw new Error(
                    "Update could not be confirmed. Refresh before retrying."
                );
            }

            setValues({
                specialization: result.profile.specialization,
                consultationFee: String(result.profile.consultationFee),
                experienceYear: String(result.profile.experienceYear)
            });

            setFeedback({
                error: false,
                message: result.message
            });

            startTransition(() => {
                router.refresh();
            });
        } catch (error) {
            setFeedback({
                error: true,
                message: error instanceof Error
                    ? error.message
                    : "Unable to update professional information."
            });
        } finally {
            requestLock.current = false;
            setBusy(false);
        }
    }

    return (
        <section className="mt-6 rounded-2xl border border-line bg-surface p-6 sm:p-8">
            <h2 className="text-xl font-bold text-heading">
                Professional Information
            </h2>

            <form noValidate onSubmit={save} className="mt-6 space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                    <FormInput
                        id="doctorid"
                        label="Doctor ID"
                        value={doctor.doctorid}
                        readOnly
                    />

                    <FormInput
                        id="specialization"
                        label="Specialization"
                        value={values.specialization}
                        maxLength={50}
                        required
                        disabled={disabled}
                        error={errors.specialization}
                        onChange={event =>
                            changeField("specialization", event.target.value)
                        }
                    />

                    <FormInput
                        id="experience"
                        label="Experience (years)"
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        required
                        value={values.experienceYear}
                        disabled={disabled}
                        error={errors.experienceYear}
                        onChange={event =>
                            changeField("experienceYear", event.target.value)
                        }
                    />

                    <FormInput
                        id="fee"
                        label="Consultation Fee (৳)"
                        type="number"
                        min={0}
                        max={99999999.99}
                        step="0.01"
                        required
                        value={values.consultationFee}
                        disabled={disabled}
                        error={errors.consultationFee}
                        onChange={event =>
                            changeField("consultationFee", event.target.value)
                        }
                    />
                </div>

                <button
                    type="submit"
                    disabled={disabled}
                    className="btn-primary"
                >
                    {busy ? "Saving..." : "Save professional information"}
                </button>

                {feedback && (
                    <p
                        role={feedback.error ? "alert" : "status"}
                        className={`rounded-lg p-3 text-sm ${
                            feedback.error
                                ? "bg-red-50 text-red-700"
                                : "bg-emerald-50 text-emerald-800"
                        }`}
                    >
                        {feedback.message}
                    </p>
                )}
            </form>
        </section>
    );
}