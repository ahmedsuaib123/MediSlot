import type { ReactNode } from "react";

type InformationPageProps = {
    title: string;
    description: string;
    children: ReactNode;
};

export default function InformationPage({
    title,
    description,
    children
}: InformationPageProps) {
    return (
        <main className="mx-auto max-w-[1200px] px-5 pb-14 sm:px-8">

            <section className="rounded-2xl bg-hero px-6 py-12 text-center sm:px-12">
                <h1 className="text-3xl font-bold text-heading sm:text-4xl">
                    {title}
                </h1>

                <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-muted sm:text-base">
                    {description}
                </p>
            </section>

            <div className="mt-8">
                {children}
            </div>

        </main>
    );
}