import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import DoctorSearch from "@/custom_components/DoctorSearch";
import SpecialityCard from "@/custom_components/SpecialityCard";
import DoctorCard from "@/custom_components/DoctorCard";
import { getFeaturedDoctors } from "@/services/doctors";

// Featured Doctors
async function FeaturedDoctors() {
    await connection();

    const doctors = await getFeaturedDoctors().catch(() => null);

    if (doctors === null) {
        return (
            <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-5">
                <p className="text-sm text-red-700">
                    Unable to load featured doctors. Please try again later.
                </p>
            </div>
        );
    }

    if (doctors.length === 0) {
        return (
            <div className="mt-5 rounded-xl border border-line bg-surface p-8">
                <p className="text-center text-sm text-muted">
                    No doctors available at the moment.
                </p>
            </div>
        );
    }

    return (
        <div className="mt-5 grid max-w-[1172px] grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {doctors.map(doctor => (
                <DoctorCard key={doctor.doctorid} doctor={doctor} />
            ))}
        </div>
    );
}

export default function Home() {
    const specialities = [
        "Cardiology",
        "Dermatology",
        "Pediatrics",
        "Neurology",
        "Orthopedics",
    ];

    return (
        <main className="mx-auto max-w-[1440px] px-5 pb-12 sm:px-8 lg:px-[60px]">
            {/* Hero Section */}
            <section className="min-h-[477px] rounded-[20px] bg-hero px-6 py-[50px] sm:px-10 lg:px-[60px]">
                <h1 className="text-[30px] font-bold leading-tight text-heading sm:text-[40px]">
                    Find the right doctor.
                </h1>
                <p className="mt-3 text-base text-muted sm:text-lg">
                    Book trusted healthcare professionals with confidence.
                </p>
                <div className="mt-4">
                    <DoctorSearch />
                </div>
                <article className="mt-[22px] max-w-[340px] rounded-[14px] border border-line bg-surface p-[18px]">
                    <h2 className="text-lg font-bold text-heading">
                        Book an appointment
                    </h2>
                    <p className="mt-2 text-sm text-muted">
                        Choose a specialist and find a time that works for you.
                    </p>
                    <Link href="/doctors" className="btn-primary mt-3 min-w-[180px]">
                        Explore Doctors
                    </Link>
                </article>
            </section>

            {/* Specialities */}
            <section className="mt-5">
                <h2 className="text-[26px] font-bold text-heading">
                    Browse by Speciality
                </h2>
                <p className="mt-1 text-sm text-muted">
                    Popular departments to help you find the right care
                </p>
                <div className="mt-5 grid max-w-[1172px] grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
                    {specialities.map(speciality => (
                        <SpecialityCard key={speciality} name={speciality} />
                    ))}
                </div>
            </section>

            {/* Featured Doctors */}
            <section className="mt-5">
                <h2 className="text-[26px] font-bold text-heading">
                    Featured Doctors
                </h2>
                <p className="mt-1 text-sm text-muted">
                    Browse our healthcare professionals
                </p>
                <Suspense
                    fallback={
                        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {[1, 2, 3].map(id => (
                                <div
                                    key={id}
                                    className="h-48 animate-pulse rounded-xl border border-line bg-surface"
                                />
                            ))}
                        </div>
                    }
                >
                    <FeaturedDoctors />
                </Suspense>
            </section>
        </main>
    );
}