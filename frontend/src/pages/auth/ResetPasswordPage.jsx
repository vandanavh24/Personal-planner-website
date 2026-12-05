import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { authApi } from "../../api/services";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../api/client";
import { AlertBanner, Button, Input } from "../../components/common/UI";
import AuthShowcaseLayout from "../../components/layout/AuthShowcaseLayout";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  const [token, setToken] = useState(searchParams.get("token") || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const data = await authApi.resetPassword({ token: token.trim(), password });
      localStorage.setItem("planner_token", data.token);
      await refreshUser();
      navigate("/dashboard");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShowcaseLayout
      title="Reset your password"
      subtitle="Enter your reset token and choose a strong new password."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AlertBanner message={error} onDismiss={() => setError("")} />

        <Input
          label="Reset token"
          type="text"
          placeholder="Paste your reset token"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          required
        />

        <Input
          label="New password"
          type="password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <Input
          label="Confirm new password"
          type="password"
          placeholder="Repeat new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />

        <Button type="submit" loading={loading} className="w-full" size="lg">
          <ShieldCheck className="h-4 w-4" />
          Reset Password
        </Button>
      </form>

      <div className="mt-6 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to sign in
        </Link>
      </div>
    </AuthShowcaseLayout>
  );
}
