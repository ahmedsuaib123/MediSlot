"use client";

import { useState } from "react";
import Image from "next/image";

import type { Doctor } from "@/types/doctor";

type DoctorAvatarProps = {
  doctor: Doctor;
  size?: number;
};

export default function DoctorAvatar({
  doctor,
  size = 64,
}: DoctorAvatarProps) {
  const [failedSrc, setFailedSrc] =
    useState<string | null>(null);

  const src = doctor.profilePictureUrl
    ? `/api/doctors/${doctor.doctorid}/profile-picture`
    : null;

  // Generate doctor initials

  const initials = doctor.fullname
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .join("")
    .slice(0, 3);

  return (
    <div
      style={{
        width: size,
        height: size,
      }}
      className="flex shrink-0 items-center
        justify-center overflow-hidden rounded-full
        bg-hero font-bold text-brand"
    >
      {src && failedSrc !== src ? (
        <Image
          src={src}
          alt={`Profile picture of ${doctor.fullname}`}
          width={size}
          height={size}
          unoptimized
          className="h-full w-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span
          style={{
            fontSize: Math.max(14, size / 4),
          }}
        >
          {initials}
        </span>
      )}
    </div>
  );
}