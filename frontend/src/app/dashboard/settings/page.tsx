"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, LogOut, Shield, Bell, Key } from "lucide-react";
import { useUserStore } from "@/store/user";
import { getAuthToken, updateCurrentUser } from "@/lib/api";
import { PageHeading } from "@/components/ui/PageHeading";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { InlineAlert } from "@/components/ui/Feedback";

type SettingsTab = "profile" | "security" | "notifications" | "api";

export default function SettingsPage() {
  const { streakDays, xp, level, user, logoutUser, hydrateFromBackend } = useUserStore();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [displayNameDraft, setDisplayNameDraft] = useState<string | null>(null);
  const [researchFocusDraft, setResearchFocusDraft] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    tone: "success" | "info" | "error";
    message: string;
  } | null>(null);

  const displayName = displayNameDraft ?? user?.displayName ?? "Guest Explorer";
  const researchFocus =
    researchFocusDraft ?? user?.researchFocus ?? "Quantum Algorithms & Complexity";

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveFeedback(null);
    if (!getAuthToken()) {
      setSaveFeedback({
        tone: "info",
        message: "Sign in to persist profile changes to your account.",
      });
      return;
    }

    setIsSaving(true);
    try {
      await updateCurrentUser({
        display_name: displayName.trim(),
        research_focus: researchFocus.trim(),
      });
      await hydrateFromBackend();
      setDisplayNameDraft(null);
      setResearchFocusDraft(null);
      setSaveFeedback({ tone: "success", message: "Profile updated." });
    } catch (err: unknown) {
      setSaveFeedback({
        tone: "error",
        message: err instanceof Error ? err.message : "Failed to save profile.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    logoutUser();
    router.push("/");
  };

  const tabBtnClass = (tab: SettingsTab) =>
    `w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-semibold text-left transition-colors ${
      activeTab === tab
        ? "bg-[#1A73E8] text-white"
        : "text-[#475569] hover:bg-white hover:text-[#0D1B2A]"
    }`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
      <PageHeading
        title="Settings"
        subtitle="Manage your profile, role details, and session."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        <div className="flex flex-col gap-1" role="tablist" aria-label="Settings sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "profile"}
            onClick={() => setActiveTab("profile")}
            className={tabBtnClass("profile")}
          >
            <User className="w-4 h-4" aria-hidden="true" />
            <span>Profile</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "security"}
            onClick={() => setActiveTab("security")}
            className={tabBtnClass("security")}
          >
            <Shield className="w-4 h-4" aria-hidden="true" />
            <span>Privacy & Security</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "notifications"}
            onClick={() => setActiveTab("notifications")}
            className={tabBtnClass("notifications")}
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            <span>Notifications</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "api"}
            onClick={() => setActiveTab("api")}
            className={tabBtnClass("api")}
          >
            <Key className="w-4 h-4" aria-hidden="true" />
            <span>API Keys</span>
          </button>
        </div>

        <div className="md:col-span-2 flex flex-col gap-6">
          {activeTab === "profile" && (
            <SurfaceCard variant="white" padding="lg" className="flex flex-col gap-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-full bg-[#0D1B2A] text-white text-xl font-bold flex items-center justify-center shrink-0">
                    {(displayName || "Q").charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#0D1B2A]">{displayName}</h2>
                    <p className="text-sm text-[#475569]">
                      {user?.email || "Guest browser session"}
                    </p>
                  </div>
                </div>
                <StatusBadge
                  tone={user ? "info" : "neutral"}
                  label={user?.role ? user.role : "guest"}
                  showIcon={false}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E6E9EC]">
                  <p className="text-xs font-semibold uppercase text-[#475569]">Current level</p>
                  <p className="text-2xl font-bold text-[#0D1B2A] mt-1">Level {level}</p>
                  <p className="text-xs text-[#1A73E8] font-mono mt-0.5">{xp} XP total</p>
                </div>
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E6E9EC]">
                  <p className="text-xs font-semibold uppercase text-[#475569]">Learning streak</p>
                  <p className="text-2xl font-bold text-[#0D1B2A] mt-1">{streakDays} days</p>
                  <p className="text-xs text-[#126345] mt-0.5">Daily check-in active</p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="settings-name" className="text-sm font-medium text-[#0D1B2A]">
                    Display name
                  </label>
                  <input
                    id="settings-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayNameDraft(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D5DBE1] bg-white text-sm text-[#0D1B2A] focus:border-[#1A73E8] focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="settings-email" className="text-sm font-medium text-[#0D1B2A]">
                    Email address
                  </label>
                  <input
                    id="settings-email"
                    type="email"
                    value={user?.email || ""}
                    disabled
                    placeholder="Sign in to link an email address"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D5DBE1] bg-[#F8FAFC] text-sm text-[#475569] cursor-not-allowed"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="settings-focus" className="text-sm font-medium text-[#0D1B2A]">
                    Research focus
                  </label>
                  <input
                    id="settings-focus"
                    type="text"
                    value={researchFocus}
                    onChange={(e) => setResearchFocusDraft(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#D5DBE1] bg-white text-sm text-[#0D1B2A] focus:border-[#1A73E8] focus:outline-none"
                  />
                </div>

                {saveFeedback && (
                  <InlineAlert
                    tone={saveFeedback.tone}
                    message={saveFeedback.message}
                    onDismiss={() => setSaveFeedback(null)}
                  />
                )}

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-5 py-2.5 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold transition-colors disabled:opacity-60"
                  >
                    {isSaving ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </form>
            </SurfaceCard>
          )}

          {activeTab === "security" && (
            <SurfaceCard variant="white" padding="lg">
              <h2 className="text-lg font-bold text-[#0D1B2A] mb-2">Privacy & security</h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                Authenticated sessions use HS256 JWT bearer tokens issued by the FastAPI backend. Passwords are hashed with bcrypt before storage.
              </p>
            </SurfaceCard>
          )}

          {activeTab === "notifications" && (
            <SurfaceCard variant="white" padding="lg">
              <h2 className="text-lg font-bold text-[#0D1B2A] mb-2">Notifications</h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                Study streaks, XP awards, and challenge completions are updated directly inside your workspace when you complete lessons and quizzes. Email notifications are not enabled in this deployment.
              </p>
            </SurfaceCard>
          )}

          {activeTab === "api" && (
            <SurfaceCard variant="white" padding="lg">
              <h2 className="text-lg font-bold text-[#0D1B2A] mb-2">Backend-managed API keys</h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                Provider keys (<code className="font-mono text-xs">GOOGLE_API_KEY</code>,{" "}
                <code className="font-mono text-xs">OPENAI_API_KEY</code>, and{" "}
                <code className="font-mono text-xs">QBRAID_API_KEY</code>) are configured on the server so credentials are never exposed in the browser.
              </p>
            </SurfaceCard>
          )}

          {/* Separate Session Control Card */}
          <SurfaceCard variant="white" padding="lg" className="border-[#F8C9C6]">
            <h2 className="text-base font-bold text-[#B42318] mb-1">Session</h2>
            <p className="text-sm text-[#475569] mb-4">
              {user
                ? "Signing out clears your session token and local workspace cache from this browser."
                : "You are currently exploring as a guest. Sign in to sync progress across devices."}
            </p>
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#B42318] text-[#B42318] hover:bg-[#FEF2F2] text-sm font-semibold transition-colors"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            ) : (
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white text-sm font-semibold transition-colors"
              >
                Sign in
              </Link>
            )}
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}
