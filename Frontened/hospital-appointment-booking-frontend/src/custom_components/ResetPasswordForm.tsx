"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import FormInput from "@/custom_components/FormInput";
import PasswordInput from "@/custom_components/PasswordInput";
import AuthFeedback from "@/custom_components/AuthFeedback";
import useFormReady from "@/custom_components/useFormReady";
import { resetPassword, getApiError } from "@/services/auth";
import { resetPasswordSchema, getFieldErrors } from "@/validations/form.schema";

type ResetErrors = {
    email?: string;
    otp?: string;
    password?: string;
    confirmPassword?: string;
};

export default function ResetPasswordForm() {
    const ready = useFormReady();
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [errors, setErrors] = useState<ResetErrors>({});
    const [loading, setLoading] = useState(false);
    const [completed, setCompleted] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const disabled = !ready || loading || completed;

    function validateForm(): ResetErrors {
        return getFieldErrors<keyof ResetErrors>(
            resetPasswordSchema,
            { email, otp, password, confirmPassword }
        );
    }

    function clearFieldError(field: keyof ResetErrors) {
        setErrors(previous => ({ ...previous, [field]: undefined }));
        setError("");
    }

    async function handleReset(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (disabled) return;

        setError("");
        setMessage("");

        const validationErrors = validateForm();
        setErrors(validationErrors);

        if (Object.keys(validationErrors).length > 0) return;

        try {
            setLoading(true);

            const response = await resetPassword({
                email: email.trim().toLowerCase(),
                otp,
                newPassword: password,
            });

            setMessage(response.message);
            setCompleted(true);
            setPassword("");
            setConfirmPassword("");
            setOtp("");
        } catch (error: unknown) {
            setError(getApiError(error));
        } finally {
            setLoading(false);
        }
    }

    if (completed) {
        return (
            <div className="space-y-5">
                <AuthFeedback
                    type="success"
                    title="Password Reset Successful!"
                    message={message}
                />

                <Link href="/login" className="btn-primary flex w-full justify-center">
                    Continue to Login
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-5">
            {error && (
                <AuthFeedback type="error" title="Password Reset Failed" message={error} />
            )}

            <form method="post" onSubmit={handleReset} noValidate className="space-y-5">
                <FormInput
                    id="email"
                    name="email"
                    label="Email Address"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    error={errors.email}
                    disabled={disabled}
                    maxLength={150}
                    onChange={event => {
                        setEmail(event.target.value);
                        clearFieldError("email");
                    }}
                    required
                />

                <FormInput
                    id="otp"
                    name="otp"
                    label="Verification Code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                    value={otp}
                    error={errors.otp}
                    disabled={disabled}
                    onChange={event => {
                        setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
                        clearFieldError("otp");
                    }}
                    required
                />

                <PasswordInput
                    id="newPassword"
                    name="newPassword"
                    label="New Password"
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    value={password}
                    error={errors.password}
                    disabled={disabled}
                    maxLength={20}
                    onChange={value => {
                        setPassword(value);
                        clearFieldError("password");
                        clearFieldError("confirmPassword");
                    }}
                    required
                />

                <p className="text-xs text-muted">Password must contain 8–20 characters.</p>

                <PasswordInput
                    id="confirmPassword"
                    name="confirmPassword"
                    label="Confirm Password"
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    error={errors.confirmPassword}
                    disabled={disabled}
                    maxLength={20}
                    onChange={value => {
                        setConfirmPassword(value);
                        clearFieldError("confirmPassword");
                    }}
                    required
                />

                <button
                    type="submit"
                    disabled={disabled}
                    className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {!ready ? "Loading form..." : loading ? "Resetting Password..." : "Reset Password"}
                </button>
            </form>

            <Link href="/forgot-password" className="block text-center text-sm font-semibold text-brand">
                Request a new reset code
            </Link>

            <Link href="/login" className="block text-center text-sm font-semibold text-brand">
                Back to Login
            </Link>
        </div>
    );
}