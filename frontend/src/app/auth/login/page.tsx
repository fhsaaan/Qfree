"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useUserStore } from "@/store/user";
import { useCircuitStore } from "@/store/circuit";
import { fetchCurrentUser, loginUser, setAuthToken } from "@/lib/api";
import { InlineAlert } from "@/components/ui/Feedback";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [portalChoice, setPortalChoice] = useState<"student" | "instructor">("student");
  const { setRole, hydrateFromBackend } = useUserStore();
  const { hydrateCircuitsFromBackend } = useCircuitStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg("Enter both your email address and password.");
      return;
    }

    setIsLoading(true);
    try {
      const tokenRes = await loginUser(email.trim(), password);
      setAuthToken(tokenRes.access_token);

      const user = await fetchCurrentUser();
      setRole(user.role);
      await Promise.all([hydrateFromBackend(), hydrateCircuitsFromBackend()]);

      if (user.role === "instructor" || user.role === "admin") {
        router.push("/dashboard/instructor");
      } else {
        router.push("/dashboard");
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Sign in failed. Verify your email, password, and server connection."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-[#E6E9EC] text-[#0D1B2A] p-4">
      <div className="w-full max-w-md bg-white rounded-xl border border-[#D5DBE1] p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <Link href="/" className="text-lg font-bold tracking-tight text-[#0D1B2A]">
            qFREE
          </Link>
          <h1 className="text-2xl font-bold text-[#0D1B2A] mt-3">Sign in to your account</h1>
          <p className="text-sm text-[#475569] mt-1">
            {portalChoice === "instructor"
              ? "Access your cohort progress and analytics workspace."
              : "Sync your lesson progress and saved quantum circuits."}
          </p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#E6E9EC] mb-5" role="group" aria-label="Account portal">
          <button
            type="button"
            onClick={() => setPortalChoice("student")}
            aria-pressed={portalChoice === "student"}
            className={`py-2 text-sm font-semibold rounded-md transition-colors ${
              portalChoice === "student"
                ? "bg-white text-[#0D1B2A] shadow-xs"
                : "text-[#475569] hover:text-[#0D1B2A]"
            }`}
          >
            Student
          </button>
          <button
            type="button"
            onClick={() => setPortalChoice("instructor")}
            aria-pressed={portalChoice === "instructor"}
            className={`py-2 text-sm font-semibold rounded-md transition-colors ${
              portalChoice === "instructor"
                ? "bg-white text-[#0D1B2A] shadow-xs"
                : "text-[#475569] hover:text-[#0D1B2A]"
            }`}
          >
            Instructor
          </button>
        </div>

        {errorMsg && (
          <InlineAlert
            tone="error"
            title="Could not sign in"
            message={errorMsg}
            onDismiss={() => setErrorMsg(null)}
            className="mb-5"
          />
        )}

        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-email" className="text-sm font-medium text-[#0D1B2A]">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={
                portalChoice === "instructor" ? "prof.name@university.edu" : "learner@university.edu"
              }
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D5DBE1] bg-white text-[#0D1B2A] text-sm placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-password" className="text-sm font-medium text-[#0D1B2A]">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-[#D5DBE1] bg-white text-[#0D1B2A] text-sm placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#475569] hover:text-[#0D1B2A]"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="mt-2 w-full py-2.5 px-4 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{isLoading ? "Signing in..." : "Sign in"}</span>
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E6E9EC] flex flex-col gap-2 text-center text-sm text-[#475569]">
          <p>
            New to qFREE?{" "}
            <Link href="/auth/register" className="font-semibold text-[#1A73E8] hover:underline">
              Create an account
            </Link>
          </p>
          <p>
            <Link href="/dashboard" className="text-xs font-medium text-[#475569] hover:text-[#0D1B2A] hover:underline">
              Continue as guest without signing in →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
