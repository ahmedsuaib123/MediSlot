import Link from "next/link";
import LoginForm from "@/custom_components/LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-page">
      <div className="grid min-h-screen lg:grid-cols-[41.4%_58.6%]">

        {/* Left Section */}

        <section
          className="hidden flex-col justify-between
            bg-brand px-12 py-14 text-white lg:flex xl:px-16"
        >
          <Link
            href="/"
            className="flex w-fit items-center gap-3 text-2xl font-bold"
          >
            <span className="text-3xl">✚</span>
            MediSlot
          </Link>

          <div>
            <h1 className="text-5xl font-bold leading-tight xl:text-6xl">
              Your health,
              <br />
              your time.
            </h1>

            <div
              className="mt-12 flex items-center gap-4
                rounded-xl border border-white/20
                bg-white/10 p-5"
            >
              <span
                className="flex h-12 w-12 shrink-0 items-center
                  justify-center rounded-full bg-white/15 text-2xl"
                aria-hidden="true"
              >
                ♥
              </span>

              <div>
                <h2 className="text-sm font-semibold">
                  Care that fits your life
                </h2>

                <p className="mt-1 text-xs text-white/80">
                  Appointments made simple and secure
                </p>
              </div>
            </div>
          </div>

          <p className="text-sm text-white/80">
            A healthier tomorrow starts today.
          </p>
        </section>

        {/* Right Section */}

        <section className="flex min-h-screen flex-col px-6 py-8 sm:px-12">
          <div className="flex justify-center">
            <Link
              href="/"
              className="flex items-center gap-2
                text-xl font-bold text-heading"
            >
              <span className="text-2xl text-accent">✚</span>
              MediSlot
            </Link>
          </div>

          <div className="flex flex-1 items-center justify-center py-12">
            <div className="w-full max-w-xl">

              <div className="mb-8">
                <h1 className="text-3xl font-bold text-heading">
                  Welcome back
                </h1>

                <p className="mt-2 text-sm text-muted">
                  Sign in to continue to your MediSlot account.
                </p>
              </div>

              <LoginForm />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}