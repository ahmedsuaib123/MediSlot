"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import DoctorListCard from "@/custom_components/DoctorListCard";
import useDebounce from "@/custom_components/useDebounce";
import type { PublicDoctor } from "@/types/doctor";

type DoctorsListingProps = {
    doctors: PublicDoctor[];
    today: string;
    tomorrow: string;
};

type ContentProps = DoctorsListingProps & {
    initialSearch: string;
    initialSpeciality: string;
};

const PAGE_SIZE = 6;

function DoctorsListingContent({
    doctors,
    today,
    tomorrow,
    initialSearch,
    initialSpeciality
}: ContentProps) {
    // Search States
    const [search, setSearch] = useState(initialSearch);
    const [availability, setAvailability] = useState("all");
    const [appliedAvailability, setAppliedAvailability] = useState("all");

    // Filter States
    const [speciality, setSpeciality] = useState(initialSpeciality);
    const [maxFee, setMaxFee] = useState<number | null>(null);

    // Pagination
    const [page, setPage] = useState(1);

    // Debounced Search
    const {
        debouncedValue: appliedSearch,
        flush
    } = useDebounce(search.trim(), 400);

    const searching = search.trim() !== appliedSearch;

    // Available Specialties
    const specialities = useMemo(() =>
        Array.from(
            new Set([
                "Cardiology",
                "Dermatology",
                "Pediatrics",
                "Neurology",
                "Orthopedics",
                ...doctors.map(doctor => doctor.specialization),
                ...(initialSpeciality !== "all"
                    ? [initialSpeciality]
                    : [])
            ])
        ),
        [doctors, initialSpeciality]
    );

    // Consultation Fee Limit
    const feeLimit = useMemo(() =>
        Math.max(
            2000,
            ...doctors.map(
                doctor => Math.ceil(doctor.consultationFee / 100) * 100
            )
        ),
        [doctors]
    );

    // Selected Appointment Date
    const selectedDate =
        appliedAvailability === "today"
            ? today
            : appliedAvailability === "tomorrow"
                ? tomorrow
                : "";

    // Search Handler
    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        flush(search.trim());
        setAppliedAvailability(availability);
        setPage(1);
    }

    // Reset All Filters
    function resetFilters() {
        setSearch("");
        flush("");
        setAvailability("all");
        setAppliedAvailability("all");
        setSpeciality("all");
        setMaxFee(null);
        setPage(1);
    }

    // Speciality Handler
    function handleSpeciality(value: string) {
        setSpeciality(value);
        setPage(1);
    }

    // Filter Doctors
    const filteredDoctors = useMemo(() => {
        const keyword = appliedSearch.toLowerCase();

        return doctors.filter(doctor => {
            // Name and Specialization Search
            const matchesSearch =
                doctor.fullname.toLowerCase().includes(keyword) ||
                doctor.specialization.toLowerCase().includes(keyword);

            // Specialization Filter
            const matchesSpeciality =
                speciality === "all" ||
                doctor.specialization.toLowerCase() ===
                    speciality.toLowerCase();

            // Consultation Fee Filter
            const matchesFee =
                maxFee === null ||
                doctor.consultationFee <= maxFee;

            // Availability Filter
            const matchesAvailability =
                !selectedDate ||
                doctor.availableSlots.some(
                    slot => slot.slotDate === selectedDate
                );

            return (
                matchesSearch &&
                matchesSpeciality &&
                matchesFee &&
                matchesAvailability
            );
        });
    }, [doctors, appliedSearch, speciality, maxFee, selectedDate]);

    // Pagination Calculations
    const totalPages = Math.max(
        1,
        Math.ceil(filteredDoctors.length / PAGE_SIZE)
    );

    const currentPage = Math.min(page, totalPages);
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const endIndex = startIndex + PAGE_SIZE;

    const visibleDoctors = useMemo(
        () => filteredDoctors.slice(startIndex, endIndex),
        [filteredDoctors, startIndex, endIndex]
    );

    const filterOptions = ["all", ...specialities];

    return (
        <main className="mx-auto max-w-[1440px]
            px-5 pb-12 sm:px-8 lg:px-[60px]">

            {/* Page Heading */}
            <h1 className="text-2xl font-bold text-heading sm:text-[30px]">
                Find the right doctor for your care
            </h1>

            <p className="mt-2 text-sm text-muted">
                Browse specialists and book a time that works for you.
            </p>

            {/* Search Section */}
            <form
                onSubmit={handleSearch}
                className="mt-7 grid items-end gap-5 rounded-2xl
                    border border-line bg-surface p-5
                    md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_auto]"
            >
                {/* Name or Speciality */}
                <div>
                    <label
                        htmlFor="search"
                        className="text-xs font-semibold text-muted"
                    >
                        Search by name or specialty
                    </label>

                    <input
                        id="search"
                        type="search"
                        value={search}
                        onChange={event => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                        placeholder="e.g. Cardiology"
                        className="mt-2 block w-full rounded-lg
                            border border-line bg-transparent
                            px-3 py-2 text-sm text-ink"
                    />
                </div>

                {/* Availability Filter */}
                <div>
                    <label
                        htmlFor="availability"
                        className="text-xs font-semibold text-muted"
                    >
                        Availability
                    </label>

                    <select
                        id="availability"
                        value={availability}
                        onChange={event => setAvailability(event.target.value)}
                        className="mt-2 block w-full rounded-lg
                            border border-line bg-surface
                            px-3 py-2 text-sm text-ink"
                    >
                        <option value="all">Any day</option>
                        <option value="today">Today</option>
                        <option value="tomorrow">Tomorrow</option>
                    </select>
                </div>

                <button
                    type="submit"
                    className="btn-primary"
                >
                    Search doctors
                </button>
            </form>

            {/* Doctors and Filter Section */}
            <div className="mt-9 grid items-start gap-8
                lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]
                lg:gap-12">

                {/* Doctors List */}
                <section className="order-2 lg:order-1">
                    <h2 className="text-xl font-bold text-heading">
                        Doctors you can book
                    </h2>

                    <p
                        role="status"
                        className="mt-2 text-xs text-muted"
                    >
                        {searching
                            ? "Updating search results..."
                            : `${filteredDoctors.length} of ${doctors.length} doctors found`}
                    </p>

                    {/* Speciality Tabs */}
                    <div className="mt-5 flex flex-wrap gap-3">
                        {filterOptions.map(name => (
                            <button
                                key={name}
                                type="button"
                                onClick={() => handleSpeciality(name)}
                                aria-pressed={speciality === name}
                                className={`rounded-full px-4 py-2
                                    text-xs font-semibold ${
                                        speciality === name
                                            ? "bg-hero text-brand"
                                            : "bg-surface text-muted"
                                    }`}
                            >
                                {name === "all"
                                    ? `All ${doctors.length}`
                                    : name}
                            </button>
                        ))}
                    </div>

                    {/* Doctor Cards */}
                    <div
                        className="mt-6 flex flex-col gap-4"
                        aria-busy={searching}
                    >
                        {visibleDoctors.length > 0 ? (
                            visibleDoctors.map(doctor => (
                                <DoctorListCard
                                    key={doctor.doctorid}
                                    doctor={doctor}
                                    today={today}
                                    tomorrow={tomorrow}
                                    selectedDate={selectedDate}
                                />
                            ))
                        ) : (
                            <div className="rounded-xl bg-surface p-10 text-center">
                                <h3 className="font-bold text-heading">
                                    No doctors found
                                </h3>

                                <p className="mt-2 text-sm text-muted">
                                    {doctors.length === 0
                                        ? "There are no active and verified doctors yet."
                                        : "Try changing your search or filters."}
                                </p>

                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="btn-primary mt-5"
                                >
                                    Reset Filters
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <nav
                            aria-label="Doctor list pagination"
                            className="mt-6 flex flex-wrap items-center
                                justify-between gap-3 rounded-xl
                                border border-line bg-surface p-4"
                        >
                            <p className="text-xs text-muted">
                                Showing {startIndex + 1}–
                                {Math.min(endIndex, filteredDoctors.length)}
                                {" of "}
                                {filteredDoctors.length}
                            </p>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={currentPage === 1}
                                    onClick={() => setPage(currentPage - 1)}
                                    className="btn-secondary"
                                >
                                    Previous
                                </button>

                                <span className="px-2 text-sm font-semibold text-heading">
                                    {currentPage} / {totalPages}
                                </span>

                                <button
                                    type="button"
                                    disabled={currentPage === totalPages}
                                    onClick={() => setPage(currentPage + 1)}
                                    className="btn-secondary"
                                >
                                    Next
                                </button>
                            </div>
                        </nav>
                    )}
                </section>

                {/* Filter Panel */}
                <aside className="order-1 rounded-2xl
                    border border-line bg-surface p-6 lg:order-2">

                    <div className="flex items-center justify-between gap-3">
                        <h2 className="text-lg font-bold text-heading">
                            Filter doctors
                        </h2>

                        <button
                            type="button"
                            onClick={resetFilters}
                            className="text-xs text-brand hover:underline"
                        >
                            Reset
                        </button>
                    </div>

                    {/* Speciality Filter */}
                    <fieldset className="mt-7">
                        <legend className="text-xs font-bold text-muted">
                            SPECIALTY
                        </legend>

                        <div className="mt-5 flex flex-col gap-4">
                            {filterOptions.map(name => (
                                <label
                                    key={name}
                                    className="flex items-center gap-2 text-sm"
                                >
                                    <input
                                        type="radio"
                                        name="speciality"
                                        value={name}
                                        checked={speciality === name}
                                        onChange={() => handleSpeciality(name)}
                                        className="accent-brand"
                                    />

                                    {name === "all"
                                        ? "All specialties"
                                        : name}
                                </label>
                            ))}
                        </div>
                    </fieldset>

                    {/* Consultation Fee Filter */}
                    <div className="mt-6 border-t border-line pt-6">
                        <label
                            htmlFor="max-fee"
                            className="text-xs font-bold text-muted"
                        >
                            CONSULTATION FEE
                        </label>

                        <p className="mt-5 text-sm">
                            {maxFee === null
                                ? "Any fee"
                                : `Up to ৳${maxFee.toLocaleString("en-US")}`}
                        </p>

                        <input
                            id="max-fee"
                            type="range"
                            min={0}
                            max={feeLimit}
                            step={100}
                            value={maxFee ?? feeLimit}
                            onChange={event => {
                                const fee = Number(event.target.value);

                                setMaxFee(
                                    fee === feeLimit ? null : fee
                                );

                                setPage(1);
                            }}
                            className="mt-4 w-full accent-brand"
                        />

                        <div className="mt-2 flex justify-between text-xs text-muted">
                            <span>৳0</span>
                            <span>
                                ৳{feeLimit.toLocaleString("en-US")}
                            </span>
                        </div>
                    </div>
                </aside>
            </div>
        </main>
    );
}

// Main Component
export default function DoctorsListing(
    props: DoctorsListingProps
) {
    const searchParams = useSearchParams();

    return (
        <DoctorsListingContent
            key={searchParams.toString()}
            {...props}
            initialSearch={searchParams.get("search") || ""}
            initialSpeciality={
                searchParams.get("specialization") || "all"
            }
        />
    );
}