import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "MediSlot - Hospital Appointment Booking",
        short_name: "MediSlot",
        description: "Find doctors and book hospital appointments online.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#800020",
        lang: "en",
        categories: ["medical", "health"],
    };
}