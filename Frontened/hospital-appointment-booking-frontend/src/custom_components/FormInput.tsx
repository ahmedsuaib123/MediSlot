import type { InputHTMLAttributes } from "react";

type FormInputProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
};

export function FormInput({
  id,
  label,
  error,
  className = "",
  ...props
}: FormInputProps) {
  return (
    <div className="w-full">
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-semibold text-heading"
      >
        {label}
      </label>

      <input
        {...props}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`h-12 w-full rounded-lg border bg-surface px-4 text-sm
          text-ink outline-none transition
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

export default FormInput;