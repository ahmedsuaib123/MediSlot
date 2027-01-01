import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import DoctorAvatar from "@/custom_components/DoctorAvatar";

import {
    getPublicDoctorById,
    getDoctorAvailableSlots
} from "@/services/doctors";

import type {
    Doctor,
    DoctorSlot
} from "@/types/doctor";


// Page Props

type DoctorPageProps = {

    params: Promise<{
        id: string;
    }>;
};


// Format Date

function formatDate(date: string) {

    return new Intl.DateTimeFormat("en-GB", {

        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC"

    }).format(new Date(`${date}T00:00:00Z`));
}


// Format Time

function formatTime(time: string) {

    const [hour, minute] = time.split(":");

    const h = Number(hour);

    return `${h % 12 || 12}:${minute} ${h >= 12 ? "PM" : "AM"}`;
}


// Doctor Profile Content (SSR)

async function DoctorProfileContent({
    params
}: DoctorPageProps) {

    const { id } = await params;

    const doctorId = Number(id);


    // Validate Doctor ID

    if (
        !/^[1-9]\d*$/.test(id) ||
        !Number.isSafeInteger(doctorId)
    ) {

        notFound();
    }


    // Request-time rendering

    await connection();


    let doctor: Doctor | null;

    let slots: DoctorSlot[] = [];


    // API Integration

    try {

        doctor = await getPublicDoctorById(doctorId);

        if (doctor) {

            slots = await getDoctorAvailableSlots(doctorId);
        }

    } catch {

        return (

            <main className="mx-auto max-w-4xl p-8 text-center">

                <div
                    role="alert"
                    className="rounded-2xl border border-line
                    bg-surface p-8"
                >

                    <h1 className="text-xl font-bold text-heading">

                        Unable to load doctor profile

                    </h1>

                    <p className="mt-2 text-sm text-muted">

                        Check the backend connection and try again.

                    </p>


                    <form
                        action={`/doctors/${doctorId}`}
                        method="get"
                    >

                        <button
                            type="submit"
                            className="btn-primary mt-5"
                        >

                            Try Again

                        </button>

                    </form>


                    <Link
                        href="/doctors"
                        className="mt-4 inline-block text-sm
                        font-semibold text-brand"
                    >

                        Back to Doctors

                    </Link>

                </div>

            </main>
        );
    }


    // Doctor Not Found

    if (!doctor) {

        notFound();
    }


    const nextSlot = slots[0];


    return (

        <main className="mx-auto max-w-[1440px]
            px-5 pb-12 sm:px-8 lg:px-[60px]">


            {/* Breadcrumb Navigation */}

            <nav
                aria-label="Breadcrumb"
                className="mb-6 flex flex-wrap gap-2 text-sm text-muted"
            >

                <Link
                    href="/doctors"
                    className="text-brand hover:underline"
                >

                    Doctors

                </Link>

                <span>/</span>

                <Link
                    href={`/doctors?specialization=${encodeURIComponent(
                        doctor.specialization
                    )}`}

                    className="text-brand hover:underline"
                >

                    {doctor.specialization}

                </Link>

                <span>/</span>

                <span className="font-semibold text-heading">

                    Profile

                </span>

            </nav>


            {/* Main Layout */}

            <div className="grid items-start gap-6
                lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">


                {/* Left Side */}

                <div className="space-y-6">


                    {/* Doctor Information */}

                    <section className="rounded-2xl border
                        border-line bg-surface p-6 sm:p-8">

                        <div className="flex flex-col gap-5
                            sm:flex-row sm:items-center">

                            <DoctorAvatar
                                doctor={doctor}
                                size={96}
                            />


                            <div>

                                <h1 className="text-2xl font-bold
                                    text-heading sm:text-3xl">

                                    {doctor.fullname}

                                </h1>


                                <p className="mt-2 font-semibold text-muted">

                                    {doctor.specialization}

                                </p>


                                <p className="mt-2 text-sm text-muted">

                                    {doctor.experienceYear} years experience

                                </p>


                                <span className="mt-4 inline-block rounded-full
                                    bg-hero px-3 py-2 text-xs
                                    font-semibold text-teal-700">

                                    Email verified • Active

                                </span>

                            </div>

                        </div>

                    </section>


                    {/* About Doctor */}

                    <section className="rounded-2xl border
                        border-line bg-surface p-6 sm:p-8">

                        <h2 className="text-xl font-bold text-heading">

                            About the doctor

                        </h2>


                        <dl className="mt-5 grid gap-4 sm:grid-cols-2">


                            <div>

                                <dt className="text-xs font-semibold text-muted">

                                    Specialization

                                </dt>

                                <dd className="mt-1 font-semibold text-heading">

                                    {doctor.specialization}

                                </dd>

                            </div>


                            <div>

                                <dt className="text-xs font-semibold text-muted">

                                    Experience

                                </dt>

                                <dd className="mt-1 font-semibold text-heading">

                                    {doctor.experienceYear} years

                                </dd>

                            </div>

                        </dl>

                    </section>


                    {/* Available Appointment Slots */}

                    <section
                        id="available-slots"

                        className="scroll-mt-6 rounded-2xl border
                        border-line bg-surface p-6 sm:p-8"
                    >

                        <h2 className="text-xl font-bold text-heading">

                            Available appointment slots

                        </h2>


                        <p className="mt-2 text-sm text-muted">

                            All dates and times are for Bangladesh.

                        </p>


                        {slots.length === 0 ? (

                            <p className="mt-5 rounded-lg
                                bg-hero p-4 text-sm text-muted">

                                No upcoming slots are currently available.

                            </p>

                        ) : (

                            <div className="mt-5 grid gap-3 sm:grid-cols-2">


                                {slots.map((slot) => (

                                    <div
                                        key={slot.slotid}

                                        className="rounded-lg border
                                        border-line bg-page p-4"
                                    >

                                        <p className="font-semibold text-heading">

                                            {formatDate(slot.slotDate)}

                                        </p>


                                        <p className="mt-1 text-sm text-muted">

                                            {formatTime(slot.start_time)}

                                            {" – "}

                                            {formatTime(slot.end_time)}

                                        </p>


                                        <span className="mt-2 inline-block
                                            text-xs font-semibold text-teal-700">

                                            Available

                                        </span>

                                    </div>

                                ))}

                            </div>
                        )}

                    </section>

                </div>


                {/* Right Side - Appointment Booking */}

                <aside className="rounded-2xl border border-line
                    bg-surface p-6 lg:sticky lg:top-6">


                    <h2 className="text-xl font-bold text-heading">

                        Book an appointment

                    </h2>


                    {/* Consultation Fee */}

                    <p className="mt-5 text-sm text-muted">

                        Consultation fee

                    </p>


                    <p className="mt-2 text-3xl font-bold text-heading">

                        ৳{doctor.consultationFee.toLocaleString("en-US")}

                    </p>


                    {/* Next Available Slot */}

                    <div className="mt-6 border-t border-line pt-5">

                        <p className="text-sm text-muted">

                            Next available

                        </p>


                        <p className="mt-2 font-semibold text-heading">

                            {nextSlot

                                ? `${formatDate(nextSlot.slotDate)}, ${formatTime(
                                    nextSlot.start_time
                                )}`

                                : "No upcoming slots"
                            }

                        </p>

                    </div>


                    {/* Updated Appointment Booking Button */}

                    {nextSlot ? (

                        <Link
                            href={`/appointments/book/${doctor.doctorid}`}

                            className="btn-primary mt-6 w-full"
                        >

                            Book appointment

                        </Link>

                    ) : (

                        <Link
                            href="/doctors"

                            className="btn-secondary mt-6 w-full"
                        >

                            Explore other doctors

                        </Link>

                    )}

                </aside>

            </div>

        </main>
    );
}


// Doctor Profile Page

export default function DoctorProfilePage(
    props: DoctorPageProps
) {

    return (

        <Suspense fallback={

            <main className="mx-auto max-w-[1440px] px-6 pb-12">

                <p className="mb-4 text-sm text-muted">

                    Loading doctor profile...

                </p>

                <div className="h-48 animate-pulse
                    rounded-2xl bg-surface" />

            </main>

        }>

            <DoctorProfileContent {...props} />

        </Suspense>
    );
}