"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import FormInput from "@/custom_components/FormInput";
import PasswordInput from "@/custom_components/PasswordInput";
import useFormReady from "@/custom_components/useFormReady";

import type { LoginFormData } from "@/types/auth";

import {
  login,
  getApiError,
  isValidEmail,
} from "@/services/auth";

type LoginErrors = Partial<
  Record<keyof LoginFormData, string>
>;

export default function LoginForm() {
  const router = useRouter();
  const ready = useFormReady();

  const [form, setForm] = useState<LoginFormData>({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState<LoginErrors>({});
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Update fields

  function updateField(
    field: keyof LoginFormData,
    value: string,
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));

    setErrorMessage("");
  }

  // Form validation

  function validateForm(): LoginErrors {
    const newErrors: LoginErrors = {};

    if (!form.email.trim()) {
      newErrors.email = "Email address is required.";
    } else if (!isValidEmail(form.email.trim())) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!form.password) {
      newErrors.password = "Password is required.";
    }

    return newErrors;
  }

  // Login API

  async function handleLogin(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!ready || loading || loggedIn) return;

    setErrorMessage("");
    setSuccessMessage("");

    const validationErrors = validateForm();

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setErrorMessage(
        "Please correct the highlighted fields.",
      );

      return;
    }

    try {
      setLoading(true);

      await login(
        form.email.trim().toLowerCase(),
        form.password,
        rememberMe,
      );

      setLoggedIn(true);

      setSuccessMessage(
        "Login successful! Redirecting to your account...",
      );

      setForm((previous) => ({
        ...previous,
        password: "",
      }));

      router.replace("/account");
      router.refresh();

    } catch (error: unknown) {
      setErrorMessage(getApiError(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      method="post"
      onSubmit={handleLogin}
      className="space-y-6"
      noValidate
    >
      {/* Error message */}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-200
            bg-red-50 p-4 text-sm text-red-700"
        >
          <p className="font-semibold">
            Login Failed
          </p>

          <p className="mt-1">{errorMessage}</p>
        </div>
      )}

      {/* Success message */}

      {successMessage && (
        <div
          role="status"
          className="rounded-lg border border-green-200
            bg-green-50 p-4 text-sm text-green-700"
        >
          <p className="font-semibold">
            Login Successful!
          </p>

          <p className="mt-1">{successMessage}</p>
        </div>
      )}

      <fieldset
        disabled={!ready || loading || loggedIn}
        className="space-y-6"
      >
        {/* Email */}

        <FormInput
          id="email"
          name="email"
          label="Email Address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={form.email}
          onChange={(event) =>
            updateField("email", event.target.value)
          }
          error={errors.email}
          required
        />

        {/* Password */}

        <PasswordInput
          id="password"
          name="password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={form.password}
          onChange={(value) =>
            updateField("password", value)
          }
          error={errors.password}
          required
        />

        {/* Remember Me and Forgot Password */}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) =>
                setRememberMe(event.target.checked)
              }
              className="h-4 w-4 cursor-pointer accent-brand"
            />

            Remember me
          </label>

          <Link
            href="/forgot-password"
            className="text-sm font-semibold text-brand hover:underline"
          >
            Forgot Password?
          </Link>
        </div>
      </fieldset>

      {/* Login Button */}

      <button
        type="submit"
        disabled={!ready || loading || loggedIn}
        className="btn-primary w-full
          disabled:cursor-not-allowed disabled:opacity-60"
      >
        {!ready
          ? "Loading form..."
          : loggedIn
            ? "Redirecting..."
            : loading
              ? "Logging in..."
              : "Login"}
      </button>

      {/* Registration Link */}

      <p className="text-sm text-muted">
        New to MediSlot?{" "}
        <Link
          href="/register"
          className="font-semibold text-brand hover:underline"
        >
          Register Now
        </Link>
      </p>

      {/* Verify Email Link */}

      <p className="text-sm text-muted">
        Haven&apos;t verified your email?{" "}
        <Link
          href="/verify-email"
          className="font-semibold text-brand hover:underline"
        >
          Verify Email
        </Link>
      </p>

      {/* Privacy Message */}

      <div
        className="flex items-center gap-2 rounded-lg
          border border-line bg-hero p-3 text-xs text-muted"
      >
        <span aria-hidden="true">🔒</span>
        Your information is private and secure.
      </div>
    </form>
  );
}