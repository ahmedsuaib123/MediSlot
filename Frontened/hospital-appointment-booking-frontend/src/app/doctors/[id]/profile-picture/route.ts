import axios from "axios";

import {
  getDoctorProfilePicture,
} from "@/services/doctors";

type RouteProps = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: Request,
  { params }: RouteProps,
) {
  const { id } = await params;

  const doctorId = Number(id);

  // Validate Doctor ID

  if (
    !/^[1-9]\d*$/.test(id) ||
    !Number.isSafeInteger(doctorId)
  ) {
    return new Response(null, {
      status: 400,
    });
  }

  try {
    const response = await getDoctorProfilePicture(
      doctorId,
    );

    const contentType = response.headers["content-type"];

    // Validate Image Type

    if (
      typeof contentType !== "string" ||
      !["image/jpeg", "image/png", "image/webp"].includes(
        contentType,
      )
    ) {
      return new Response(null, {
        status: 502,
      });
    }

    return new Response(
      new Uint8Array(response.data),
      {
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );

  } catch (error) {
    const status =
      axios.isAxiosError(error) &&
      error.response?.status === 404
        ? 404
        : 502;

    return new Response(null, {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  }
}