"use client";

import { useState } from "react";
import type { InputHTMLAttributes } from "react";

type PasswordInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "onChange"
> & {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

export function PasswordInput({
  id,
  label,
  value,
  onChange,
  error,
  placeholder = "Enter your password",
  className = "",
  ...props
}: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="w-full">
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-semibold text-heading"
      >
        {label}
      </label>

      <div className="relative">
        <input
          {...props}
          id={id}
          type={showPassword ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`h-12 w-full rounded-lg border bg-surface
            pl-4 pr-20 text-sm text-ink outline-none transition
            placeholder:text-muted/70
            focus:ring-2 focus:ring-brand/20
            disabled:cursor-not-allowed disabled:opacity-60
            ${
              error
                ? "border-red-500 focus:border-red-500"
                : "border-line focus:border-brand"
            }
            ${className}`}
        />

        <button
          type="button"
          disabled={props.disabled}
          onClick={() => setShowPassword(!showPassword)}
          aria-label={
            showPassword ? "Hide password" : "Show password"
          }
          aria-pressed={showPassword}
          className="absolute right-4 top-1/2 -translate-y-1/2
            text-sm font-semibold text-brand hover:underline"
        >
          {showPassword ? "Hide" : "Show"}
        </button>
      </div>

      {error && (
        <p
          id={`${id}-error`}
          className="mt-1.5 text-xs text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export default PasswordInput;