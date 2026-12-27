"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

import FormInput from "@/custom_components/FormInput";
import AuthFeedback from "@/custom_components/AuthFeedback";
import useFormReady from "@/custom_components/useFormReady";

import {
  verifyEmail,
  resendOtp,
  getApiError,
  isValidEmail,
} from "@/services/auth";

export default function VerifyEmailForm() {
  const ready = useFormReady();

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);

  const [emailError, setEmailError] = useState("");
  const [otpError, setOtpError] = useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const disabled = !ready || loading || resending || verified;

  // Email Verification

  async function handleVerify(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (disabled) return;

    setError("");
    setMessage("");
    setEmailError("");
    setOtpError("");

    let valid = true;

    // Email validation

    if (!email.trim()) {
      setEmailError("Email address is required.");
      valid = false;
    } else if (!isValidEmail(email)) {
      setEmailError("Enter a valid email address.");
      valid = false;
    }

    // OTP validation

    if (!/^\d{6}$/.test(otp)) {
      setOtpError("OTP must be exactly 6 digits.");
      valid = false;
    }

    if (!valid) return;

    try {
      setLoading(true);

      const response = await verifyEmail({
        email: email.trim().toLowerCase(),
        otp,
      });

      setMessage(response.message);
      setVerified(true);
      setOtp("");
    } catch (error: unknown) {
      setError(getApiError(error));
    } finally {
      setLoading(false);
    }
  }

  // Resend verification OTP

  async function handleResend() {
    if (disabled) return;

    setError("");
    setMessage("");
    setEmailError("");
    setOtpError("");

    if (!isValidEmail(email)) {
      setEmailError("Enter your registered email address.");
      return;
    }

    try {
      setResending(true);

      const response = await resendOtp(
        email.trim().toLowerCase(),
      );

      setMessage(response.message);
      setOtp("");
    } catch (error: unknown) {
      setError(getApiError(error));
    } finally {
      setResending(false);
    }
  }

  // Successfully verified

  if (verified) {
    return (
      <div className="space-y-5">
        <AuthFeedback
          type="success"
          title="Email Verified Successfully!"
          message={message}
        />

        <Link
          href="/login"
          className="btn-primary flex w-full justify-center"
        >
          Continue to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Server feedback */}

      {error && (
        <AuthFeedback
          type="error"
          title="Request Failed"
          message={error}
        />
      )}

      {message && (
        <AuthFeedback
          type="success"
          title="Verification OTP Sent"
          message={message}
        />
      )}

      {/* Verification Form */}

      <form
        method="post"
        onSubmit={handleVerify}
        noValidate
        className="space-y-5"
      >
        <FormInput
          id="email"
          name="email"
          label="Email Address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          error={emailError}
          disabled={disabled}
          maxLength={150}
          onChange={(event) => {
            setEmail(event.target.value);
            setEmailError("");
            setOtp("");
            setOtpError("");
            setError("");
            setMessage("");
          }}
          required
        />

        {/* OTP Input */}

        <div>
          <label
            htmlFor="otp"
            className="mb-2 block text-sm font-semibold text-heading"
          >
            Verification Code
          </label>

          <input
            id="otp"
            name="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="000000"
            value={otp}
            disabled={disabled}
            onChange={(event) => {
              setOtp(
                event.target.value
                  .replace(/\D/g, "")
                  .slice(0, 6),
              );

              setOtpError("");
              setError("");
            }}
            aria-invalid={Boolean(otpError)}
            aria-describedby={
              otpError ? "otp-error" : undefined
            }
            className={`h-14 w-full rounded-xl border
              bg-surface text-center text-xl text-ink
              tracking-[0.5em] outline-none
              focus:ring-2 focus:ring-brand/20
              disabled:opacity-60
              ${
                otpError
                  ? "border-red-500"
                  : "border-line focus:border-brand"
              }`}
            required
          />

          {otpError && (
            <p
              id="otp-error"
              className="mt-2 text-xs text-red-600"
            >
              {otpError}
            </p>
          )}
        </div>

        {/* Verify Button */}

        <button
          type="submit"
          disabled={disabled}
          className="btn-primary w-full
            disabled:cursor-not-allowed disabled:opacity-60"
        >
          {!ready
            ? "Loading form..."
            : loading
              ? "Verifying..."
              : "Verify Email"}
        </button>
      </form>

      {/* Resend OTP */}

      <div className="text-center text-sm text-muted">
        Didn&apos;t receive the code?{" "}

        <button
          type="button"
          disabled={disabled}
          onClick={handleResend}
          className="font-semibold text-brand hover:underline
            disabled:cursor-not-allowed disabled:opacity-50"
        >
          {resending ? "Sending..." : "Resend OTP"}
        </button>
      </div>

      <Link
        href="/login"
        className="block text-center text-sm font-semibold text-brand"
      >
        Back to Login
      </Link>
    </div>
  );
}