import AuthCard from "@/custom_components/AuthCard";
import ResetPasswordForm from "@/custom_components/ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <AuthCard
      title="Reset Password"
      description="Create a new secure password for your MediSlot account using your reset code."
    >
      <ResetPasswordForm />
    </AuthCard>
  );
}
