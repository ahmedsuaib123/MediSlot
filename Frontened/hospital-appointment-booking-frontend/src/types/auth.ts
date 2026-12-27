export type Role = "ADMIN" | "DOCTOR" | "PATIENT";

export type LoginFormData = {
    email: string;
    password: string;
};

export type RegisterFormData = {
    fullName: string;
    email: string;
    contact: string;
    password: string;
    age: string;
    gender: string;
    bloodGroup: string;
    address: string;
    emergencyContact: string;
};

export type RegisterPayload = Omit<RegisterFormData, "age"> & {
    age: number;
};

export type Account = {
    userid: number;
    fullname: string;
    email: string;
    role: Role;
    isActive: boolean;
    isEmailVerified: boolean;
};

export type AuthMeResponse = {
    account: Account;
    profile: unknown;
};

export type VerifyEmailData = {
    email: string;
    otp: string;
};

export type ResetPasswordData = {
    email: string;
    otp: string;
    newPassword: string;
};

export type MessageResponse = {
    message: string;
};