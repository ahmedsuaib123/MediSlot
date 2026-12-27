import Link from "next/link";
import RegisterForm from "@/custom_components/RegisterForm";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen flex-col bg-hero">

      {/* Brand Header */}

      <header className="mx-auto w-full max-w-7xl px-6 py-6">
        <Link
          href="/"
          className="flex w-fit items-center gap-2
            text-xl font-bold text-heading"
        >
          <span className="text-2xl text-accent">✚</span>
          MediSlot
        </Link>
      </header>

      {/* Registration Card */}

      <section className="flex flex-1 justify-center px-4 py-8 sm:px-6">
        <div
          className="h-fit w-full max-w-[720px] rounded-2xl
            border border-line bg-page p-6 sm:p-10"
        >
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-heading">
              Create your account
            </h1>

            <p className="mt-2 text-sm text-muted">
              Join MediSlot to manage your healthcare appointments.
            </p>
          </div>

          <RegisterForm />
        </div>
      </section>

      {/* Footer */}

      <footer className="px-6 py-6 text-center text-xs text-muted">
        © 2026 MediSlot. All rights reserved.
      </footer>
    </main>
  );
}