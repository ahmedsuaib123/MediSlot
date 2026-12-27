import { doctors } from "@/data/doctors";
import type { Doctor } from "@/types/doctor";

type ListingDetails = {
    designation: string;
    qualification: string;
    location: string;
    gender: "male" | "female";
    availability: "today" | "tomorrow";
    nextSlot: string;
    rating: number;
    reviewCount: number;
};

export type ListingDoctor = Doctor & ListingDetails;

const details: Record<number, ListingDetails> = {
    1: {
        designation: "Cardiologist",
        qualification: "MBBS, MD",
        location: "Dhaka, Bangladesh",
        gender: "male",
        availability: "today",
        nextSlot: "10:30 AM",
        rating: 4.9,
        reviewCount: 128
    },
    2: {
        designation: "Dermatologist",
        qualification: "MBBS, DDV",
        location: "Dhaka, Bangladesh",
        gender: "male",
        availability: "tomorrow",
        nextSlot: "10:30 AM",
        rating: 4.9,
        reviewCount: 128
    },
    3: {
        designation: "Pediatrician",
        qualification: "MBBS, FCPS",
        location: "Dhaka, Bangladesh",
        gender: "male",
        availability: "today",
        nextSlot: "10:30 AM",
        rating: 4.9,
        reviewCount: 128
    },
    4: {
        designation: "Neurologist",
        qualification: "MBBS, MD",
        location: "Dhaka, Bangladesh",
        gender: "female",
        availability: "today",
        nextSlot: "11:00 AM",
        rating: 4.8,
        reviewCount: 95
    },
    5: {
        designation: "Orthopedic Specialist",
        qualification: "MBBS, MS",
        location: "Dhaka, Bangladesh",
        gender: "male",
        availability: "tomorrow",
        nextSlot: "12:00 PM",
        rating: 4.7,
        reviewCount: 82
    },
    6: {
        designation: "Cardiologist",
        qualification: "MBBS, FCPS",
        location: "Dhaka, Bangladesh",
        gender: "female",
        availability: "today",
        nextSlot: "03:00 PM",
        rating: 4.9,
        reviewCount: 110
    }
};

export const listingDoctors: ListingDoctor[] = doctors.map(
    (doctor) => ({
        ...doctor,
        ...details[doctor.doctorid]
    })
);