"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useUserStore } from "@/store/user";
import { useCircuitStore } from "@/store/circuit";
import { fetchCurrentUser, loginUser, registerUser, setAuthToken } from "@/lib/api";
import { InlineAlert } from "@/components/ui/Feedback";

export default function RegisterPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [researchFocus, setResearchFocus] = useState("Quantum Algorithms & Complexity");
  const [role, setRoleChoice] = useState<"student" | "instructor">("student");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { setRole, hydrateFromBackend } = useUserStore();
  const { hydrateCircuitsFromBackend } = useCircuitStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!firstName.trim() || !lastName.trim()) {
      setErrorMsg("Enter your first and last name.");
      return;
    }
    if (!email.trim()) {
      setErrorMsg("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters.");
      return;
    }

    setIsLoading(true);
    const displayName = `${firstName.trim()} ${lastName.trim()}`.trim();

    try {
      await registerUser({
        email: email.trim(),
        password,
        display_name: displayName,
        research_focus: researchFocus,
        role,
      });

      const tokenRes = await loginUser(email.trim(), password);
      setAuthToken(tokenRes.access_token);

      const me = await fetchCurrentUser();
      setRole(me.role);
      await Promise.all([hydrateFromBackend(), hydrateCircuitsFromBackend()]);

      router.push(me.role === "instructor" ? "/dashboard/instructor" : "/dashboard");
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Registration failed. Check your input and backend connection."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-[#E6E9EC] text-[#0D1B2A] p-4 py-8">
      <div className="w-full max-w-md bg-white rounded-xl border border-[#D5DBE1] p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <Link href="/" className="text-lg font-bold tracking-tight text-[#0D1B2A]">
            qFREE
          </Link>
          <h1 className="text-2xl font-bold text-[#0D1B2A] mt-3">Create an account</h1>
          <p className="text-sm text-[#475569] mt-1">
            Save your curriculum progress and quantum circuits across sessions.
          </p>
        </div>

        {/* Account Type */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#E6E9EC] mb-5" role="group" aria-label="Account role">
          <button
            type="button"
            onClick={() => setRoleChoice("student")}
            aria-pressed={role === "student"}
            className={`py-2 text-sm font-semibold rounded-md transition-colors ${
              role === "student"
                ? "bg-white text-[#0D1B2A] shadow-xs"
                : "text-[#475569] hover:text-[#0D1B2A]"
            }`}
          >
            Student
          </button>
          <button
            type="button"
            onClick={() => setRoleChoice("instructor")}
            aria-pressed={role === "instructor"}
            className={`py-2 text-sm font-semibold rounded-md transition-colors ${
              role === "instructor"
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
            title="Could not create account"
            message={errorMsg}
            onDismiss={() => setErrorMsg(null)}
            className="mb-5"
          />
        )}

        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-first" className="text-sm font-medium text-[#0D1B2A]">
                First name
              </label>
              <input
                id="reg-first"
                type="text"
                required
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Alex"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D5DBE1] bg-white text-[#0D1B2A] text-sm placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="reg-last" className="text-sm font-medium text-[#0D1B2A]">
                Last name
              </label>
              <input
                id="reg-last"
                type="text"
                required
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Vance"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D5DBE1] bg-white text-[#0D1B2A] text-sm placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="reg-email" className="text-sm font-medium text-[#0D1B2A]">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex.vance@university.edu"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D5DBE1] bg-white text-[#0D1B2A] text-sm placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="reg-password" className="text-sm font-medium text-[#0D1B2A]">
              Password
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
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

          <div className="flex flex-col gap-1.5">
            <label htmlFor="reg-focus" className="text-sm font-medium text-[#0D1B2A]">
              Focus area
            </label>
            <select
              id="reg-focus"
              value={researchFocus}
              onChange={(e) => setResearchFocus(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D5DBE1] bg-white text-[#0D1B2A] text-sm focus:border-[#1A73E8] focus:outline-none"
            >
              <option>Quantum Algorithms & Complexity</option>
              <option>Quantum Error Correction</option>
              <option>Quantum Machine Learning</option>
              <option>Quantum Chemistry & VQE</option>
              <option>General Exploration / Student</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="mt-2 w-full py-2.5 px-4 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{isLoading ? "Creating account..." : "Create account"}</span>
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E6E9EC] flex flex-col gap-2 text-center text-sm text-[#475569]">
          <p>
            Already have an account?{" "}
            <Link href="/auth/login" className="font-semibold text-[#1A73E8] hover:underline">
              Sign in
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
