import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import api from "@/lib/axios";

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("No verification token found.");
      return;
    }

    const verifyEmail = async () => {
      try {
        const res = await api.post("/v1/auth/verify-email", { token });
        setStatus("success");
        setMessage(res.data.detail || "Your email has been verified!");
      } catch (err: any) {
        setStatus("error");
        setMessage(
          err.response?.data?.detail || "Invalid or expired verification link."
        );
      }
    };

    verifyEmail();
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="w-full max-w-[400px] text-center space-y-4">
        {status === "loading" && (
          <div className="flex flex-col items-center">
            <Loader2 size={40} className="text-primary animate-spin mb-4" />
            <h2 className="text-2xl font-semibold">Verifying your email</h2>
            <p className="text-muted-foreground mt-2">Please wait...</p>
          </div>
        )}

        {status === "success" && (
          <div className="flex flex-col items-center">
            <CheckCircle2 size={48} className="text-green-500 mb-4" />
            <h2 className="text-2xl font-semibold">Verification Successful</h2>
            <p className="text-muted-foreground mt-2">{message}</p>
            <Link
              to="/login"
              className="mt-6 w-full h-11 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center hover:opacity-90 transition-opacity"
            >
              Continue to Login
            </Link>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col items-center">
            <XCircle size={48} className="text-destructive mb-4" />
            <h2 className="text-2xl font-semibold">Verification Failed</h2>
            <p className="text-muted-foreground mt-2">{message}</p>
            <Link
              to="/login"
              className="mt-6 font-medium text-primary hover:underline"
            >
              Back to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
