import axios from "axios";
import type {
    AccountUpdate,
    PatientUpdate
} from "@/types/profile";

const api = axios.create({
    baseURL: "/api/profile",
    timeout: 30000
});

export async function updateAccount(data: AccountUpdate) {
    const response = await api.patch("/account", data);
    return response.data;
}

export async function updatePatient(data: PatientUpdate) {
    const response = await api.patch("/patient", data);
    return response.data;
}

export async function uploadPicture(file: File) {
    const form = new FormData();
    form.append("file", file);

    const response = await api.post("/picture", form);
    return response.data;
}

export async function deletePicture() {
    const response = await api.delete("/picture");
    return response.data;
}

export async function deactivateAccount() {
    const response = await api.patch(
        "/deactivate",
        {},
        { timeout: 50000 }
    );

    return response.data;
}