import Link from "next/link";
import type { Doctor } from "@/types/doctor";

type DoctorCardProps = {
    doctor: Doctor;
};

export default function DoctorCard(
    { doctor }: DoctorCardProps
) {

    const initials = doctor.fullname
        .split(" ")
        .map((word) => word.charAt(0))
        .join("")
        .slice(0, 3);

    return (
        <article className="rounded-[14px] border border-line bg-surface p-5">

            {/* Doctor Information */}
            <div className="flex items-center gap-4">

                <div
                    className="w-16 h-16 shrink-0 rounded-full
                               bg-hero flex items-center justify-center
                               text-brand font-bold"
                >
                    {initials}
                </div>

                <div>

                    <h3 className="text-heading font-bold text-lg">
                        {doctor.fullname}
                    </h3>

                    <p className="text-muted text-sm mt-1">
                        {doctor.specialization}
                    </p>

                    <p className="text-muted text-xs mt-2">
                        {doctor.experienceYear} years experience
                    </p>

                </div>

            </div>

            {/* Consultation Information */}
            <div className="mt-5 pt-4 border-t border-line
                            flex flex-wrap gap-3 items-center
                            justify-between"
            >

                <div>

                    <p className="text-xs text-muted">
                        Consultation fee
                    </p>

                    <p className="text-heading font-bold text-lg mt-1">
                        ৳{doctor.consultationFee.toLocaleString("en-US")}
                    </p>

                </div>

                <Link
                    href={`/doctors/${doctor.doctorid}`}
                    className="btn-primary"
                >
                    View Profile
                </Link>

            </div>

        </article>
    );
}