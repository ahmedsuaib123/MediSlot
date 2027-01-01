"use client";

import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "medislot-theme";
const THEME_EVENT = "medislot-theme-change";

function normalizeTheme(value: string | null | undefined): Theme {
    return value === "light" || value === "dark"
        ? value
        : "system";
}

function getTheme(): Theme {
    return normalizeTheme(
        document.documentElement.dataset.theme
    );
}

function getServerTheme(): Theme {
    return "system";
}

function applyTheme(theme: Theme) {
    const isDark =
        theme === "dark" ||
        (theme === "system" &&
            window.matchMedia("(prefers-color-scheme: dark)").matches);

    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.dataset.theme = theme;
}

function subscribe(callback: () => void) {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    function handleSystemChange() {
        applyTheme(getTheme());
        callback();
    }

    function handleStorageChange(event: StorageEvent) {
        if (event.key === STORAGE_KEY || event.key === null) {
            applyTheme(normalizeTheme(event.newValue));
            callback();
        }
    }

    applyTheme(getTheme());

    media.addEventListener("change", handleSystemChange);
    window.addEventListener("storage", handleStorageChange);
    window.addEventListener(THEME_EVENT, callback);

    return () => {
        media.removeEventListener("change", handleSystemChange);
        window.removeEventListener("storage", handleStorageChange);
        window.removeEventListener(THEME_EVENT, callback);
    };
}

function setTheme(theme: Theme) {
    try {
        localStorage.setItem(STORAGE_KEY, theme);
    } catch {
        // Theme remains available when browser storage is disabled.
    }

    applyTheme(theme);
    window.dispatchEvent(new Event(THEME_EVENT));
}

export default function useTheme() {
    const theme = useSyncExternalStore(
        subscribe,
        getTheme,
        getServerTheme
    );

    return { theme, setTheme };
}