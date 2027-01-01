"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import FormInput from "@/custom_components/FormInput";
import PasswordInput from "@/custom_components/PasswordInput";
import useFormReady from "@/custom_components/useFormReady";
import type {
    RegistrationRole,
    RegisterFormData,
    DoctorRegisterFormData
} from "@/types/auth";
import { register, registerDoctor, getApiError } from "@/services/auth";
import {
    registerSchema,
    doctorRegisterSchema,
    getFieldErrors
} from "@/validations/form.schema";

type FormData = RegisterFormData & DoctorRegisterFormData;
type RegisterErrors = Partial<Record<keyof FormData, string>>;

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const initialForm: FormData = {
    fullName: "",
    email: "",
    contact: "",
    password: "",
    age: "",
    gender: "",
    bloodGroup: "",
    address: "",
    emergencyContact: "",
    specialization: "",
    consultationFee: "",
    experienceYear: "",
};

export default function RegisterForm() {
    const ready = useFormReady();
    const [role, setRole] = useState<RegistrationRole>("PATIENT");
    const [form, setForm] = useState<FormData>(initialForm);
    const [errors, setErrors] = useState<RegisterErrors>({});
    const [loading, setLoading] = useState(false);
    const [registered, setRegistered] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const isDoctor = role === "DOCTOR";

    function changeRole(value: RegistrationRole) {
        if (loading || registered) return;
        setRole(value);
        setErrors({});
        setErrorMessage("");
    }

    function updateField(field: keyof FormData, value: string) {
        setForm(previous => ({ ...previous, [field]: value }));
        setErrors(previous => ({ ...previous, [field]: undefined }));
        setErrorMessage("");
    }

    function selectClass(error?: string) {
        return `h-12 w-full rounded-lg border bg-surface px-4
            text-sm text-ink outline-none transition
            focus:ring-2 focus:ring-brand/20
            ${error ? "border-red-500" : "border-line focus:border-brand"}`;
    }

    async function handleRegister(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!ready || loading || registered) return;

        setErrorMessage("");
        const validationErrors = getFieldErrors<keyof FormData>(
            isDoctor ? doctorRegisterSchema : registerSchema,
            form
        );

        setErrors(validationErrors);

        if (Object.keys(validationErrors).length > 0) {
            setErrorMessage("Please correct the highlighted fields.");
            return;
        }

        try {
            setLoading(true);

            const commonData = {
                fullName: form.fullName.trim(),
                email: form.email.trim().toLowerCase(),
                contact: form.contact.trim(),
                password: form.password,
                age: Number(form.age),
                gender: form.gender,
                bloodGroup: form.bloodGroup,
            };

            if (isDoctor) {
                await registerDoctor({
                    ...commonData,
                    specialization: form.specialization.trim(),
                    consultationFee: Number(form.consultationFee),
                    experienceYear: Number(form.experienceYear),
                });

                setSuccessMessage(
                    "Registration successful! Verify your email and wait for administrator approval."
                );
            } else {
                await register({
                    ...commonData,
                    address: form.address.trim(),
                    emergencyContact: form.emergencyContact.trim(),
                });

                setSuccessMessage(
                    "Registration successful! Check your email for the verification OTP."
                );
            }

            setRegistered(true);
            setForm(previous => ({ ...previous, password: "" }));
        } catch (error: unknown) {
            setErrorMessage(getApiError(error));
        } finally {
            setLoading(false);
        }
    }

    if (registered) {
        return (
            <div className="space-y-6">
                <div role="status" className="rounded-xl border border-green-200 bg-green-50 p-6 text-center">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-3xl text-green-600">
                        ✓
                    </div>
                    <h2 className="text-xl font-bold text-green-800">
                        Registration Successful!
                    </h2>
                    <p className="mt-3 text-sm text-green-700">
                        {successMessage}
                    </p>
                    <p className="mt-3 break-all text-sm font-semibold text-green-800">
                        {form.email}
                    </p>
                </div>
                <Link href="/verify-email" className="btn-primary flex w-full items-center justify-center">
                    Continue to Email Verification
                </Link>
                <p className="text-center text-sm text-muted">
                    Already have an active account?{" "}
                    <Link href="/login" className="font-semibold text-brand hover:underline">
                        Login
                    </Link>
                </p>
            </div>
        );
    }

    return (
        <form method="post" onSubmit={handleRegister} className="space-y-6" noValidate>
            {errorMessage && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <p className="font-semibold">Registration Failed</p>
                    <p className="mt-1 whitespace-pre-line">{errorMessage}</p>
                </div>
            )}

            {/* Registration Role */}
            <fieldset disabled={!ready || loading}>
                <legend className="mb-3 text-sm font-semibold text-heading">
                    Register as
                </legend>
                <div className="grid grid-cols-2 gap-3 rounded-lg bg-hero p-1">
                    {(["PATIENT", "DOCTOR"] as const).map(value => (
                        <label
                            key={value}
                            className={`flex cursor-pointer items-center justify-center gap-2
                                rounded-lg border px-4 py-3 text-sm font-semibold transition
                                ${role === value
                                    ? "border-brand bg-surface text-brand"
                                    : "border-transparent text-muted"}`}
                        >
                            <input
                                type="radio"
                                name="registrationRole"
                                value={value}
                                checked={role === value}
                                onChange={() => changeRole(value)}
                                className="accent-brand"
                            />
                            {value === "PATIENT" ? "Patient" : "Doctor"}
                        </label>
                    ))}
                </div>
            </fieldset>

            <fieldset disabled={!ready || loading}>
                <div className="grid gap-5 sm:grid-cols-2">
                    <FormInput
                        id="fullName"
                        name="fullName"
                        label="Full Name"
                        placeholder="Enter your full name"
                        autoComplete="name"
                        value={form.fullName}
                        onChange={e => updateField("fullName", e.target.value)}
                        error={errors.fullName}
                        maxLength={100}
                        required
                    />
                    <FormInput
                        id="email"
                        name="email"
                        label="Email Address"
                        type="email"
                        placeholder="you@example.com"
                        autoComplete="email"
                        value={form.email}
                        onChange={e => updateField("email", e.target.value)}
                        error={errors.email}
                        maxLength={150}
                        required
                    />
                    <FormInput
                        id="contact"
                        name="contact"
                        label="Contact Number"
                        type="tel"
                        placeholder="Enter your contact number"
                        autoComplete="tel"
                        value={form.contact}
                        onChange={e => updateField("contact", e.target.value)}
                        error={errors.contact}
                        required
                    />
                    <PasswordInput
                        id="password"
                        name="password"
                        label="Password"
                        placeholder="Create a password"
                        autoComplete="new-password"
                        value={form.password}
                        onChange={value => updateField("password", value)}
                        error={errors.password}
                        maxLength={20}
                        required
                    />
                    <FormInput
                        id="age"
                        name="age"
                        label="Age"
                        type="number"
                        placeholder="Enter your age"
                        min={isDoctor ? 18 : 0}
                        max={120}
                        step={1}
                        value={form.age}
                        onChange={e => updateField("age", e.target.value)}
                        error={errors.age}
                        required
                    />
                    <div>
                        <label htmlFor="gender" className="mb-2 block text-sm font-semibold text-heading">
                            Gender
                        </label>
                        <select
                            id="gender"
                            name="gender"
                            value={form.gender}
                            onChange={e => updateField("gender", e.target.value)}
                            className={selectClass(errors.gender)}
                            aria-invalid={Boolean(errors.gender)}
                            required
                        >
                            <option value="">Select gender</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="others">Others</option>
                        </select>
                        {errors.gender && (
                            <p className="mt-1.5 text-xs text-red-600">{errors.gender}</p>
                        )}
                    </div>
                    <div>
                        <label htmlFor="bloodGroup" className="mb-2 block text-sm font-semibold text-heading">
                            Blood Group
                        </label>
                        <select
                            id="bloodGroup"
                            name="bloodGroup"
                            value={form.bloodGroup}
                            onChange={e => updateField("bloodGroup", e.target.value)}
                            className={selectClass(errors.bloodGroup)}
                            aria-invalid={Boolean(errors.bloodGroup)}
                            required
                        >
                            <option value="">Select blood group</option>
                            {bloodGroups.map(group => (
                                <option key={group} value={group}>{group}</option>
                            ))}
                        </select>
                        {errors.bloodGroup && (
                            <p className="mt-1.5 text-xs text-red-600">{errors.bloodGroup}</p>
                        )}
                    </div>

                    {/* Doctor Information */}
                    {isDoctor ? (
                        <>
                            <FormInput
                                id="specialization"
                                name="specialization"
                                label="Specialization"
                                placeholder="e.g. Cardiology"
                                maxLength={50}
                                value={form.specialization}
                                onChange={e => updateField("specialization", e.target.value)}
                                error={errors.specialization}
                                required
                            />
                            <FormInput
                                id="consultationFee"
                                name="consultationFee"
                                label="Consultation Fee (BDT)"
                                type="number"
                                placeholder="e.g. 1200"
                                min={0}
                                step={0.01}
                                value={form.consultationFee}
                                onChange={e => updateField("consultationFee", e.target.value)}
                                error={errors.consultationFee}
                                required
                            />
                            <FormInput
                                id="experienceYear"
                                name="experienceYear"
                                label="Experience (years)"
                                type="number"
                                placeholder="0 to 60"
                                min={0}
                                max={60}
                                step={1}
                                value={form.experienceYear}
                                onChange={e => updateField("experienceYear", e.target.value)}
                                error={errors.experienceYear}
                                required
                            />
                        </>
                    ) : (
                        <>
                            {/* Patient Information */}
                            <FormInput
                                id="emergencyContact"
                                name="emergencyContact"
                                label="Emergency Contact"
                                type="tel"
                                placeholder="01XXXXXXXXX"
                                value={form.emergencyContact}
                                onChange={e => updateField("emergencyContact", e.target.value)}
                                error={errors.emergencyContact}
                                required
                            />
                            <div className="sm:col-span-2">
                                <label htmlFor="address" className="mb-2 block text-sm font-semibold text-heading">
                                    Address
                                </label>
                                <textarea
                                    id="address"
                                    name="address"
                                    rows={3}
                                    maxLength={1000}
                                    autoComplete="street-address"
                                    placeholder="Enter your residential address"
                                    value={form.address}
                                    onChange={e => updateField("address", e.target.value)}
                                    aria-invalid={Boolean(errors.address)}
                                    className={`w-full resize-y rounded-lg border bg-surface
                                        px-4 py-3 text-sm text-ink outline-none
                                        focus:ring-2 focus:ring-brand/20
                                        ${errors.address
                                            ? "border-red-500"
                                            : "border-line focus:border-brand"}`}
                                    required
                                />
                                {errors.address && (
                                    <p className="mt-1.5 text-xs text-red-600">{errors.address}</p>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </fieldset>
            <button
                type="submit"
                disabled={!ready || loading || registered}
                className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
            >
                {!ready ? "Loading form..." : loading ? "Creating Account..." : "Create Account"}
            </button>
            <p className="text-sm text-muted">
                Already have an account?{" "}
                <Link href="/login" className="font-semibold text-brand hover:underline">
                    Login
                </Link>
            </p>
        </form>
    );
}