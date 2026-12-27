"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

import FormInput from "@/custom_components/FormInput";
import AuthFeedback from "@/custom_components/AuthFeedback";
import useFormReady from "@/custom_components/useFormReady";

import {
  forgotPassword,
  getApiError,
  isValidEmail,
} from "@/services/auth";

export default function ForgotPasswordForm() {
  const ready = useFormReady();

  const [email, setEmail] = useState("");

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [emailError, setEmailError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const disabled = !ready || loading;

  // Forgot Password API

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (disabled) return;

    setEmailError("");
    setError("");
    setMessage("");
    setSubmitted(false);

    // Email validation

    if (!email.trim()) {
      setEmailError("Email address is required.");
      return;
    }

    if (!isValidEmail(email)) {
      setEmailError("Enter a valid email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await forgotPassword(
        email.trim().toLowerCase(),
      );

      setMessage(response.message);
      setSubmitted(true);
    } catch (error: unknown) {
      setError(getApiError(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Error Feedback */}

      {error && (
        <AuthFeedback
          type="error"
          title="Request Failed"
          message={error}
        />
      )}

      {/* Success Feedback */}

      {message && (
        <AuthFeedback
          type="success"
          title="Request Processed"
          message={message}
        />
      )}

      {/* Forgot Password Form */}

      <form
        method="post"
        onSubmit={handleSubmit}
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
            setError("");
            setMessage("");
            setSubmitted(false);
          }}
          required
        />

        {/* Submit Button */}

        <button
          type="submit"
          disabled={disabled}
          className="btn-primary w-full
            disabled:cursor-not-allowed disabled:opacity-60"
        >
          {!ready
            ? "Loading form..."
            : loading
              ? "Sending OTP..."
              : submitted
                ? "Send OTP Again"
                : "Send OTP"}
        </button>
      </form>

      {/* Continue to Reset Password */}

      {submitted && (
        <Link
          href="/reset-password"
          className="btn-secondary flex w-full justify-center"
        >
          Continue to Reset Password
        </Link>
      )}

      {/* Back to Login */}

      <Link
        href="/login"
        className="block text-center text-sm font-semibold text-brand"
      >
        Back to Login
      </Link>
    </div>
  );
}