import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, KeyRound } from "lucide-react";
import { authApi } from "../../api/services";
import { getErrorMessage } from "../../api/client";
import { AlertBanner, Button, Input } from "../../components/common/UI";
import AuthShowcaseLayout from "../../components/layout/AuthShowcaseLayout";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const data = await authApi.forgotPassword({ email: email.trim() });
      setResult(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShowcaseLayout
      title="Forgot password"
      subtitle="Enter your email address to generate a secure reset token."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AlertBanner message={error} onDismiss={() => setError("")} />
        {result && <AlertBanner type="success" message={result.message} />}

        {result?.resetToken && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3.5 text-xs text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200">
            <p className="font-semibold">Development Reset Token:</p>
            <p className="mt-1 break-all font-mono">{result.resetToken}</p>
            <Link
              to={`/reset-password?token=${result.resetToken}`}
              className="mt-2 inline-block font-semibold underline"
            >
              Continue to Reset Password →
            </Link>
          </div>
        )}

        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <Button type="submit" loading={loading} className="w-full" size="lg">
          <KeyRound className="h-4 w-4" />
          Request Password Reset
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
