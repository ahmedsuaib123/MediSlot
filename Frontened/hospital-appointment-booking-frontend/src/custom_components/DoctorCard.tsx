import Link from "next/link";

import DoctorAvatar from "@/custom_components/DoctorAvatar";

import type { Doctor } from "@/types/doctor";

type DoctorCardProps = {
  doctor: Doctor;
};

export default function DoctorCard({
  doctor,
}: DoctorCardProps) {
  return (
    <article className="rounded-[14px] border border-line bg-surface p-5">

      {/* Doctor Information */}

      <div className="flex items-center gap-4">
        <DoctorAvatar
          doctor={doctor}
          size={64}
        />

        <div>
          <h3 className="text-lg font-bold text-heading">
            {doctor.fullname}
          </h3>

          <p className="mt-1 text-sm text-muted">
            {doctor.specialization}
          </p>

          <p className="mt-2 text-xs text-muted">
            {doctor.experienceYear} years experience
          </p>
        </div>
      </div>

      {/* Consultation Information */}

      <div
        className="mt-5 flex flex-wrap items-center
          justify-between gap-3 border-t border-line pt-4"
      >
        <div>
          <p className="text-xs text-muted">
            Consultation fee
          </p>

          <p className="mt-1 text-lg font-bold text-heading">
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