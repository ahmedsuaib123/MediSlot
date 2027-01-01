"use client";

import { useEffect, useId, useRef } from "react";

type ConfirmDialogProps = {
    open: boolean;
    title: string;
    description: string;
    confirmLabel?: string;
    cancelLabel?: string;
    loadingLabel?: string;
    loading?: boolean;
    onConfirm: () => void;
    onClose: () => void;
};

export default function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    loadingLabel = "Processing...",
    loading = false,
    onConfirm,
    onClose
}: ConfirmDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const cancelRef = useRef<HTMLButtonElement>(null);
    const titleId = useId();
    const descriptionId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) return;

        if (open && !dialog.open) {
            dialog.showModal();
            cancelRef.current?.focus();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            onCancel={event => {
                event.preventDefault();
                if (!loading) onClose();
            }}
            className="fixed inset-0 m-auto max-h-[90dvh] w-[90vw] max-w-md overflow-y-auto rounded-2xl border border-line bg-surface p-6 text-heading shadow-xl backdrop:bg-black/50"
        >
            <div aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                <span className="text-2xl font-bold">!</span>
            </div>

            <h2 id={titleId} className="mt-4 text-xl font-bold text-heading">
                {title}
            </h2>

            <p id={descriptionId} className="mt-3 text-sm leading-relaxed text-muted">
                {description}
            </p>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                    ref={cancelRef}
                    type="button"
                    disabled={loading}
                    onClick={onClose}
                    className="btn-secondary"
                >
                    {cancelLabel}
                </button>

                <button
                    type="button"
                    disabled={loading}
                    onClick={onConfirm}
                    className="btn-primary disabled:opacity-60"
                >
                    {loading ? loadingLabel : confirmLabel}
                </button>
            </div>
        </dialog>
    );
}