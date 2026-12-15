"use client";

import { useState, useEffect } from "react";
import { Users, GraduationCap, Award, AlertTriangle, Search } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import { PageHeading } from "@/components/ui/PageHeading";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge, type BadgeTone } from "@/components/ui/StatusBadge";
import { ProgressBar } from "@/components/ui/ProgressIndicators";
import { InlineAlert } from "@/components/ui/Feedback";
import { AccessibleDialog } from "@/components/ui/AccessibleDialog";

interface Student {
  id: number;
  name: string;
  email: string;
  role: string;
  progress: number;
  quizzes_taken: number;
  challenges_solved: number;
  last_active: string;
  status: "excellent" | "good" | "needs_help" | "at_risk";
}

interface ModuleStat {
  id: string;
  title: string;
  completion_rate: number;
  avg_score: number;
}

interface ChallengeStat {
  id: string;
  title: string;
  attempts: number;
  pass_rate: number;
}

interface CohortStats {
  is_demo_data?: boolean;
  summary: {
    total_students: number;
    active_today: number;
    avg_course_progress: number;
    avg_quiz_score: number;
    challenges_submitted: number;
    at_risk_students: number;
  };
  modules: ModuleStat[];
  challenges: ChallengeStat[];
  students: Student[];
}

const STATUS_BADGE: Record<Student["status"], { tone: BadgeTone; label: string }> = {
  excellent: { tone: "success", label: "Excellent" },
  good: { tone: "info", label: "On track" },
  needs_help: { tone: "warning", label: "Needs help" },
  at_risk: { tone: "error", label: "At risk" },
};

