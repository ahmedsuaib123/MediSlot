"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export default function useDebounce<T>(
    value: T,
    delay: number = 400
) {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);

    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const timeout = setTimeout(() => {
            timer.current = null;
            setDebouncedValue(value);
        }, delay);

        timer.current = timeout;

        return () => {
            clearTimeout(timeout);

            if (timer.current === timeout) {
                timer.current = null;
            }
        };
    }, [value, delay]);

    const flush = useCallback((nextValue: T) => {
        if (timer.current !== null) {
            clearTimeout(timer.current);
            timer.current = null;
        }

        setDebouncedValue(nextValue);
    }, []);

    return { debouncedValue, flush };
}