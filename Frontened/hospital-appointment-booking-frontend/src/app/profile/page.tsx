import axios from "axios";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ProfileEditor from "@/custom_components/ProfileEditor";
import type {
    ProfileResponse,
    PatientProfile
} from "@/types/profile";

async function ProfileContent() {
    const token = (await cookies())
        .get("medislot_session")?.value;

    if (!token) {
        redirect("/login");
    }

    const apiUrl = process.env.API_URL || "http://localhost:3000";
    const config = {
        headers: {
            Authorization: `Bearer ${token}`
        },
        timeout: 15000,
        maxRedirects: 0
    };

    let data: ProfileResponse | null = null;

    try {
        const response = await axios.get<ProfileResponse>(
            `${apiUrl}/auth/me`,
            config
        );

        data = response.data;

        // Load Patient Profile
        if (data.account.role === "PATIENT") {
            try {
                const patientResponse = await axios.get<PatientProfile>(
                    `${apiUrl}/patients/me`,
                    config
                );

                data = {
                    ...data,
                    profile: patientResponse.data
                };
            } catch (error) {
                if (
                    axios.isAxiosError(error) &&
                    error.response?.status === 404
                ) {
                    data = {
                        ...data,
                        profile: null
                    };
                } else {
                    throw error;
                }
            }
        }
    } catch (error) {
        if (
            axios.isAxiosError(error) &&
            error.response?.status === 401
        ) {
            redirect("/login");
        }

        return (
            <main className="mx-auto max-w-3xl p-6">
                <section
                    role="alert"
                    className="rounded-2xl border border-line bg-surface p-8"
                >
                    <p className="text-red-700">
                        Unable to load profile information.
                    </p>
                    <form action="/profile" method="get">
                        <button type="submit" className="btn-primary mt-4">
                            Try again
                        </button>
                    </form>
                </section>
            </main>
        );
    }

    if (!data) {
        redirect("/login");
    }

    return (
        <ProfileEditor
            key={data.account.userid}
            data={data}
        />
    );
}

export default function ProfilePage() {
    return (
        <Suspense
            fallback={
                <p className="p-10 text-center text-muted">
                    Loading profile...
                </p>
            }
        >
            <ProfileContent />
        </Suspense>
    );
}