"use client";

import useTheme, { type Theme } from "@/custom_components/useTheme";

const themeLabels: Record<Theme, string> = {
    light: "Light",
    dark: "Dark",
    system: "System"
};

export default function ThemeToggle() {
    const { theme, setTheme } = useTheme();

    const nextTheme: Theme =
        theme === "system"
            ? "light"
            : theme === "light"
                ? "dark"
                : "system";

    return (
        <button
            type="button"
            onClick={() => setTheme(nextTheme)}
            title={`${themeLabels[theme]} mode. Switch to ${themeLabels[nextTheme]} mode`}
            aria-label={`Current theme: ${themeLabels[theme]}. Switch to ${themeLabels[nextTheme]} mode`}
            className="flex size-10 shrink-0 items-center justify-center
                rounded-xl border border-line bg-surface text-xl
                text-heading transition hover:border-brand hover:bg-hero"
        >
            <span aria-hidden="true">
                {theme === "light"
                    ? "☀"
                    : theme === "dark"
                        ? "☾"
                        : "◐"}
            </span>
        </button>
    );
}