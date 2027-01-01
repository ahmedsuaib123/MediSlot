"use client";

import {
    useEffect,
    useRef,
    useState,
    useTransition,
    type FormEvent
} from "react";
import { useRouter } from "next/navigation";
import FormInput from "@/custom_components/FormInput";
import useFormReady from "@/custom_components/useFormReady";
import { getApiError } from "@/services/auth";
import {
    getAvailability,
    saveAvailability
} from "@/services/doctor-availability";
import {
    availabilityDateSchema,
    availabilitySchema,
    type AvailabilityResponse,
    type AvailabilitySlot
} from "@/validations/availability.schema";
import type { WorkspaceSlot } from "@/types/doctor-workspace";

type Props = {
    slots: WorkspaceSlot[];
    usedSlotIds: number[];
    today: string;
};

function addDays(date: string, days: number) {
    const value = new Date(`${date}T00:00:00Z`);
    value.setUTCDate(value.getUTCDate() + days);

    return value.toISOString().slice(0, 10);
}

function dateLabel(date: string) {
    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC"
    }).format(new Date(`${date}T00:00:00Z`));
}

function timeLabel(time: string) {
    const [h, m] = time.split(":");
    const hour = Number(h);

    return `${hour % 12 || 12}:${m} ${hour >= 12 ? "PM" : "AM"}`;
}

