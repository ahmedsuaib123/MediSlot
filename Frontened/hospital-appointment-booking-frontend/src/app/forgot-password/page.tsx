import AuthCard from "@/custom_components/AuthCard";
import ForgotPasswordForm from "@/custom_components/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Forgot Password"
      description="Enter your registered email to receive a password reset code."
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}