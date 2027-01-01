import { Suspense } from "react";
import { notFound } from "next/navigation";
import AdminWorkspace, { type AdminView } from "@/custom_components/AdminWorkspace";

type Props = {
    params: Promise<{ view: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const views = ["dashboard", "users", "doctors", "patients", "appointments"];

async function AdminContent({ params, searchParams }: Props) {
    const { view } = await params;
    if (!views.includes(view)) notFound();
    const query = await searchParams;
    const single = (key: string) =>
        typeof query[key] === "string" ? query[key] : undefined;
    return <AdminWorkspace view={view as AdminView} query={{
        page: single("page"),
        status: single("status"),
        q: single("q"),
        role: single("role"),
        from: single("from"),
        to: single("to")
    }} />;
}

export default function Page(props: Props) {
    return (
        <Suspense fallback={<p className="p-10 text-center text-muted">Loading admin workspace...</p>}>
            <AdminContent {...props} />
        </Suspense>
    );
}