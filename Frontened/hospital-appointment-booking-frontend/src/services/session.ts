import "server-only";

import axios from "axios";
import { cache } from "react";
import { cookies } from "next/headers";

import type {
    Account,
    AuthMeResponse
} from "@/types/auth";


export const backend = axios.create({

    baseURL: process.env.API_URL || "http://localhost:3000",

    timeout: 15000,

    maxRedirects: 0
});


export const getSession = cache(async () => {

    const token = (await cookies())
        .get("medislot_session")?.value;

    if (!token) return null;

    try {

        const response = await backend.get<AuthMeResponse>(
            "/auth/me",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const user = response.data.account;

        if (!user.isActive || !user.isEmailVerified) {
            return null;
        }

        const account: Account = {

            userid: user.userid,
            fullname: user.fullname,
            email: user.email,
            role: user.role,
            isActive: user.isActive,
            isEmailVerified: user.isEmailVerified
        };

        return { account, token };

    } catch (error) {

        if (
            axios.isAxiosError(error) &&
            error.response?.status === 401
        ) {

            return null;
        }

        throw error;
    }
});