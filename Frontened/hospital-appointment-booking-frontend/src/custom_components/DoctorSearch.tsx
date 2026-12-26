"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function DoctorSearch() {

    const [search, setSearch] = useState<string>("");

    const router = useRouter();

    function handleSearch(event: FormEvent<HTMLFormElement>) {

        event.preventDefault();

        const keyword = search.trim();

        if (keyword) {
            router.push(
                `/doctors?search=${encodeURIComponent(keyword)}`
            );
        } else {
            router.push("/doctors");
        }
    }

    return (
        <form
            onSubmit={handleSearch}
            className="flex flex-col items-start gap-4 max-w-[440px]"
        >

            <label
                htmlFor="doctor-search"
                className="sr-only"
            >
                Doctor name or specialty
            </label>

            <input
                id="doctor-search"
                type="search"
                placeholder="Doctor name or specialty"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full h-[52px] rounded-[10px]
                           border border-line bg-surface
                           px-4 text-sm outline-none
                           placeholder:text-muted
                           focus:border-brand"
            />

            <button
                type="submit"
                className="btn-primary min-w-[160px]"
            >
                Search Doctors
            </button>

        </form>
    );
}