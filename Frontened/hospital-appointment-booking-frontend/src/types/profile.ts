import type { Account } from "@/types/auth";

export type UserProfile = Account & {
    contact: string;
    age: number | null;
    gender: string | null;
    bloodgroup: string | null;
    profilePicture: string | null;
};

export type PatientProfile = {
    patientid: number;
    bloodGroup: string | null;
    address: string | null;
    emergencyContact: string | null;
};

export type DoctorProfile = {
    doctorid: number;
    specialization: string;
    consultationFee: number;
    experienceYear: number;
};

export type ProfileResponse = {
    account: UserProfile;
    profile: PatientProfile | DoctorProfile | null;
};

export type AccountUpdate = {
    contact: string;
};

export type PatientUpdate = {
    address: string;
    emergencyContact: string;
};