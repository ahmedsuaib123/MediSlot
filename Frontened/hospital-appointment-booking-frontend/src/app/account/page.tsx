import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import AccountPanel from "@/custom_components/AccountPanel";

async function AccountContent() {
  const cookieStore = await cookies();

  const session = cookieStore.get("medislot_session");

  // Redirect unauthenticated user

  if (!session) {
    redirect("/login");
  }

  return <AccountPanel />;
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <p className="p-10 text-center text-muted">
          Loading account...
        </p>
      }
    >
      <AccountContent />
    </Suspense>
  );
}