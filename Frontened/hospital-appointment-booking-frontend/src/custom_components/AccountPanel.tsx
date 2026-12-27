"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";

import type { Account } from "@/types/auth";

import {
  getMe,
  logout,
  getApiError,
} from "@/services/auth";

export default function AccountPanel() {
  const [account, setAccount] = useState<Account | null>(
    null,
  );

  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  // Fetch authenticated account

  useEffect(() => {
    let active = true;

    async function loadAccount() {
      try {
        const response = await getMe();

        if (active) {
          setAccount(response.account);
        }
      } catch (error: unknown) {
        if (!active) return;

        // Unauthorized user

        if (
          axios.isAxiosError(error) &&
          error.response?.status === 401
        ) {
          window.location.replace("/login");
          return;
        }

        setError(getApiError(error));
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAccount();

    return () => {
      active = false;
    };
  }, []);

  // Logout API

  async function handleLogout() {
    if (loggingOut) return;

    try {
      setLoggingOut(true);
      setError("");

      await logout();

      // Reload login page with fresh state

      window.location.replace("/login");
    } catch (error: unknown) {
      setError(getApiError(error));
      setLoggingOut(false);
    }
  }

  // Loading state

  if (loading) {
    return (
      <main className="min-h-dvh bg-page p-10">
        <p className="text-center text-muted">
          Loading account information...
        </p>
      </main>
    );
  }

  // Error state

  if (!account) {
    return (
      <main className="min-h-dvh bg-page p-10">
        <div className="text-center">
          <p role="alert" className="text-red-600">
            {error || "Account information is unavailable."}
          </p>

          <Link
            href="/login"
            className="btn-primary mt-5 inline-flex"
          >
            Back to Login
          </Link>
        </div>
      </main>
    );
  }

  // Authenticated account

  return (
    <main className="min-h-dvh bg-page p-6 sm:p-12">
      <section
        className="mx-auto max-w-[650px] rounded-[20px]
          border border-line bg-surface p-8"
      >
        {/* Authentication Status */}

        <p className="text-sm font-semibold text-teal-700">
          Authenticated successfully
        </p>

        {/* Welcome Message */}

        <h1 className="mt-3 text-2xl font-bold text-heading">
          Welcome, {account.fullname}
        </h1>

        {/* Account Information */}

        <div className="mt-6 space-y-4 text-sm text-ink">
          <p>
            User ID: {account.userid}
          </p>

          <p>
            Email: {account.email}
          </p>

          <p>
            Role: {account.role}
          </p>

          <p>
            Active: {account.isActive ? "Yes" : "No"}
          </p>

          <p>
            Email Verified:{" "}
            {account.isEmailVerified ? "Yes" : "No"}
          </p>
        </div>

        {/* Logout Error Message */}

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-200
              bg-red-50 p-4 text-sm text-red-700"
          >
            <p className="font-semibold">
              Request Failed
            </p>

            <p className="mt-1">
              {error}
            </p>
          </div>
        )}

        {/* Navigation Buttons */}

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="btn-secondary"
          >
            Home
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="btn-primary
              disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      </section>
    </main>
  );
}