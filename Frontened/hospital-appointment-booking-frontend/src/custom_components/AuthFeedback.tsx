type AuthFeedbackProps = {
  type: "success" | "error";
  title: string;
  message: string;
};

export default function AuthFeedback({
  type,
  title,
  message,
}: AuthFeedbackProps) {
  const isSuccess = type === "success";

  return (
    <div
      role={isSuccess ? "status" : "alert"}
      className={`rounded-xl border p-4 text-sm
        ${
          isSuccess
            ? "border-green-200 bg-green-50 text-green-700"
            : "border-red-200 bg-red-50 text-red-700"
        }`}
    >
      <p className="font-bold">
        {title}
      </p>

      <p className="mt-1 whitespace-pre-line leading-relaxed">
        {message}
      </p>
    </div>
  );
}