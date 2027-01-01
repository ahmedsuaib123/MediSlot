import { BadRequestException } from '@nestjs/common';

export const AVAILABILITY_RULES = {
    openingHour: 8,
    closingHour: 22,
    slotMinutes: 30,
    minimumAdvanceDays: 3,
    maximumAdvanceDays: 30,
    timezone: 'Asia/Dhaka'
} as const;

export function getDhakaToday(): string {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: AVAILABILITY_RULES.timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date());

    const values = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return `${values.year}-${values.month}-${values.day}`;
}

// Validate Calendar Date
export function validateDate(date: string): void {
    if (
        typeof date !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        throw new BadRequestException('Select a valid date.');
    }

    const parsed = new Date(`${date}T00:00:00Z`);

    if (
        !Number.isFinite(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== date
    ) {
        throw new BadRequestException('Select a valid date.');
    }
}

function addDays(date: string, days: number): string {
    const value = new Date(`${date}T00:00:00Z`);
    value.setUTCDate(value.getUTCDate() + days);

    return value.toISOString().slice(0, 10);
}

// Availability Date Range
export function getAvailabilityRange() {
    const today = getDhakaToday();

    return {
        today,
        minDate: addDays(
            today,
            AVAILABILITY_RULES.minimumAdvanceDays
        ),
        maxDate: addDays(
            today,
            AVAILABILITY_RULES.maximumAdvanceDays
        )
    };
}

// Validate Scheduling Window
export function validateAvailabilityDate(date: string): void {
    validateDate(date);

    const { minDate, maxDate } = getAvailabilityRange();

    if (date < minDate) {
        throw new BadRequestException(
            'Availability must be submitted at least 3 days in advance.'
        );
    }

    if (date > maxDate) {
        throw new BadRequestException(
            'Availability can only be scheduled within the next 30 days.'
        );
    }
}

function formatTime(minutes: number): string {
    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;

    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

// Generate Predefined 30-Minute Slots
export function generatePredefinedSlots() {
    const slots: {
        start_time: string;
        end_time: string;
    }[] = [];

    const opening = AVAILABILITY_RULES.openingHour * 60;
    const closing = AVAILABILITY_RULES.closingHour * 60;

    for (
        let time = opening;
        time < closing;
        time += AVAILABILITY_RULES.slotMinutes
    ) {
        slots.push({
            start_time: formatTime(time),
            end_time: formatTime(
                time + AVAILABILITY_RULES.slotMinutes
            )
        });
    }

    return slots;
}

// Normalize PostgreSQL Time Format
export function normalizeTime(time: string): string {
    return time.length === 5 ? `${time}:00` : time;
}

// Validate Predefined Slot
export function validatePredefinedSlot(
    startTime: string,
    endTime: string
): void {
    const valid = generatePredefinedSlots().some(
        slot =>
            normalizeTime(slot.start_time) === normalizeTime(startTime) &&
            normalizeTime(slot.end_time) === normalizeTime(endTime)
    );

    if (!valid) {
        throw new BadRequestException(
            'Select a predefined 30-minute slot between 8 AM and 10 PM.'
        );
    }
}