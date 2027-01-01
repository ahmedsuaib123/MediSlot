import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import DashboardNotifications from "@/custom_components/DashboardNotifications";

async function NotificationsContent() {
    const token = (await cookies()).get("medislot_session")?.value;

    if (!token) {
        redirect("/login");
    }

    return <DashboardNotifications history />;
}

export default function NotificationsPage() {
    return (
        <Suspense fallback={
            <p className="p-10 text-center text-muted">
                Loading notifications...
            </p>
        }>
            <NotificationsContent />
        </Suspense>
    );
}