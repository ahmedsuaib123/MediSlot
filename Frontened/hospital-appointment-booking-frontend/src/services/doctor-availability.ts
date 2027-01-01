import axios from "axios";
import type {
    AvailabilityInput,
    AvailabilityResponse
} from "@/validations/availability.schema";

// Get Availability
export async function getAvailability(
    date: string,
    signal?: AbortSignal
): Promise<AvailabilityResponse> {
    const response = await axios.get<AvailabilityResponse>(
        "/api/doctor/availability",
        {
            params: { date },
            timeout: 30000,
            signal
        }
    );

    return response.data;
}

// Save Availability
export async function saveAvailability(
    data: AvailabilityInput
): Promise<AvailabilityResponse> {
    const response = await axios.put<AvailabilityResponse>(
        "/api/doctor/availability",
        data,
        { timeout: 30000 }
    );

    return response.data;
}