export default function InstructorDashboard() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [previewStudent, setPreviewStudent] = useState<Student | null>(null);

  const [stats, setStats] = useState<CohortStats>({
    is_demo_data: true,
    summary: {
      total_students: 0,
      active_today: 0,
      avg_course_progress: 0,
      avg_quiz_score: 0,
      challenges_submitted: 0,
      at_risk_students: 0,
    },
    modules: [],
    challenges: [],
    students: [],
  });

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/cohort/analytics`);
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const data = (await res.json()) as CohortStats;
        setStats(data);
      } catch {
        setFetchError("Could not reach backend analytics endpoint.");
      }
    };
    void fetchAnalytics();
  }, []);

  const filteredStudents = stats.students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === "all" || s.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
      <PageHeading
        title="Cohort performance"
        subtitle="Track curriculum completion, automated challenge accuracy, and enrolled students."
        action={
          <StatusBadge
            tone={stats.is_demo_data ? "warning" : "success"}
            label={stats.is_demo_data ? "Sample cohort" : "Live cohort data"}
          />
        }
      />

      {stats.is_demo_data && (
        <InlineAlert
          tone="info"
          message="Showing sample cohort data because no student accounts have registered on this server yet."
        />
      )}

      {fetchError && (
        <InlineAlert
          tone="error"
          title="Analytics unavailable"
          message={fetchError}
          onDismiss={() => setFetchError(null)}
        />
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SurfaceCard variant="white" padding="md" className="flex items-center gap-4">
          <div className="h-11 w-11 rounded-lg bg-[#EBF3FE] text-[#1A73E8] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-[#475569]">Total enrolled</p>
            <p className="text-2xl font-bold text-[#0D1B2A]">{stats.summary.total_students}</p>
            <p className="text-xs text-[#126345]">{stats.summary.active_today} active today</p>
          </div>
        </SurfaceCard>

        <SurfaceCard variant="white" padding="md" className="flex items-center gap-4">
          <div className="h-11 w-11 rounded-lg bg-[#E9F9F2] text-[#126345] flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-[#475569]">Course completion</p>
            <p className="text-2xl font-bold text-[#0D1B2A]">{stats.summary.avg_course_progress}%</p>
            <p className="text-xs text-[#475569]">Across 16 modules</p>
          </div>
        </SurfaceCard>

        <SurfaceCard variant="white" padding="md" className="flex items-center gap-4">
          <div className="h-11 w-11 rounded-lg bg-[#EBF3FE] text-[#1A73E8] flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-[#475569]">Challenges solved</p>
            <p className="text-2xl font-bold text-[#0D1B2A]">{stats.summary.challenges_submitted}</p>
            <p className="text-xs text-[#475569]">Automated grader</p>
          </div>
        </SurfaceCard>

        <SurfaceCard variant="white" padding="md" className="flex items-center gap-4">
          <div className="h-11 w-11 rounded-lg bg-[#FEF2F2] text-[#B42318] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-[#B42318]">Needs assistance</p>
            <p className="text-2xl font-bold text-[#0D1B2A]">{stats.summary.at_risk_students}</p>
            <p className="text-xs text-[#475569]">Below 50% progress</p>
          </div>
        </SurfaceCard>
      </div>

      {/* Module Progression & Challenge Accuracy */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SurfaceCard variant="white" padding="lg" className="lg:col-span-2 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0D1B2A]">Module progression (M00 – M15)</h2>
            <span className="text-xs text-[#475569]">Cohort average</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
            {stats.modules.map((mod) => (
              <div
                key={mod.id}
                className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E6E9EC] flex flex-col gap-2"
              >
                <div className="flex justify-between items-center text-xs gap-2">
                  <span className="font-semibold text-[#0D1B2A] truncate">
                    {mod.id.toUpperCase()}: {mod.title}
                  </span>
                  <span className="font-mono font-semibold text-[#1A73E8] shrink-0">
                    {mod.completion_rate}%
                  </span>
                </div>
                <ProgressBar value={mod.completion_rate} max={100} label={mod.title} />
                <div className="flex justify-between text-xs text-[#475569]">
                  <span>Avg quiz: {mod.avg_score}%</span>
                  <span>Level {mod.id <= "m04" ? "1" : mod.id <= "m09" ? "2" : "3"}</span>
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>

        <SurfaceCard variant="white" padding="lg" className="flex flex-col gap-4">
          <h2 className="text-lg font-bold text-[#0D1B2A]">Challenge accuracy</h2>
          <div className="flex flex-col gap-3">
            {stats.challenges.map((c) => (
              <div
                key={c.id}
                className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E6E9EC] flex flex-col gap-1.5"
              >
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-[#0D1B2A]">{c.title}</span>
                  <span className={c.pass_rate >= 70 ? "text-[#126345]" : "text-[#925700]"}>
                    {c.pass_rate}% pass
                  </span>
                </div>
                <ProgressBar value={c.pass_rate} max={100} label={c.title} />
                <span className="text-xs text-[#475569]">{c.attempts} submissions</span>
              </div>
            ))}
          </div>
        </SurfaceCard>
      </div>

      {/* Student Roster */}
      <SurfaceCard variant="white" padding="lg" className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#0D1B2A]">Enrolled students roster</h2>
            <p className="text-xs text-[#475569]">
              Filter by progress status or search by student name and email.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <label htmlFor="roster-search" className="sr-only">
                Search students
              </label>
              <input
                id="roster-search"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search students..."
                className="pl-9 pr-3 py-1.5 rounded-lg border border-[#D5DBE1] bg-white text-xs text-[#0D1B2A] focus:border-[#1A73E8] focus:outline-none"
              />
            </div>

            <label className="sr-only" htmlFor="roster-status-filter">
              Filter by status
            </label>
            <select
              id="roster-status-filter"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="py-1.5 px-3 rounded-lg border border-[#D5DBE1] bg-white text-xs text-[#0D1B2A] focus:border-[#1A73E8] focus:outline-none"
            >
              <option value="all">All statuses</option>
              <option value="excellent">Excellent (&gt;85%)</option>
              <option value="good">On track (60–85%)</option>
              <option value="needs_help">Needs help</option>
              <option value="at_risk">At risk</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6E9EC] text-[#475569]">
                <th className="pb-3 font-semibold uppercase">Student</th>
                <th className="pb-3 font-semibold uppercase">Progress</th>
                <th className="pb-3 font-semibold uppercase">Quizzes</th>
                <th className="pb-3 font-semibold uppercase">Challenges</th>
                <th className="pb-3 font-semibold uppercase">Last active</th>
                <th className="pb-3 font-semibold uppercase">Status</th>
                <th className="pb-3 font-semibold uppercase text-right">Study note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E9EC]">
              {filteredStudents.map((student) => {
                const badge = STATUS_BADGE[student.status];
                return (
                  <tr key={student.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[#0D1B2A]">{student.name}</p>
                      <p className="text-[#475569]">{student.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2 min-w-[120px]">
                        <ProgressBar value={student.progress} max={100} label={`${student.name} progress`} />
                        <span className="font-mono font-semibold text-[#0D1B2A]">{student.progress}%</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-[#0D1B2A]">{student.quizzes_taken}</td>
                    <td className="py-3 pr-4 font-mono text-[#0D1B2A]">{student.challenges_solved} / 4</td>
                    <td className="py-3 pr-4 text-[#475569]">{student.last_active}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge tone={badge.tone} label={badge.label} />
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setPreviewStudent(student)}
                        className="px-2.5 py-1 rounded-lg border border-[#D5DBE1] bg-white hover:border-[#1A73E8] text-[#1A73E8] text-xs font-semibold transition-colors"
                      >
                        Preview note
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SurfaceCard>

      <AccessibleDialog
        open={previewStudent !== null}
        onClose={() => setPreviewStudent(null)}
        title="Study note preview"
        description={
          previewStudent ? `${previewStudent.name} (${previewStudent.email})` : undefined
        }
        maxWidthClass="max-w-md"
        footer={
          <button
            type="button"
            onClick={() => setPreviewStudent(null)}
            className="px-4 py-2 rounded-lg bg-[#1A73E8] text-white text-sm font-semibold hover:bg-[#155EC2]"
          >
            Close
          </button>
        }
      >
        <div className="flex flex-col gap-3">
          <InlineAlert
            tone="info"
            message="Message delivery is not enabled in this release. This dialog previews the suggested study follow-up without sending any message."
          />
          {previewStudent && (
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E6E9EC] text-xs text-[#1E293B] leading-relaxed">
              Suggested focus for <strong>{previewStudent.name}</strong> ({previewStudent.progress}%
              curriculum progress, {previewStudent.challenges_solved}/4 challenges solved): review
              active module lessons and practice in the Circuit Lab.
            </div>
          )}
        </div>
      </AccessibleDialog>
    </div>
  );
}
