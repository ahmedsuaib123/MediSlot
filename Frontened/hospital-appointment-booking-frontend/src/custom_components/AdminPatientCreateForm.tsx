"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import FormInput from "@/custom_components/FormInput";
import useFormReady from "@/custom_components/useFormReady";
import { adminPatientCreateSchema } from "@/validations/admin-patient.schema";

type FieldName = keyof typeof adminPatientCreateSchema.shape;
type FieldErrors = Partial<Record<FieldName, string>>;

type Feedback = {
    error: boolean;
    message: string;
};

const bloodGroups = [
    "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"
];

const inputClass = "h-12 w-full rounded-lg border border-line bg-surface px-4 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

export default function AdminPatientCreateForm({
    disabled: externalDisabled = false
}: {
    disabled?: boolean;
}) {
    const router = useRouter();
    const ready = useFormReady();
    const requestLock = useRef(false);

    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [pending, startTransition] = useTransition();
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState<FieldErrors>({});
    const [feedback, setFeedback] = useState<Feedback | null>(null);

    const disabled = !ready || busy || pending || externalDisabled;

    // Open Form
    function openForm() {
        if (disabled) return;

        setErrors({});
        setFeedback(null);
        setShowPassword(false);
        setOpen(true);
    }

    // Close Form
    function closeForm() {
        if (disabled) return;

        setOpen(false);
        setErrors({});
        setFeedback(null);
        setShowPassword(false);
    }

    // Clear Field Error
    function clearError(field: FieldName) {
        setErrors(previous => ({
            ...previous,
            [field]: undefined
        }));

        setFeedback(null);
    }

    // Display Field Error
    function fieldError(field: FieldName) {
        return errors[field] ? (
            <p
                id={`create-patient-${field}-error`}
                className="mt-1.5 text-xs text-red-600"
            >
                {errors[field]}
            </p>
        ) : null;
    }

    // Create Patient Account
    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (disabled || requestLock.current) return;

        const element = event.currentTarget;
        const form = new FormData(element);
        const value = (name: string) => String(form.get(name) ?? "");

        const validation = adminPatientCreateSchema.safeParse({
            fullName: value("fullName"),
            email: value("email"),
            contact: value("contact"),
            password: value("password"),
            age: value("age"),
            gender: value("gender"),
            bloodGroup: value("bloodGroup"),
            emergencyContact: value("emergencyContact"),
            address: value("address"),
            verifiedByAdmin: form.get("verifiedByAdmin") === "on"
        });

        setFeedback(null);

        if (!validation.success) {
            const fieldErrors: FieldErrors = {};

            for (const issue of validation.error.issues) {
                const field = issue.path[0] as FieldName;

                if (!fieldErrors[field]) {
                    fieldErrors[field] = issue.message;
                }
            }

            setErrors(fieldErrors);
            return;
        }

        setErrors({});
        requestLock.current = true;
        setBusy(true);

        try {
            const response = await fetch("/api/admin/patients/create", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(validation.data)
            });

            const result = await response.json().catch(() => null);

            if (!response.ok) {
                throw new Error(
                    result?.message ||
                    "Creation could not be confirmed. Check the patient list before retrying."
                );
            }

            if (!Number.isSafeInteger(result?.data?.patientid)) {
                throw new Error(
                    "Creation could not be confirmed. Check the patient list before retrying."
                );
            }

            element.reset();
            setOpen(false);
            setShowPassword(false);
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
                    : "Creation could not be confirmed. Check the patient list before retrying."
            });
        } finally {
            requestLock.current = false;
            setBusy(false);
        }
    }

    return (
        <div className="mb-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-heading">
                    Patient management
                </h2>

                {!open && (
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={openForm}
                        className="btn-primary disabled:opacity-50"
                    >
                        + Add patient
                    </button>
                )}
            </div>

            {/* Feedback */}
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

            {/* Patient Creation Form */}
            {open && (
                <section className="rounded-xl border border-line bg-page p-5 sm:p-6">
                    <h3 className="text-lg font-bold text-heading">
                        Create patient account
                    </h3>

                    <form
                        method="post"
                        noValidate
                        onSubmit={submit}
                        className="mt-5"
                    >
                        <fieldset
                            disabled={disabled}
                            className="grid gap-5 sm:grid-cols-2"
                        >
                            <FormInput
                                id="create-patient-fullName"
                                name="fullName"
                                label="Full name"
                                placeholder="Enter full name"
                                maxLength={100}
                                error={errors.fullName}
                                onChange={() => clearError("fullName")}
                                required
                            />

                            <FormInput
                                id="create-patient-email"
                                name="email"
                                label="Email address"
                                type="email"
                                placeholder="you@example.com"
                                maxLength={150}
                                error={errors.email}
                                onChange={() => clearError("email")}
                                required
                            />

                            <FormInput
                                id="create-patient-contact"
                                name="contact"
                                label="Contact number"
                                type="tel"
                                placeholder="01XXXXXXXXX"
                                maxLength={20}
                                error={errors.contact}
                                onChange={() => clearError("contact")}
                                required
                            />

                            {/* Password */}
                            <div className="relative">
                                <FormInput
                                    id="create-patient-password"
                                    name="password"
                                    label="Password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Create a password"
                                    autoComplete="new-password"
                                    minLength={8}
                                    maxLength={20}
                                    error={errors.password}
                                    className="pr-16"
                                    onChange={() => clearError("password")}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(value => !value)}
                                    className="absolute right-4 top-[42px] text-sm font-semibold text-brand"
                                >
                                    {showPassword ? "Hide" : "Show"}
                                </button>
                            </div>

                            <FormInput
                                id="create-patient-age"
                                name="age"
                                label="Age"
                                type="number"
                                placeholder="Enter age"
                                min={1}
                                max={120}
                                step={1}
                                error={errors.age}
                                onChange={() => clearError("age")}
                                required
                            />

                            {/* Gender */}
                            <div>
                                <label
                                    htmlFor="create-patient-gender"
                                    className="mb-2 block text-sm font-semibold text-heading"
                                >
                                    Gender
                                </label>

                                <select
                                    id="create-patient-gender"
                                    name="gender"
                                    defaultValue=""
                                    className={inputClass}
                                    aria-invalid={Boolean(errors.gender)}
                                    aria-describedby={errors.gender
                                        ? "create-patient-gender-error"
                                        : undefined}
                                    onChange={() => clearError("gender")}
                                    required
                                >
                                    <option value="" disabled>Select gender</option>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                    <option value="others">Others</option>
                                </select>

                                {fieldError("gender")}
                            </div>

                            {/* Blood Group */}
                            <div>
                                <label
                                    htmlFor="create-patient-bloodGroup"
                                    className="mb-2 block text-sm font-semibold text-heading"
                                >
                                    Blood group
                                </label>

                                <select
                                    id="create-patient-bloodGroup"
                                    name="bloodGroup"
                                    defaultValue=""
                                    className={inputClass}
                                    aria-invalid={Boolean(errors.bloodGroup)}
                                    aria-describedby={errors.bloodGroup
                                        ? "create-patient-bloodGroup-error"
                                        : undefined}
                                    onChange={() => clearError("bloodGroup")}
                                    required
                                >
                                    <option value="" disabled>Select blood group</option>

                                    {bloodGroups.map(group => (
                                        <option key={group} value={group}>
                                            {group}
                                        </option>
                                    ))}
                                </select>

                                {fieldError("bloodGroup")}
                            </div>

                            <FormInput
                                id="create-patient-emergencyContact"
                                name="emergencyContact"
                                label="Emergency contact"
                                type="tel"
                                placeholder="01XXXXXXXXX"
                                maxLength={20}
                                error={errors.emergencyContact}
                                onChange={() => clearError("emergencyContact")}
                                required
                            />

                            {/* Address */}
                            <div className="sm:col-span-2">
                                <label
                                    htmlFor="create-patient-address"
                                    className="mb-2 block text-sm font-semibold text-heading"
                                >
                                    Address
                                </label>
                                <textarea
                                    id="create-patient-address"
                                    name="address"
                                    rows={3}
                                    maxLength={1000}
                                    placeholder="Enter residential address"
                                    className="w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                                    aria-invalid={Boolean(errors.address)}
                                    aria-describedby={errors.address
                                        ? "create-patient-address-error"
                                        : undefined}
                                    onChange={() => clearError("address")}
                                    required
                                />

                                {fieldError("address")}
                            </div>

                            {/* Email Verification */}
                            <div className="sm:col-span-2">
                                <label className="flex items-start gap-3 text-sm text-heading">
                                    <input
                                        type="checkbox"
                                        name="verifiedByAdmin"
                                        className="mt-1 h-4 w-4 accent-brand"
                                        onChange={() => clearError("verifiedByAdmin")}
                                        aria-describedby={errors.verifiedByAdmin
                                            ? "create-patient-verifiedByAdmin-error"
                                            : undefined}
                                    />
                                    <span>
                                        I have verified the patient&apos;s email address.
                                    </span>
                                </label>

                                {fieldError("verifiedByAdmin")}
                            </div>

                            {/* Form Actions */}
                            <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-4 sm:col-span-2">
                                <button
                                    type="button"
                                    onClick={closeForm}
                                    className="btn-secondary"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={disabled}
                                    className="btn-primary disabled:opacity-50"
                                >
                                    {busy ? "Creating account..." : "Create patient"}
                                </button>
                            </div>
                        </fieldset>
                    </form>
                </section>
            )}
        </div>
    );
}