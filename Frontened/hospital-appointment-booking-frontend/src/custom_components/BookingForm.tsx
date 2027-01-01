"use client";

import { useState, useRef, type FormEvent } from "react";
import Link from "next/link";
import DoctorAvatar from "@/custom_components/DoctorAvatar";
import useFormReady from "@/custom_components/useFormReady";
import { bookAppointment } from "@/services/appointments";
import { getApiError } from "@/services/auth";
import type { Doctor, DoctorSlot } from "@/types/doctor";
import type { Appointment, BookAppointmentData } from "@/types/appointment";
import { bookingSchema, getFieldErrors } from "@/validations/form.schema";

type BookingFormProps = {
    doctor: Doctor;
    slots: DoctorSlot[];
};

type BookingErrors = Partial<Record<keyof BookAppointmentData, string>>;

function formatDate(date: string) {
    return new Intl.DateTimeFormat("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC"
    }).format(new Date(`${date}T00:00:00Z`));
}

function formatTime(time: string) {
    const [hour, minute] = time.split(":");
    const h = Number(hour);
    return `${h % 12 || 12}:${minute} ${h >= 12 ? "PM" : "AM"}`;
}

function formatFee(fee: string | number) {
    return `৳${Number(fee).toLocaleString("en-US")}`;
}