export default function SlotManager({
    slots,
    usedSlotIds,
    today
}: Props) {
    const router = useRouter();
    const ready = useFormReady();
    const [refreshing, startTransition] = useTransition();
    const lock = useRef(false);

    const [date, setDate] = useState(addDays(today, 3));
    const [grid, setGrid] = useState<AvailabilityResponse | null>(null);
    const [selected, setSelected] = useState<string[]>([]);
    const [reload, setReload] = useState(0);
    const [saving, setSaving] = useState(false);
    const [needsReload, setNeedsReload] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const validDate = availabilityDateSchema.safeParse(date).success;
    const currentGrid = grid?.slotDate === date ? grid : null;
    const loading = validDate && !currentGrid && !loadError;

    const disabled = !ready || saving || refreshing;
    const canEdit = Boolean(currentGrid?.canEdit) && !needsReload;

    const minDate = currentGrid?.minDate ?? addDays(today, 3);
    const maxDate = currentGrid?.maxDate ?? addDays(today, 30);

    const original = currentGrid?.slots
        .filter(slot => slot.selected)
        .map(slot => slot.start_time) ?? [];

    const dirty = Boolean(currentGrid) && (
        original.length !== selected.length ||
        original.some(time => !selected.includes(time))
    );

    const used = new Set(usedSlotIds);

    // Load Selected Date Availability
    useEffect(() => {
        if (!availabilityDateSchema.safeParse(date).success) {
            return;
        }

        const controller = new AbortController();

        getAvailability(date, controller.signal)
            .then(data => {
                if (controller.signal.aborted) return;

                setGrid(data);
                setSelected(
                    data.slots
                        .filter(slot => slot.selected)
                        .map(slot => slot.start_time)
                );
            })
            .catch(error => {
                if (controller.signal.aborted) return;
                setLoadError(getApiError(error));
            });

        return () => controller.abort();
    }, [date, reload]);

    // Change Selected Date
    function changeDate(value: string) {
        if (disabled || dirty || date === value) return;

        setDate(value);
        setGrid(null);
        setSelected([]);
        setLoadError("");
        setError("");
        setMessage("");
        setNeedsReload(false);
    }

    // Reload Current Date
    function reloadDay() {
        if (disabled) return;

        setGrid(null);
        setSelected([]);
        setLoadError("");
        setError("");
        setMessage("");
        setNeedsReload(false);
        setReload(value => value + 1);
    }

    // Select or Deselect Slot
    function toggleSlot(slot: AvailabilitySlot) {
        if (disabled || !canEdit || slot.locked) return;

        setError("");
        setMessage("");

        setSelected(previous =>
            previous.includes(slot.start_time)
                ? previous.filter(time => time !== slot.start_time)
                : [...previous, slot.start_time]
        );
    }

    // Select All Editable Slots
    function selectAll() {
        if (!currentGrid || !canEdit || disabled) return;

        setSelected(
            currentGrid.slots
                .filter(slot => !slot.locked || slot.selected)
                .map(slot => slot.start_time)
        );

        setMessage("");
        setError("");
    }

    // Clear Editable Selection
    function clearSelection() {
        if (!currentGrid || !canEdit || disabled) return;

        setSelected(
            currentGrid.slots
                .filter(slot => slot.locked && slot.selected)
                .map(slot => slot.start_time)
        );

        setMessage("");
        setError("");
    }

    // Discard Unsaved Changes
    function discardChanges() {
        setSelected(original);
        setError("");
        setMessage("");
    }

    // Save Doctor Availability
    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (
            lock.current ||
            disabled ||
            !currentGrid ||
            !canEdit ||
            !dirty
        ) return;

        const validation = availabilitySchema.safeParse({
            slotDate: date,
            startTimes: [...selected].sort()
        });

        if (!validation.success) {
            setError(validation.error.issues[0].message);
            return;
        }

        lock.current = true;
        setSaving(true);
        setError("");
        setMessage("");

        try {
            const response = await saveAvailability(
                validation.data
            );

            setGrid(response);
            setSelected(
                response.slots
                    .filter(slot => slot.selected)
                    .map(slot => slot.start_time)
            );

            setMessage("Availability saved successfully.");

            startTransition(() => {
                router.refresh();
            });
        } catch (error) {
            setError(getApiError(error));
            setNeedsReload(true);
        } finally {
            lock.current = false;
            setSaving(false);
        }
    }

    // Group Existing Slots By Date
    const grouped = new Map<string, WorkspaceSlot[]>();

    for (const slot of slots) {
        const items = grouped.get(slot.date) ?? [];
        items.push(slot);
        grouped.set(slot.date, items);
    }

    const scheduledDays = [...grouped.entries()]
        .sort(([first], [second]) => first.localeCompare(second));

    function openDay(value: string) {
        if (disabled || dirty) return;

        changeDate(value);

        document.getElementById("availability-editor")
            ?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
    }

    return (
        <div className="space-y-6">
            <section
                id="availability-editor"
                className="scroll-mt-28 rounded-2xl border border-line bg-surface p-6"
            >
                <h2 className="text-xl font-bold text-heading">
                    Manage availability
                </h2>

                <p className="mt-2 text-sm text-muted">
                    Select your available consultation hours at least
                    3 days in advance. All times are Bangladesh time.
                </p>

                <div className="mt-5 grid items-end gap-4 sm:grid-cols-2">
                    <FormInput
                        id="availability-date"
                        label="Select date"
                        type="date"
                        value={date}
                        required
                        disabled={disabled || dirty}
                        onChange={event => changeDate(event.target.value)}
                        error={
                            !validDate
                                ? "Select a valid date."
                                : undefined
                        }
                    />

                    <div className="rounded-xl border border-line bg-page p-3">
                        <p className="text-xs font-semibold text-muted">
                            Scheduling window
                        </p>

                        <p className="mt-1 text-sm font-semibold text-heading">
                            {dateLabel(minDate)} – {dateLabel(maxDate)}
                        </p>
                    </div>
                </div>

                {loading && (
                    <p role="status" className="py-12 text-center text-sm text-muted">
                        Loading availability...
                    </p>
                )}

                {loadError && (
                    <div role="alert" className="mt-5 rounded-xl bg-red-50 p-4">
                        <p className="text-sm text-red-700">
                            {loadError}
                        </p>

                        <button
                            type="button"
                            className="mt-3 text-sm font-semibold text-brand"
                            onClick={reloadDay}
                            disabled={disabled}
                        >
                            Try again
                        </button>
                    </div>
                )}

                {currentGrid && (
                    <form
                        method="post"
                        onSubmit={save}
                        className="mt-6"
                        noValidate
                    >
                        {!currentGrid.canEdit && (
                            <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                                This date is read-only. Availability can only
                                be changed within the scheduling window.
                            </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h3 className="font-semibold text-heading">
                                    Appointment time slots
                                </h3>

                                <p className="mt-1 text-xs text-muted">
                                    8:00 AM – 10:00 PM · 30 minutes per slot
                                </p>
                            </div>

                            {canEdit && (
                                <div className="flex gap-4">
                                    <button
                                        type="button"
                                        className="text-sm font-semibold text-brand disabled:opacity-50"
                                        disabled={disabled}
                                        onClick={selectAll}
                                    >
                                        Select all
                                    </button>

                                    <button
                                        type="button"
                                        className="text-sm font-semibold text-muted"
                                        disabled={disabled}
                                        onClick={clearSelection}
                                    >
                                        Clear
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Slot Selection Grid */}
                        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                            {currentGrid.slots.map(slot => {
                                const active = selected.includes(slot.start_time);
                                const booked = slot.status === "BOOKED";

                                const statusLabel = booked
                                    ? "Booked"
                                    : slot.locked && active
                                        ? "Protected"
                                        : slot.blockedByLegacy
                                            ? "Unavailable"
                                            : active
                                                ? "Available"
                                                : "Not selected";

                                return (
                                    <button
                                        key={slot.start_time}
                                        type="button"
                                        aria-pressed={active}
                                        disabled={
                                            disabled ||
                                            !canEdit ||
                                            slot.locked
                                        }
                                        onClick={() => toggleSlot(slot)}
                                        className={`min-h-20 rounded-xl border px-3 py-3 text-center transition
                                            ${booked
                                                ? "border-green-200 bg-green-50 text-green-800"
                                                : active
                                                    ? "border-brand bg-brand text-white"
                                                    : "border-line bg-page text-heading hover:border-brand"
                                            }
                                            ${slot.locked
                                                ? "cursor-not-allowed"
                                                : ""
                                            }
                                        `}
                                    >
                                        <span className="block text-sm font-semibold">
                                            {timeLabel(slot.start_time)}
                                        </span>

                                        <span className="mt-0.5 block text-xs opacity-80">
                                            {timeLabel(slot.end_time)}
                                        </span>

                                        <span className="mt-2 block text-[11px] font-medium">
                                            {statusLabel}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Selection Summary */}
                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-page p-4">
                            <p className="text-sm font-semibold text-heading">
                                {selected.length} of 28 slots selected
                            </p>

                            <p className="text-sm text-muted">
                                {
                                    currentGrid.slots.filter(
                                        slot => slot.status === "BOOKED"
                                    ).length
                                } booked
                            </p>
                        </div>

                        {/* Existing Non-Standard Slots */}
                        {currentGrid.legacySlots.length > 0 && (
                            <div className="mt-5 rounded-xl border border-line bg-page p-4">
                                <h3 className="text-sm font-semibold text-heading">
                                    Existing custom slots
                                </h3>

                                <p className="mt-1 text-xs text-muted">
                                    Previously created custom slots remain
                                    unchanged by this selection grid.
                                </p>

                                <div className="mt-3 space-y-2">
                                    {currentGrid.legacySlots.map(slot => (
                                        <div
                                            key={slot.slotid}
                                            className="flex flex-wrap justify-between gap-2 text-sm"
                                        >
                                            <span>
                                                {timeLabel(slot.start_time)}
                                                {" – "}
                                                {timeLabel(slot.end_time)}
                                            </span>

                                            <span className="font-semibold text-muted">
                                                {slot.status}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {error && (
                            <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                                {error}
                            </p>
                        )}

                        {message && (
                            <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
                                {message}
                            </p>
                        )}

                        {needsReload ? (
                            <div className="mt-5">
                                <p className="mb-3 text-sm text-muted">
                                    Reload this date to confirm the current
                                    availability before making changes.
                                </p>

                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={reloadDay}
                                    disabled={disabled}
                                >
                                    Reload availability
                                </button>
                            </div>
                        ) : currentGrid.canEdit && (
                            <div className="mt-6 flex flex-wrap justify-end gap-3">
                                {dirty && (
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        onClick={discardChanges}
                                        disabled={disabled}
                                    >
                                        Discard changes
                                    </button>
                                )}

                                <button
                                    type="submit"
                                    className="btn-primary"
                                    disabled={disabled || !dirty}
                                >
                                    {saving
                                        ? "Saving availability..."
                                        : "Save availability"}
                                </button>
                            </div>
                        )}

                        {dirty && !needsReload && (
                            <p className="mt-3 text-right text-xs text-muted">
                                Save or discard your changes to switch dates.
                            </p>
                        )}
                    </form>
                )}
            </section>

            {/* Existing Appointment Slot History */}
            <section className="rounded-2xl border border-line bg-surface p-6">
                <h2 className="text-xl font-bold text-heading">
                    Your appointment slots
                </h2>

                {!scheduledDays.length ? (
                    <p className="mt-5 text-center text-sm text-muted">
                        No availability has been scheduled yet.
                    </p>
                ) : (
                    <div className="mt-5 space-y-3">
                        {scheduledDays.map(([day, items]) => {
                            const available = items.filter(
                                slot => slot.status === "AVAILABLE"
                            ).length;

                            const booked = items.filter(
                                slot => slot.status === "BOOKED"
                            ).length;

                            const editable =
                                day >= minDate && day <= maxDate;

                            return (
                                <article
                                    key={day}
                                    className="rounded-xl border border-line bg-page p-4"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <h3 className="font-bold text-heading">
                                                {dateLabel(day)}
                                            </h3>

                                            <p className="mt-1 text-sm text-muted">
                                                {items.length} slots ·{" "}
                                                {available} available status ·{" "}
                                                {booked} booked status
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            disabled={disabled || dirty}
                                            onClick={() => openDay(day)}
                                        >
                                            {editable
                                                ? "Manage day"
                                                : "View day"}
                                        </button>
                                    </div>

                                    <details className="mt-3">
                                        <summary className="cursor-pointer text-sm font-semibold text-brand">
                                            View scheduled slots
                                        </summary>

                                        <div className="mt-3 space-y-2">
                                            {items.map(slot => {
                                                const protectedSlot =
                                                    slot.status === "BOOKED" ||
                                                    used.has(slot.id);

                                                return (
                                                    <div
                                                        key={slot.id}
                                                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface p-3"
                                                    >
                                                        <p className="text-sm text-heading">
                                                            {timeLabel(slot.startTime)}
                                                            {" – "}
                                                            {timeLabel(slot.endTime)}
                                                        </p>

                                                        <div className="flex flex-wrap gap-2">
                                                            <span className="rounded-full bg-hero px-3 py-1 text-xs font-semibold text-teal-700">
                                                                {slot.status}
                                                            </span>

                                                            {protectedSlot && (
                                                                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                                                                    Protected
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </details>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}