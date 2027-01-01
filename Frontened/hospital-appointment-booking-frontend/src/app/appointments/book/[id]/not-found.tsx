import Link from "next/link";

export default function BookingNotFound() {

    return (

        <main className="mx-auto max-w-3xl p-8 text-center">

            <div className="rounded-2xl border border-line
                bg-surface p-10">

                <h1 className="text-2xl font-bold text-heading">

                    Doctor not found

                </h1>

                <p className="mt-3 text-sm text-muted">

                    This doctor is unavailable or does not exist.

                </p>

                <Link
                    href="/doctors"
                    className="btn-primary mt-6"
                >

                    Find Doctors

                </Link>

            </div>

        </main>
    );
}