export default function BookingForm({ doctor, slots }: BookingFormProps) {
    const ready = useFormReady();
    const dates = [...new Set(slots.map(slot => slot.slotDate))].sort();

    const [date, setDate] = useState(dates[0] || "");
    const [slotId, setSlotId] = useState<number | null>(null);
    const [reason, setReason] = useState("");
    const [review, setReview] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [errors, setErrors] = useState<BookingErrors>({});
    const [success, setSuccess] = useState<Appointment | null>(null);

    const pending = useRef(false);
    const daySlots = slots.filter(slot => slot.slotDate === date);
    const selected = daySlots.find(slot => slot.slotid === slotId);

    function clearError(field: keyof BookAppointmentData) {
        setErrors(previous => ({
            ...previous,
            [field]: undefined
        }));
        setError("");
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!ready || pending.current || success) return;

        setError("");
        setErrors({});

        const data = {
            slotId: selected?.slotid ?? 0,
            reason
        };

        const validation = bookingSchema.safeParse(data);

        if (!validation.success) {
            setErrors(
                getFieldErrors<keyof BookAppointmentData>(
                    bookingSchema,
                    data
                )
            );
            setError("Please correct the highlighted fields.");
            return;
        }

        if (!review) {
            setReview(true);
            return;
        }

        pending.current = true;
        setLoading(true);

        try {
            const appointment = await bookAppointment(validation.data);
            setSuccess(appointment);
        } catch (error) {
            setError(getApiError(error));
            setReview(false);
        } finally {
            pending.current = false;
            setLoading(false);
        }
    }

    if (success && selected) {
        return (
            <main className="mx-auto max-w-2xl p-6">
                <section role="status" className="rounded-2xl border border-line bg-surface p-8 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-hero text-2xl text-teal-700">
                        ✓
                    </div>

                    <h1 className="mt-5 text-2xl font-bold text-heading">
                        Appointment booked successfully!
                    </h1>

                    <p className="mt-3 text-muted">
                        Booking ID: #{success.id}
                    </p>

                    <div className="mt-6 space-y-3 rounded-xl bg-hero p-5 text-left">
                        <p><strong>Doctor:</strong> {doctor.fullname}</p>
                        <p><strong>Date:</strong> {formatDate(selected.slotDate)}</p>
                        <p>
                            <strong>Time:</strong> {formatTime(selected.start_time)} – {formatTime(selected.end_time)}
                        </p>
                        <p><strong>Consultation fee:</strong> {formatFee(success.consultationFee)}</p>
                        <p><strong>Status:</strong> {success.status}</p>
                    </div>

                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                        <Link href="/account" className="btn-primary">
                            My Account
                        </Link>
                        <Link href="/doctors" className="btn-secondary">
                            Find Doctors
                        </Link>
                    </div>
                </section>
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-[1440px] px-5 pb-12 sm:px-8 lg:px-[60px]">
            <Link href={`/doctors/${doctor.doctorid}`} className="text-sm font-semibold text-brand">
                ← Back to doctor profile
            </Link>

            <h1 className="mt-5 text-3xl font-bold text-heading">
                Book your appointment
            </h1>

            <p className="mt-2 text-sm text-muted">
                Choose a date and available time for your consultation.
            </p>

            <form
                method="post"
                onSubmit={handleSubmit}
                noValidate
                className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]"
            >
                <div className="space-y-5">
                    {/* Doctor Information */}
                    <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-6">
                        <DoctorAvatar doctor={doctor} size={72} />

                        <div className="flex-1">
                            <h2 className="text-xl font-bold text-heading">
                                {doctor.fullname}
                            </h2>
                            <p className="mt-1 text-muted">{doctor.specialization}</p>
                            <p className="mt-1 text-sm text-muted">
                                {doctor.experienceYear} years experience
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-semibold text-muted">
                                Consultation fee
                            </p>
                            <p className="mt-1 text-2xl font-bold text-heading">
                                {formatFee(doctor.consultationFee)}
                            </p>
                        </div>
                    </section>

                    <fieldset disabled={!ready || review || loading} className="space-y-5">
                        {/* Select Date */}
                        <section className="rounded-2xl border border-line bg-surface p-6">
                            <h2 className="text-lg font-bold text-heading">
                                Select a date
                            </h2>
                            <p className="mt-2 text-sm text-muted">
                                Dates with available appointments (Bangladesh time).
                            </p>

                            {dates.length === 0 ? (
                                <p className="mt-4 rounded-lg bg-hero p-4 text-muted">
                                    No available slots. Please choose another doctor or check again later.
                                </p>
                            ) : (
                                <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                    {dates.map(item => (
                                        <button
                                            key={item}
                                            type="button"
                                            aria-pressed={date === item}
                                            onClick={() => {
                                                setDate(item);
                                                setSlotId(null);
                                                clearError("slotId");
                                            }}
                                            className={`rounded-lg border px-3 py-3 text-sm font-semibold ${
                                                date === item
                                                    ? "border-brand bg-brand text-white"
                                                    : "border-line bg-page text-heading"
                                            }`}
                                        >
                                            {formatDate(item)}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* Select Time */}
                        <section className="rounded-2xl border border-line bg-surface p-6">
                            <h2 id="slot-label" className="text-lg font-bold text-heading">
                                Choose an available time
                            </h2>

                            {daySlots.length === 0 ? (
                                <p className="mt-4 text-sm text-muted">
                                    No available times.
                                </p>
                            ) : (
                                <div
                                    role="group"
                                    aria-labelledby="slot-label"
                                    aria-describedby={errors.slotId ? "slot-error" : undefined}
                                    className="mt-5 grid gap-3 sm:grid-cols-2"
                                >
                                    {daySlots.map(slot => (
                                        <button
                                            key={slot.slotid}
                                            type="button"
                                            aria-pressed={slotId === slot.slotid}
                                            onClick={() => {
                                                setSlotId(slot.slotid);
                                                clearError("slotId");
                                            }}
                                            className={`rounded-lg border px-3 py-3 text-sm font-semibold ${
                                                slotId === slot.slotid
                                                    ? "border-brand bg-brand text-white"
                                                    : errors.slotId
                                                        ? "border-red-500 bg-page text-heading"
                                                        : "border-line bg-page text-heading"
                                            }`}
                                        >
                                            {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {errors.slotId && (
                                <p id="slot-error" role="alert" className="mt-2 text-xs text-red-500">
                                    {errors.slotId}
                                </p>
                            )}
                        </section>

                        {/* Appointment Reason */}
                        <section className="rounded-2xl border border-line bg-surface p-6">
                            <label htmlFor="reason" className="text-lg font-bold text-heading">
                                Reason for appointment
                            </label>

                            <textarea
                                id="reason"
                                name="reason"
                                rows={4}
                                required
                                maxLength={500}
                                value={reason}
                                aria-invalid={Boolean(errors.reason)}
                                aria-describedby={errors.reason ? "reason-error reason-count" : "reason-count"}
                                onChange={event => {
                                    setReason(event.target.value);
                                    clearError("reason");
                                }}
                                placeholder="Briefly describe your reason for visiting"
                                className={`mt-4 w-full rounded-lg border bg-page p-4 text-sm ${
                                    errors.reason ? "border-red-500" : "border-line"
                                }`}
                            />

                            {errors.reason && (
                                <p id="reason-error" role="alert" className="mt-2 text-xs text-red-500">
                                    {errors.reason}
                                </p>
                            )}

                            <p id="reason-count" className="mt-2 text-right text-xs text-muted">
                                {reason.length}/500
                            </p>
                        </section>
                    </fieldset>
                </div>

                {/* Appointment Summary */}
                <aside className="rounded-2xl border border-line bg-surface p-6 lg:sticky lg:top-6">
                    <h2 className="text-xl font-bold text-heading">
                        {review ? "Confirm your appointment" : "Appointment summary"}
                    </h2>

                    <dl className="mt-5 space-y-4 text-sm">
                        <div className="flex justify-between gap-3">
                            <dt className="text-muted">Doctor</dt>
                            <dd className="text-right font-semibold">{doctor.fullname}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-muted">Specialty</dt>
                            <dd className="text-right">{doctor.specialization}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-muted">Date</dt>
                            <dd className="text-right">
                                {date ? formatDate(date) : "Not selected"}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-muted">Time</dt>
                            <dd className="text-right">
                                {selected ? formatTime(selected.start_time) : "Not selected"}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-3 border-t border-line pt-4">
                            <dt className="text-muted">Consultation fee</dt>
                            <dd>{formatFee(doctor.consultationFee)}</dd>
                        </div>
                        <div className="flex justify-between border-t border-line pt-4 font-bold text-heading">
                            <dt>Total</dt>
                            <dd>{formatFee(doctor.consultationFee)}</dd>
                        </div>
                    </dl>

                    {review && (
                        <p className="mt-5 rounded-lg bg-hero p-4 text-sm text-muted">
                            Review your date, time and reason. Confirm to reserve the selected slot.
                        </p>
                    )}

                    {error && (
                        <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={!ready || loading || slots.length === 0}
                        className="btn-primary mt-6 w-full"
                    >
                        {loading
                            ? "Booking appointment..."
                            : review
                                ? "Confirm booking"
                                : "Continue to confirmation"}
                    </button>

                    {review && (
                        <button
                            type="button"
                            disabled={loading}
                            onClick={() => setReview(false)}
                            className="btn-secondary mt-3 w-full"
                        >
                            Edit details
                        </button>
                    )}

                    {!review && (
                        <p className="mt-4 text-xs text-muted">
                            You can review your information before confirming.
                        </p>
                    )}
                </aside>
            </form>
        </main>
    );
}