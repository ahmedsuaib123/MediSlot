"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import FormInput from "@/custom_components/FormInput";
import ConfirmDialog from "@/custom_components/ConfirmDialog";
import DoctorProfessionalEditor from "@/custom_components/DoctorProfessionalEditor";
import useFormReady from "@/custom_components/useFormReady";
import {
    updateAccount,
    updatePatient,
    uploadPicture,
    deletePicture,
    deactivateAccount
} from "@/services/profile";
import { getApiError } from "@/services/auth";
import type {
    ProfileResponse,
    AccountUpdate,
    PatientUpdate
} from "@/types/profile";
import {
    accountSchema,
    patientProfileSchema,
    pictureSchema,
    getFieldErrors
} from "@/validations/form.schema";

type ProfileEditorProps = {
    data: ProfileResponse;
};

type Operation = "account" | "patient" | "upload" | "delete" | "deactivate";
type AccountErrors = Partial<Record<keyof AccountUpdate, string>>;
type PatientErrors = Partial<Record<keyof PatientUpdate, string>>;

export default function ProfileEditor({ data }: ProfileEditorProps) {
    const router = useRouter();
    const ready = useFormReady();
    const { account, profile } = data;

    const isAdmin = account.role === "ADMIN";

    const patient = account.role === "PATIENT" && profile && "patientid" in profile
        ? profile : null;

    const doctor = account.role === "DOCTOR" && profile && "doctorid" in profile
        ? profile : null;

    const [contact, setContact] = useState(account.contact);
    const [address, setAddress] = useState(patient?.address ?? "");
    const [emergencyContact, setEmergencyContact] = useState(patient?.emergencyContact ?? "");
    const [file, setFile] = useState<File | null>(null);
    const [hasPicture, setHasPicture] = useState(Boolean(account.profilePicture));
    const [version, setVersion] = useState(0);
    const [failedVersion, setFailedVersion] = useState<number | null>(null);
    const [busy, setBusy] = useState<Operation | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deactivateOpen, setDeactivateOpen] = useState(false);
    const [deactivated, setDeactivated] = useState(false);
    const [accountErrors, setAccountErrors] = useState<AccountErrors>({});
    const [patientErrors, setPatientErrors] = useState<PatientErrors>({});
    const [pictureError, setPictureError] = useState("");

    const [feedback, setFeedback] = useState<{
        section: Operation;
        message: string;
        error: boolean;
    } | null>(null);

    const lock = useRef(false);
    const fileInput = useRef<HTMLInputElement>(null);

    const initials = account.fullname
        .trim()
        .split(/\s+/)
        .map(word => word.charAt(0))
        .join("")
        .slice(0, 3)
        .toUpperCase();

    // Redirect After Account Deactivation
    useEffect(() => {
        if (!deactivated) return;

        const timer = window.setTimeout(() => {
            window.location.replace("/login");
        }, 1500);

        return () => window.clearTimeout(timer);
    }, [deactivated]);

    // Common API Handler
    async function run(
        section: Operation,
        action: () => Promise<unknown>,
        message: string
    ) {
        if (isAdmin || !ready || lock.current) return;

        lock.current = true;
        setBusy(section);
        setFeedback(null);

        try {
            await action();

            setFeedback({
                section,
                message,
                error: false
            });

            router.refresh();
        } catch (error) {
            setFeedback({
                section,
                message: getApiError(error),
                error: true
            });
        } finally {
            lock.current = false;
            setBusy(null);
        }
    }

    // Update Personal Information
    function saveAccount(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (isAdmin || !ready || lock.current) return;

        setFeedback(null);
        setAccountErrors({});

        const values = { contact };
        const validation = accountSchema.safeParse(values);

        if (!validation.success) {
            setAccountErrors(
                getFieldErrors<keyof AccountUpdate>(accountSchema, values)
            );
            return;
        }

        void run(
            "account",
            () => updateAccount(validation.data),
            "Personal information updated successfully."
        );
    }

    // Update Patient Information
    function savePatient(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!patient || !ready || lock.current) return;

        setFeedback(null);
        setPatientErrors({});

        const values = { address, emergencyContact };
        const validation = patientProfileSchema.safeParse(values);

        if (!validation.success) {
            setPatientErrors(
                getFieldErrors<keyof PatientUpdate>(patientProfileSchema, values)
            );
            return;
        }

        void run(
            "patient",
            () => updatePatient(validation.data),
            "Patient information updated successfully."
        );
    }

    // Validate Selected Picture
    function selectPicture(selected: File | null) {
        if (isAdmin) return;

        setPictureError("");
        setFeedback(null);

        if (!selected) {
            setFile(null);
            return;
        }

        const validation = pictureSchema.safeParse(selected);

        if (!validation.success) {
            setPictureError(validation.error.issues[0].message);
            setFile(null);

            if (fileInput.current) {
                fileInput.current.value = "";
            }
            return;
        }

        setFile(validation.data);
    }

    // Upload Profile Picture
    function handleUpload(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (isAdmin || !ready || lock.current) return;

        setPictureError("");
        const validation = pictureSchema.safeParse(file);

        if (!validation.success) {
            setPictureError(
                file ? validation.error.issues[0].message : "Choose an image."
            );
            return;
        }

        void run(
            "upload",
            async () => {
                await uploadPicture(validation.data);
                setHasPicture(true);
                setVersion(v => v + 1);
                setFile(null);

                if (fileInput.current) {
                    fileInput.current.value = "";
                }
            },
            "Profile picture uploaded successfully."
        );
    }

    // Delete Profile Picture
    async function handleDelete() {
        if (isAdmin || !ready || lock.current) return;

        await run(
            "delete",
            async () => {
                await deletePicture();
                setHasPicture(false);
                setVersion(v => v + 1);
            },
            "Profile picture deleted successfully."
        );

        setDeleteOpen(false);
    }

    // Deactivate Patient Account
    async function handleDeactivate() {
        if (!ready || lock.current || account.role !== "PATIENT") {
            return;
        }

        lock.current = true;
        setBusy("deactivate");
        setFeedback(null);

        try {
            await deactivateAccount();
            setDeactivateOpen(false);
            setDeactivated(true);
        } catch (error) {
            setFeedback({
                section: "deactivate",
                message: getApiError(error),
                error: true
            });
        } finally {
            lock.current = false;
            setBusy(null);
            setDeactivateOpen(false);
        }
    }

    // Success and Error Feedback
    function feedbackFor(...sections: Operation[]) {
        return feedback && sections.includes(feedback.section) ? (
            <p
                role={feedback.error ? "alert" : "status"}
                className={`mt-4 rounded-lg p-3 text-sm ${
                    feedback.error
                        ? "bg-red-50 text-red-700"
                        : "bg-green-50 text-green-800"
                }`}
            >
                {feedback.message}
            </p>
        ) : null;
    }

    const disabled = !ready || busy !== null;

    // Deactivation Success
    if (deactivated) {
        return (
            <main className="mx-auto max-w-xl px-5 py-12">
                <section
                    role="status"
                    className="rounded-2xl border border-line bg-surface p-8 text-center"
                >
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-hero text-2xl text-teal-700">
                        ✓
                    </div>

                    <h1 className="mt-5 text-2xl font-bold text-heading">
                        Account deactivated
                    </h1>

                    <p className="mt-3 text-sm text-muted">
                        Your account has been deactivated successfully. Redirecting to login...
                    </p>
                </section>
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-[1000px] px-5 pb-12 sm:px-8">
            {/* Page Heading */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-3xl font-bold text-heading">
                        My Profile
                    </h1>

                    <p className="mt-2 text-sm text-muted">
                        {isAdmin
                            ? "View your administrator account information."
                            : "Manage your personal and account information."}
                    </p>
                </div>

                <Link href="/account" className="btn-secondary">
                    Back to Account
                </Link>
            </div>

            {/* Profile Picture */}
            <section className="mt-6 rounded-2xl border border-line bg-surface p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-6">
                    <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-hero text-3xl font-bold text-brand">
                        {hasPicture && failedVersion !== version ? (
                            <Image
                                src={`/api/profile/picture?v=${version}`}
                                alt={`Profile picture of ${account.fullname}`}
                                width={96}
                                height={96}
                                unoptimized
                                className="h-full w-full object-cover"
                                onError={() => setFailedVersion(version)}
                            />
                        ) : initials}
                    </div>

                    <div>
                        <h2 className="text-2xl font-bold text-heading">
                            {account.fullname}
                        </h2>

                        <p className="mt-2 break-all text-sm text-muted">
                            {account.email}
                        </p>

                        <p className="mt-2 text-sm font-semibold text-teal-700">
                            {account.isEmailVerified
                                ? "Email Verified"
                                : "Email Not Verified"}
                        </p>
                    </div>
                </div>

                {/* Doctor and Patient Picture Management */}
                {!isAdmin && (
                    <form
                        method="post"
                        onSubmit={handleUpload}
                        className="mt-6 border-t border-line pt-5"
                    >
                        <label htmlFor="picture" className="block text-sm font-semibold text-heading">
                            Profile picture
                        </label>

                        <input
                            id="picture"
                            ref={fileInput}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={disabled}
                            aria-invalid={Boolean(pictureError)}
                            aria-describedby={pictureError
                                ? "picture-error picture-hint"
                                : "picture-hint"}
                            onChange={event => selectPicture(
                                event.target.files?.[0] ?? null
                            )}
                            className={`mt-3 block w-full rounded-lg border bg-page p-3 text-sm ${
                                pictureError ? "border-red-500" : "border-line"
                            }`}
                        />

                        {pictureError && (
                            <p id="picture-error" role="alert" className="mt-2 text-xs text-red-600">
                                {pictureError}
                            </p>
                        )}

                        <p id="picture-hint" className="mt-2 text-xs text-muted">
                            JPG, PNG or WebP. Maximum 2 MB.
                        </p>

                        <div className="mt-4 flex flex-wrap gap-3">
                            <button
                                type="submit"
                                disabled={disabled || !file}
                                className="btn-primary"
                            >
                                {busy === "upload"
                                    ? "Uploading..."
                                    : hasPicture
                                        ? "Replace picture"
                                        : "Upload picture"}
                            </button>

                            {hasPicture && (
                                <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => setDeleteOpen(true)}
                                    className="min-h-11 rounded-lg border border-red-300 px-5 text-sm font-semibold text-red-700"
                                >
                                    {busy === "delete"
                                        ? "Deleting..."
                                        : "Delete picture"}
                                </button>
                            )}
                        </div>

                        {feedbackFor("upload", "delete")}
                    </form>
                )}
            </section>

            {/* Personal Information */}
            <section className="mt-6 rounded-2xl border border-line bg-surface p-6 sm:p-8">
                <h2 className="text-xl font-bold text-heading">
                    Personal Information
                </h2>

                {isAdmin && (
                    <p className="mt-2 text-sm text-muted">
                        Administrator profile information is read-only.
                    </p>
                )}

                <form
                    method="post"
                    noValidate
                    onSubmit={saveAccount}
                    className="mt-6"
                >
                    <div className="grid gap-5 sm:grid-cols-2">
                        <FormInput
                            id="fullname"
                            label="Full Name"
                            value={account.fullname}
                            readOnly
                        />

                        <FormInput
                            id="contact"
                            label="Contact Number"
                            type="tel"
                            value={isAdmin ? account.contact : contact}
                            maxLength={20}
                            readOnly={isAdmin}
                            disabled={!isAdmin && disabled}
                            error={isAdmin ? undefined : accountErrors.contact}
                            onChange={isAdmin ? undefined : event => {
                                setContact(event.target.value);
                                setAccountErrors(previous => ({
                                    ...previous,
                                    contact: undefined
                                }));
                            }}
                        />

                        <FormInput
                            id="email"
                            label="Email Address"
                            value={account.email}
                            readOnly
                        />

                        <FormInput
                            id="age"
                            label="Age"
                            value={account.age ?? ""}
                            readOnly
                        />

                        <FormInput
                            id="gender"
                            label="Gender"
                            value={account.gender ?? ""}
                            readOnly
                        />

                        <FormInput
                            id="blood"
                            label="Blood Group"
                            value={patient?.bloodGroup ?? account.bloodgroup ?? ""}
                            readOnly
                        />

                        <FormInput
                            id="role"
                            label="Account Role"
                            value={account.role}
                            readOnly
                        />
                    </div>

                    {!isAdmin && (
                        <>
                            <button
                                type="submit"
                                disabled={disabled}
                                className="btn-primary mt-6"
                            >
                                {busy === "account"
                                    ? "Saving..."
                                    : "Save personal information"}
                            </button>

                            {feedbackFor("account")}
                        </>
                    )}
                </form>
            </section>

            {/* Patient Information */}
            {patient && (
                <section className="mt-6 rounded-2xl border border-line bg-surface p-6 sm:p-8">
                    <h2 className="text-xl font-bold text-heading">
                        Patient Information
                    </h2>

                    <form
                        method="post"
                        noValidate
                        onSubmit={savePatient}
                        className="mt-6 space-y-5"
                    >
                        <div className="grid gap-5 sm:grid-cols-2">
                            <FormInput
                                id="patientid"
                                label="Patient ID"
                                value={patient.patientid}
                                readOnly
                            />

                            <FormInput
                                id="emergency"
                                label="Emergency Contact"
                                type="tel"
                                maxLength={20}
                                value={emergencyContact}
                                disabled={disabled}
                                error={patientErrors.emergencyContact}
                                onChange={event => {
                                    setEmergencyContact(event.target.value);
                                    setPatientErrors(previous => ({
                                        ...previous,
                                        emergencyContact: undefined
                                    }));
                                }}
                            />
                        </div>

                        <div>
                            <label htmlFor="address" className="mb-2 block text-sm font-semibold text-heading">
                                Address
                            </label>

                            <textarea
                                id="address"
                                rows={3}
                                maxLength={1000}
                                value={address}
                                disabled={disabled}
                                aria-invalid={Boolean(patientErrors.address)}
                                aria-describedby={patientErrors.address ? "address-error" : undefined}
                                onChange={event => {
                                    setAddress(event.target.value);
                                    setPatientErrors(previous => ({
                                        ...previous,
                                        address: undefined
                                    }));
                                }}
                                className={`w-full rounded-lg border bg-surface p-4 text-sm ${
                                    patientErrors.address
                                        ? "border-red-500"
                                        : "border-line"
                                }`}
                            />

                            {patientErrors.address && (
                                <p id="address-error" role="alert" className="mt-1.5 text-xs text-red-600">
                                    {patientErrors.address}
                                </p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={disabled}
                            className="btn-primary"
                        >
                            {busy === "patient"
                                ? "Saving..."
                                : "Save patient information"}
                        </button>

                        {feedbackFor("patient")}
                    </form>
                </section>
            )}

            {account.role === "PATIENT" && !patient && (
                <section className="mt-6 rounded-2xl border border-line bg-surface p-6">
                    <p role="alert" className="text-sm text-muted">
                        Your patient profile is unavailable. Please contact support.
                    </p>
                </section>
            )}

            {/* Doctor Information */}
            {doctor && (
                <DoctorProfessionalEditor
                    doctor={doctor}
                    disabled={disabled}
                />
            )}

            {/* Account Security */}
            <section className="mt-6 rounded-2xl border border-line bg-surface p-6 sm:p-8">
                <h2 className="text-xl font-bold text-heading">
                    Account Security
                </h2>

                <p className="mt-2 text-sm text-muted">
                    Change your password using an OTP sent to your registered email.
                </p>

                <Link href="/forgot-password" className="btn-secondary mt-5">
                    Change password via email
                </Link>
            </section>

            {/* Patient Account Deactivation */}
            {account.role === "PATIENT" && account.isActive && (
                <section className="mt-6 rounded-2xl border border-red-200 bg-surface p-6 sm:p-8">
                    <h2 className="text-xl font-bold text-red-700">
                        Deactivate Account
                    </h2>

                    <p className="mt-2 text-sm text-muted">
                        Deactivating your account will prevent you from signing in.
                        Contact the administrator to reactivate your account.
                        Existing appointments will not be cancelled automatically.
                    </p>

                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() => setDeactivateOpen(true)}
                        className="mx-auto mt-5 block min-h-11 rounded-lg border border-red-300 px-5 text-sm font-semibold text-red-700 disabled:opacity-50"
                    >
                        Deactivate account
                    </button>

                    {feedbackFor("deactivate")}
                </section>
            )}

            {/* Delete Picture Confirmation */}
            {!isAdmin && (
                <ConfirmDialog
                    open={deleteOpen}
                    title="Delete profile picture?"
                    description="Are you sure you want to remove your profile picture?"
                    confirmLabel="Delete picture"
                    cancelLabel="Keep picture"
                    loadingLabel="Deleting..."
                    loading={busy === "delete"}
                    onConfirm={() => void handleDelete()}
                    onClose={() => {
                        if (!lock.current) setDeleteOpen(false);
                    }}
                />
            )}

            {/* Account Deactivation Confirmation */}
            {patient && (
                <ConfirmDialog
                    open={deactivateOpen}
                    title="Deactivate account?"
                    description="You will be signed out and will need administrator assistance to reactivate your account."
                    confirmLabel="Deactivate account"
                    cancelLabel="Keep account"
                    loadingLabel="Deactivating..."
                    loading={busy === "deactivate"}
                    onConfirm={() => void handleDeactivate()}
                    onClose={() => {
                        if (!lock.current) setDeactivateOpen(false);
                    }}
                />
            )}
        </main>
    );
}