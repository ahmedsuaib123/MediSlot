"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "next/navigation";

import DoctorListCard from "@/custom_components/DoctorListCard";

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

function DoctorsListingContent({
  doctors,
  today,
  tomorrow,
  initialSearch,
  initialSpeciality,
}: ContentProps) {
  // Search states

  const [search, setSearch] = useState(initialSearch);

  const [availability, setAvailability] =
    useState("all");

  const [appliedSearch, setAppliedSearch] =
    useState(initialSearch);

  const [
    appliedAvailability,
    setAppliedAvailability,
  ] = useState("all");

  // Filter states

  const [speciality, setSpeciality] =
    useState(initialSpeciality);

  const [maxFee, setMaxFee] =
    useState<number | null>(null);

  // Available specialties

  const specialities = Array.from(
    new Set([
      "Cardiology",
      "Dermatology",
      "Pediatrics",
      "Neurology",
      "Orthopedics",
      ...doctors.map((doctor) => doctor.specialization),
      ...(initialSpeciality !== "all"
        ? [initialSpeciality]
        : []),
    ]),
  );

  // Dynamic consultation fee limit

  const feeLimit = Math.max(
    2000,
    ...doctors.map(
      (doctor) =>
        Math.ceil(doctor.consultationFee / 100) * 100,
    ),
  );

  // Selected appointment date

  const selectedDate =
    appliedAvailability === "today"
      ? today
      : appliedAvailability === "tomorrow"
        ? tomorrow
        : "";

  // Search Handler

  function handleSearch(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setAppliedSearch(search.trim());
    setAppliedAvailability(availability);
  }

  // Reset All Filters

  function resetFilters() {
    setSearch("");
    setAppliedSearch("");

    setAvailability("all");
    setAppliedAvailability("all");

    setSpeciality("all");
    setMaxFee(null);
  }

  // Filter Real Doctors

  const filteredDoctors = doctors.filter((doctor) => {
    const keyword = appliedSearch.toLowerCase();

    // Search by name and specialization

    const matchesSearch =
      doctor.fullname.toLowerCase().includes(keyword) ||
      doctor.specialization.toLowerCase().includes(keyword);

    // Specialization filter

    const matchesSpeciality =
      speciality === "all" ||
      doctor.specialization.toLowerCase() ===
        speciality.toLowerCase();

    // Consultation fee filter

    const matchesFee =
      maxFee === null ||
      doctor.consultationFee <= maxFee;

    // Appointment availability filter

    const matchesAvailability =
      !selectedDate ||
      doctor.availableSlots.some(
        (slot) => slot.slotDate === selectedDate,
      );

    return (
      matchesSearch &&
      matchesSpeciality &&
      matchesFee &&
      matchesAvailability
    );
  });

  const filterOptions = ["all", ...specialities];

  return (
    <main
      className="mx-auto max-w-[1440px] px-5
        pb-12 sm:px-8 lg:px-[60px]"
    >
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
        className="mt-7 grid items-end gap-5
          rounded-2xl border border-line bg-surface p-5
          md:grid-cols-2
          lg:grid-cols-[1.5fr_1fr_auto]"
      >
        {/* Search by Name or Speciality */}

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
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="e.g. Cardiology"
            className="mt-2 block w-full rounded-lg
              border border-line bg-transparent
              px-3 py-2 text-sm text-ink"
          />
        </div>

        {/* Availability */}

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
            onChange={(event) =>
              setAvailability(event.target.value)
            }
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

      <div
        className="mt-9 grid items-start gap-8
          lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]
          lg:gap-12"
      >
        {/* Left Side */}

        <section className="order-2 lg:order-1">
          <h2 className="text-xl font-bold text-heading">
            Doctors you can book
          </h2>

          <p className="mt-2 text-xs text-muted">
            Showing {filteredDoctors.length} of {doctors.length} doctors
          </p>

          {/* Speciality Tabs */}

          <div className="mt-5 flex flex-wrap gap-3">
            {filterOptions.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setSpeciality(name)}
                aria-pressed={speciality === name}
                className={`rounded-full px-4 py-2
                  text-xs font-semibold
                  ${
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

          <div className="mt-6 flex flex-col gap-4">
            {filteredDoctors.length > 0 ? (
              filteredDoctors.map((doctor) => (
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
        </section>

        {/* Right Side - Filter Panel */}

        <aside
          className="order-1 rounded-2xl border
            border-line bg-surface p-6 lg:order-2"
        >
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
              {filterOptions.map((name) => (
                <label
                  key={name}
                  className="flex items-center gap-2 text-sm"
                >
                  <input
                    type="radio"
                    name="speciality"
                    value={name}
                    checked={speciality === name}
                    onChange={() => setSpeciality(name)}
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
              onChange={(event) => {
                const fee = Number(event.target.value);

                setMaxFee(
                  fee === feeLimit ? null : fee,
                );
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
  props: DoctorsListingProps,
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