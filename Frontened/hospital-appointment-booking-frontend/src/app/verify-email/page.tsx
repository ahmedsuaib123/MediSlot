import AuthCard from "@/custom_components/AuthCard";
import VerifyEmailForm from "@/custom_components/VerifyEmailForm";

export default function VerifyEmailPage() {
  return (
    <AuthCard
      title="Verify your email"
      description="Enter your registered email address and the 6-digit verification code."
    >
      <VerifyEmailForm />
    </AuthCard>
  );
}