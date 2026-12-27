import Link from "next/link";
import type { ReactNode } from "react";

type AuthCardProps = {
    title: string;
    description: string;
    children: ReactNode;
};

export default function AuthCard(
    { title, description, children }: AuthCardProps
) {

    return (

        <main className="min-h-dvh bg-page
                         flex flex-col px-5 sm:px-12 py-8">


            <Link
                href="/"
                className="flex items-center gap-3 w-fit"
            >

                <span className="text-accent text-2xl font-bold">
                    ✚
                </span>

                <span className="text-heading text-xl font-bold">
                    MediSlot
                </span>

            </Link>


            <div className="flex-1 flex items-center
                            justify-center py-10">

                <section
                    className="w-full max-w-[500px]
                               bg-surface border border-line
                               rounded-[20px] p-6 sm:p-9"
                >

                    <h1 className="text-heading font-bold text-2xl">
                        {title}
                    </h1>

                    <p className="text-muted text-sm mt-2">
                        {description}
                    </p>

                    <div className="mt-6">
                        {children}
                    </div>

                </section>

            </div>

        </main>

    );
}