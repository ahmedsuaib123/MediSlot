import Link from "next/link";

import DoctorSearch from "@/custom_components/DoctorSearch";
import SpecialityCard from "@/custom_components/SpecialityCard";
import DoctorCard from "@/custom_components/DoctorCard";

import { doctors } from "@/data/doctors";

export default function Home() {

    const specialities = [
        "Cardiology",
        "Dermatology",
        "Pediatrics",
        "Neurology",
        "Orthopedics"
    ];

    const featuredDoctors = doctors.slice(0, 3);

    return (
        <main className="max-w-[1440px] mx-auto
                         px-5 sm:px-8 lg:px-[60px] pb-12">

            {/* Hero Section */}
            <section
                className="bg-hero rounded-[20px]
                           min-h-[477px]
                           px-6 sm:px-10 lg:px-[60px]
                           py-[50px]"
            >

                <h1 className="text-heading font-bold
                               text-[30px] sm:text-[40px]
                               leading-tight">
                    Find the right doctor.
                </h1>

                <p className="mt-3 text-muted text-base sm:text-lg">
                    Book trusted healthcare professionals with confidence.
                </p>

                {/* Search Section */}
                <div className="mt-4">

                    <DoctorSearch />

                </div>

                {/* Appointment Card */}
                <article
                    className="mt-[22px] max-w-[340px]
                               rounded-[14px] border border-line
                               bg-surface p-[18px]"
                >

                    <h2 className="text-heading font-bold text-lg">
                        Book an appointment
                    </h2>

                    <p className="text-muted text-sm mt-2">
                        Choose a specialist and find a time that works for you.
                    </p>

                    <Link
                        href="/doctors"
                        className="btn-primary mt-3 min-w-[180px]"
                    >
                        Explore Doctors
                    </Link>

                </article>

            </section>

            {/* Specialities Section */}
            <section className="mt-5">

                <h2 className="text-heading font-bold text-[26px]">
                    Browse by Speciality
                </h2>

                <p className="text-muted text-sm mt-1">
                    Popular departments to help you find the right care
                </p>

                <div
                    className="grid grid-cols-2
                               md:grid-cols-3 lg:grid-cols-5
                               gap-4 mt-5 max-w-[1172px]"
                >

                    {specialities.map((speciality) => (

                        <SpecialityCard
                            key={speciality}
                            name={speciality}
                        />

                    ))}

                </div>

            </section>

            {/* Featured Doctors Section */}
            <section className="mt-5">

                <h2 className="text-heading font-bold text-[26px]">
                    Featured Doctors
                </h2>

                <p className="text-muted text-sm mt-1">
                    Experienced professionals available for appointments
                </p>

                <div className="grid grid-cols-1
                                md:grid-cols-2 lg:grid-cols-3
                                gap-4 mt-5 max-w-[1172px]">

                    {featuredDoctors.map((doctor) => (

                        <DoctorCard
                            key={doctor.doctorid}
                            doctor={doctor}
                        />

                    ))}

                </div>

            </section>

        </main>
    );
}