import Link from "next/link";

import DoctorAvatar from "@/custom_components/DoctorAvatar";

import type { PublicDoctor } from "@/types/doctor";

type DoctorListCardProps = {
  doctor: PublicDoctor;
  selectedDate: string;
  today: string;
  tomorrow: string;
};

export default function DoctorListCard({
  doctor,
  selectedDate,
  today,
  tomorrow,
}: DoctorListCardProps) {
  const nextSlot = doctor.availableSlots.find(
    (slot) =>
      !selectedDate ||
      slot.slotDate === selectedDate,
  );

  let nextSlotLabel = "No upcoming slots";

  if (nextSlot) {
    const day =
      nextSlot.slotDate === today
        ? "Today"
        : nextSlot.slotDate === tomorrow
          ? "Tomorrow"
          : nextSlot.slotDate;

    nextSlotLabel =
      `${day}, ${nextSlot.start_time.slice(0, 5)}`;
  }

  return (
    <article
      className="flex flex-col gap-5 rounded-2xl
        border border-line bg-surface p-5
        sm:flex-row sm:justify-between sm:p-6"
    >
      <div className="flex items-start gap-4">
        <DoctorAvatar
          doctor={doctor}
          size={48}
        />

        <div>
          <h3 className="font-bold text-heading">
            {doctor.fullname}
          </h3>

          <p className="mt-2 text-sm text-muted">
            {doctor.specialization}
          </p>

          <p className="mt-3 text-xs text-muted">
            {doctor.experienceYear} years experience
          </p>

          <span
            className={`mt-3 inline-block rounded-full
              bg-page px-3 py-2 text-xs font-semibold
              ${
                nextSlot
                  ? "text-teal-700"
                  : "text-muted"
              }`}
          >
            {nextSlot
              ? "Appointments available"
              : "No upcoming slots"}
          </span>
        </div>
      </div>

      <div className="shrink-0">
        <p className="text-sm font-bold text-heading">
          ৳{doctor.consultationFee.toLocaleString("en-US")}
          {" / visit"}
        </p>

        <p className="mt-2 text-xs text-muted">
          {nextSlot
            ? `Next slot: ${nextSlotLabel}`
            : nextSlotLabel}
        </p>

        <Link
          href={`/doctors/${doctor.doctorid}`}
          className="btn-primary mt-5 w-full sm:min-w-[142px]"
        >
          View profile
        </Link>
      </div>
    </article>
  );
}