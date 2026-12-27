"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

import FormInput from "@/custom_components/FormInput";
import PasswordInput from "@/custom_components/PasswordInput";
import useFormReady from "@/custom_components/useFormReady";

import type { RegisterFormData } from "@/types/auth";

import {
  register,
  getApiError,
  isValidEmail,
} from "@/services/auth";

type RegisterErrors = Partial<
  Record<keyof RegisterFormData, string>
>;

const phonePattern = /^(?:\+8801|8801|01)[3-9]\d{8}$/;

const bloodGroups = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];

const genders = ["male", "female", "others"];

export default function RegisterForm() {
  const ready = useFormReady();

  const [form, setForm] = useState<RegisterFormData>({
    fullName: "",
    email: "",
    contact: "",
    password: "",
    age: "",
    gender: "",
    bloodGroup: "",
    address: "",
    emergencyContact: "",
  });

  const [errors, setErrors] = useState<RegisterErrors>({});
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [registered, setRegistered] = useState(false);

  // Update form fields

  function updateField(
    field: keyof RegisterFormData,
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

  function validateForm(): RegisterErrors {
    const newErrors: RegisterErrors = {};

    // Full name

    if (!form.fullName.trim()) {
      newErrors.fullName = "Full name is required.";
    } else if (form.fullName.trim().length < 3) {
      newErrors.fullName =
        "Full name must contain at least 3 characters.";
    } else if (form.fullName.trim().length > 100) {
      newErrors.fullName =
        "Full name cannot exceed 100 characters.";
    }

    // Email

    if (!form.email.trim()) {
      newErrors.email = "Email address is required.";
    } else if (!isValidEmail(form.email.trim())) {
      newErrors.email = "Enter a valid email address.";
    }

    // Contact number

    if (!form.contact.trim()) {
      newErrors.contact = "Contact number is required.";
    } else if (!phonePattern.test(form.contact.trim())) {
      newErrors.contact =
        "Enter a valid Bangladesh mobile number.";
    }

    // Password

    if (!form.password) {
      newErrors.password = "Password is required.";
    } else if (form.password.length < 8) {
      newErrors.password =
        "Password must contain at least 8 characters.";
    } else if (form.password.length > 20) {
      newErrors.password =
        "Password cannot exceed 20 characters.";
    }

    // Age

    const age = Number(form.age);

    if (!form.age.trim()) {
      newErrors.age = "Age is required.";
    } else if (
      !/^\d+$/.test(form.age) ||
      !Number.isInteger(age) ||
      age < 0 ||
      age > 120
    ) {
      newErrors.age =
        "Age must be a whole number between 0 and 120.";
    }

    // Gender

    if (!genders.includes(form.gender)) {
      newErrors.gender = "Please select your gender.";
    }

    // Blood group

    if (!bloodGroups.includes(form.bloodGroup)) {
      newErrors.bloodGroup =
        "Please select your blood group.";
    }

    // Address

    if (!form.address.trim()) {
      newErrors.address = "Address is required.";
    } else if (form.address.trim().length > 1000) {
      newErrors.address =
        "Address cannot exceed 1000 characters.";
    }

    // Emergency contact

    if (!form.emergencyContact.trim()) {
      newErrors.emergencyContact =
        "Emergency contact is required.";
    } else if (
      !phonePattern.test(form.emergencyContact.trim())
    ) {
      newErrors.emergencyContact =
        "Enter a valid Bangladesh mobile number.";
    }

    return newErrors;
  }

  // Registration API

  async function handleRegister(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!ready || loading || registered) return;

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

      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        contact: form.contact.trim(),
        password: form.password,
        age: Number(form.age),
        gender: form.gender,
        bloodGroup: form.bloodGroup,
        address: form.address.trim(),
        emergencyContact:
          form.emergencyContact.trim(),
      });

      setRegistered(true);

      setSuccessMessage(
        "Your account has been created successfully. Check your email for the verification OTP.",
      );

      // Clear password after registration

      setForm((previous) => ({
        ...previous,
        password: "",
      }));

    } catch (error: unknown) {
      setErrorMessage(getApiError(error));
    } finally {
      setLoading(false);
    }
  }

  // Select input styling

  function selectClass(error?: string) {
    return `h-12 w-full rounded-lg border bg-surface
      px-4 text-sm text-ink outline-none transition
      focus:ring-2 focus:ring-brand/20
      disabled:cursor-not-allowed disabled:opacity-60
      ${
        error
          ? "border-red-500"
          : "border-line focus:border-brand"
      }`;
  }

  // Successful registration screen

  if (registered) {
    return (
      <div className="space-y-6">
        <div
          role="status"
          className="rounded-xl border border-green-200
            bg-green-50 p-6"
        >
          <div
            className="mx-auto mb-4 flex h-14 w-14
              items-center justify-center rounded-full
              bg-green-100 text-3xl text-green-600"
          >
            ✓
          </div>

          <h2 className="text-center text-xl font-bold text-green-800">
            Registration Successful!
          </h2>

          <p className="mt-3 text-center text-sm text-green-700">
            {successMessage}
          </p>

          <p className="mt-3 break-all text-center text-sm font-semibold text-green-800">
            {form.email}
          </p>
        </div>

        <Link
          href="/verify-email"
          className="btn-primary flex w-full items-center justify-center"
        >
          Continue to Email Verification
        </Link>

        <p className="text-center text-sm text-muted">
          Already verified your email?{" "}
          <Link
            href="/login"
            className="font-semibold text-brand hover:underline"
          >
            Login
          </Link>
        </p>
      </div>
    );
  }

  // Registration form

  return (
    <form
      method="post"
      onSubmit={handleRegister}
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
            Registration Failed
          </p>

          <p className="mt-1">{errorMessage}</p>
        </div>
      )}

      {/* Register as */}

      <div>
        <p className="mb-3 text-sm font-semibold text-heading">
          Register as
        </p>

        <div className="grid grid-cols-2 gap-4">
          <button
            type="button"
            aria-pressed="true"
            className="rounded-lg border-2 border-brand
              bg-page px-4 py-3 text-sm font-semibold text-brand"
          >
            Patient
          </button>

          <button
            type="button"
            disabled
            className="cursor-not-allowed rounded-lg
              border border-line bg-surface px-4 py-3
              text-sm font-semibold text-muted opacity-60"
          >
            Doctor
          </button>
        </div>

        <p className="mt-2 text-xs text-muted">
          Doctor accounts are created by the hospital
          administrator.
        </p>
      </div>

      {/* Registration fields */}

      <fieldset disabled={!ready || loading}>
        <div className="grid gap-5 sm:grid-cols-2">

          {/* Full Name */}

          <FormInput
            id="fullName"
            name="fullName"
            label="Full Name"
            placeholder="Enter your full name"
            autoComplete="name"
            value={form.fullName}
            onChange={(event) =>
              updateField("fullName", event.target.value)
            }
            error={errors.fullName}
            maxLength={100}
            required
          />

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
            maxLength={150}
            required
          />

          {/* Contact */}

          <FormInput
            id="contact"
            name="contact"
            label="Contact Number"
            type="tel"
            placeholder="01XXXXXXXXX"
            autoComplete="tel"
            value={form.contact}
            onChange={(event) =>
              updateField("contact", event.target.value)
            }
            error={errors.contact}
            required
          />

          {/* Password */}

          <PasswordInput
            id="password"
            name="password"
            label="Password"
            placeholder="Create a password"
            autoComplete="new-password"
            value={form.password}
            onChange={(value) =>
              updateField("password", value)
            }
            error={errors.password}
            maxLength={20}
            required
          />

          {/* Age */}

          <FormInput
            id="age"
            name="age"
            label="Age"
            type="number"
            placeholder="Enter your age"
            min={0}
            max={120}
            step={1}
            value={form.age}
            onChange={(event) =>
              updateField("age", event.target.value)
            }
            error={errors.age}
            required
          />

          {/* Gender */}

          <div>
            <label
              htmlFor="gender"
              className="mb-2 block text-sm font-semibold text-heading"
            >
              Gender
            </label>

            <select
              id="gender"
              name="gender"
              value={form.gender}
              onChange={(event) =>
                updateField("gender", event.target.value)
              }
              aria-invalid={Boolean(errors.gender)}
              aria-describedby={
                errors.gender ? "gender-error" : undefined
              }
              className={selectClass(errors.gender)}
              required
            >
              <option value="">Select gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="others">Others</option>
            </select>

            {errors.gender && (
              <p
                id="gender-error"
                className="mt-1.5 text-xs text-red-600"
              >
                {errors.gender}
              </p>
            )}
          </div>

          {/* Blood Group */}

          <div>
            <label
              htmlFor="bloodGroup"
              className="mb-2 block text-sm font-semibold text-heading"
            >
              Blood Group
            </label>

            <select
              id="bloodGroup"
              name="bloodGroup"
              value={form.bloodGroup}
              onChange={(event) =>
                updateField("bloodGroup", event.target.value)
              }
              aria-invalid={Boolean(errors.bloodGroup)}
              aria-describedby={
                errors.bloodGroup
                  ? "bloodGroup-error"
                  : undefined
              }
              className={selectClass(errors.bloodGroup)}
              required
            >
              <option value="">
                Select blood group
              </option>

              {bloodGroups.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>

            {errors.bloodGroup && (
              <p
                id="bloodGroup-error"
                className="mt-1.5 text-xs text-red-600"
              >
                {errors.bloodGroup}
              </p>
            )}
          </div>

          {/* Emergency Contact */}

          <FormInput
            id="emergencyContact"
            name="emergencyContact"
            label="Emergency Contact"
            type="tel"
            placeholder="01XXXXXXXXX"
            value={form.emergencyContact}
            onChange={(event) =>
              updateField(
                "emergencyContact",
                event.target.value,
              )
            }
            error={errors.emergencyContact}
            required
          />

          {/* Address */}

          <div className="sm:col-span-2">
            <label
              htmlFor="address"
              className="mb-2 block text-sm font-semibold text-heading"
            >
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
              onChange={(event) =>
                updateField("address", event.target.value)
              }
              aria-invalid={Boolean(errors.address)}
              aria-describedby={
                errors.address ? "address-error" : undefined
              }
              className={`w-full resize-y rounded-lg border
                bg-surface px-4 py-3 text-sm text-ink
                outline-none transition
                placeholder:text-muted/70
                focus:ring-2 focus:ring-brand/20
                ${
                  errors.address
                    ? "border-red-500"
                    : "border-line focus:border-brand"
                }`}
              required
            />

            {errors.address && (
              <p
                id="address-error"
                className="mt-1.5 text-xs text-red-600"
              >
                {errors.address}
              </p>
            )}
          </div>
        </div>
      </fieldset>

      {/* Submit Button */}

      <button
        type="submit"
        disabled={!ready || loading || registered}
        className="btn-primary w-full
          disabled:cursor-not-allowed disabled:opacity-60"
      >
        {!ready
          ? "Loading form..."
          : loading
            ? "Creating Account..."
            : "Create Account"}
      </button>

      {/* Login Link */}

      <p className="text-sm text-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-brand hover:underline"
        >
          Login
        </Link>
      </p>
    </form>
  );
}