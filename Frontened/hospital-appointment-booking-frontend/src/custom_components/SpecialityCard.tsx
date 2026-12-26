import Link from "next/link";

type SpecialityCardProps = {
    name: string;
};

export default function SpecialityCard(
    { name }: SpecialityCardProps
) {

    return (
        <Link
            href={`/doctors?specialization=${encodeURIComponent(name)}`}
            className="min-h-[94px] rounded-[14px]
                       border border-line bg-surface p-[18px]
                       hover:border-brand hover:shadow-sm"
        >

            <span
                aria-hidden="true"
                className="text-accent text-2xl"
            >
                +
            </span>

            <h3 className="mt-2 text-sm font-semibold text-ink">
                {name}
            </h3>

        </Link>
    );
}