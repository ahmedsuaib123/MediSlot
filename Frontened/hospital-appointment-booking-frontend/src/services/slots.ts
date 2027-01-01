import axios from "axios";

export type SlotInput = {
    slotDate: string;
    start_time: string;
    end_time: string;
};

const api = axios.create({
    baseURL: "/api/doctor/slots",
    timeout: 30000
});

export async function createSlot(
    data: SlotInput
) {
    const response = await api.post("", data);

    return response.data;
}

export async function updateSlot(
    id: number,
    data: SlotInput
) {
    const response = await api.patch(
        "",
        data,
        {
            params: { id }
        }
    );

    return response.data;
}

export async function deleteSlot(
    id: number
) {
    const response = await api.delete(
        "",
        {
            params: { id }
        }
    );

    return response.data;
}