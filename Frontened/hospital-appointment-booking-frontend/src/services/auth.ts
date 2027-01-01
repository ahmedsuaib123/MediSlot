import axios from "axios";
import type {
    Account,
    AuthMeResponse,
    MessageResponse,
    RegisterPayload,
    DoctorRegisterPayload,
    VerifyEmailData,
    ResetPasswordData
} from "@/types/auth";

const api = axios.create({
    baseURL: "/api/auth",
    timeout: 45000
});

// Login
export async function login(
    email: string,
    password: string,
    rememberMe: boolean
) {
    const response = await api.post<{ account: Account }>(
        "/login",
        {
            email,
            password,
            rememberMe
        }
    );

    return response.data;
}

// Register Patient
export async function register(data: RegisterPayload) {
    const response = await api.post<MessageResponse>(
        "/register",
        data
    );

    return response.data;
}

// Register Doctor
export async function registerDoctor(data: DoctorRegisterPayload) {
    const response = await api.post<MessageResponse>(
        "/register-doctor",
        data
    );

    return response.data;
}

// Verify Email
export async function verifyEmail(data: VerifyEmailData) {
    const response = await api.post<MessageResponse>(
        "/verify-email",
        data
    );

    return response.data;
}

// Resend Verification OTP
export async function resendOtp(email: string) {
    const response = await api.post<MessageResponse>(
        "/resend-otp",
        { email }
    );

    return response.data;
}

// Forgot Password
export async function forgotPassword(email: string) {
    const response = await api.post<MessageResponse>(
        "/forgot-password",
        { email }
    );

    return response.data;
}

// Reset Password
export async function resetPassword(data: ResetPasswordData) {
    const response = await api.post<MessageResponse>(
        "/reset-password",
        data
    );

    return response.data;
}

// Current User
export async function getMe() {
    const response = await api.get<AuthMeResponse>(
        "/me"
    );

    return response.data;
}

// Logout
export async function logout() {
    const response = await api.post<MessageResponse>(
        "/logout",
        {}
    );

    return response.data;
}

// API Error Message
export function getApiError(error: unknown): string {
    if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message;

        if (Array.isArray(message)) {
            return message.join("\n");
        }

        if (typeof message === "string") {
            return message;
        }

        if (!error.response) {
            return "Unable to connect to the server.";
        }
    }

    return "Something went wrong. Please try again.";
}

// Email Validation
export function isValidEmail(email: string): boolean {
    const value = email.trim();

    return (
        value.length <= 150 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
    );
}