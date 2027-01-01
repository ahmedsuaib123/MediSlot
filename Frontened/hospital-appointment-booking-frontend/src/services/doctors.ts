import "server-only";
import axios from "axios";
import { cacheLife } from "next/cache";
import type { Doctor, DoctorSlot } from "@/types/doctor";

const api = axios.create({
    baseURL: process.env.API_URL || "http://localhost:3000",
    timeout: 15000,
});

// Get all doctors
export async function getAllDoctors(): Promise<Doctor[]> {
    const response = await api.get<Doctor[]>("/doctors");
    return response.data;
}

// Get cached featured doctors
export async function getFeaturedDoctors(): Promise<Doctor[]> {
    "use cache";

    cacheLife({
        stale: 30,
        revalidate: 30,
        expire: 60,
    });

    const doctors = await getAllDoctors();

    return doctors.slice(0, 3).map(doctor => ({
        doctorid: doctor.doctorid,
        userid: doctor.userid,
        fullname: doctor.fullname,
        specialization: doctor.specialization,
        consultationFee: doctor.consultationFee,
        experienceYear: doctor.experienceYear,
        profilePictureUrl: doctor.profilePictureUrl,
    }));
}

// Get available slots
export async function getAvailableSlots(): Promise<DoctorSlot[]> {
    const response = await api.get<DoctorSlot[] | string>("/slots/available");

    if (response.data === "No Available Slots Found") return [];
    if (!Array.isArray(response.data)) {
        throw new Error("Unexpected slot response.");
    }

    return response.data;
}

// Get public doctor profile
export async function getPublicDoctorById(id: number): Promise<Doctor | null> {
    try {
        const response = await api.get<Doctor>(`/doctors/${id}/public`);
        return response.data;
    } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 404) {
            return null;
        }

        throw error;
    }
}

// Get available slots for a doctor
export async function getDoctorAvailableSlots(id: number): Promise<DoctorSlot[]> {
    const response = await api.get<DoctorSlot[] | string>(
        `/slots/doctor/${id}/available`,
    );

    if (response.data === "No Available Slots Found for this Doctor") return [];
    if (!Array.isArray(response.data)) {
        throw new Error("Unexpected slot response.");
    }

    return response.data;
}

// Get doctor profile picture
export async function getDoctorProfilePicture(id: number) {
    return api.get<ArrayBuffer>(`/doctors/${id}/profile-picture`, {
        responseType: "arraybuffer",
        maxContentLength: 2 * 1024 * 1024,
        maxRedirects: 0,
    });
}