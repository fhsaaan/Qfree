import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  clearAuthToken,
  fetchCurrentUser,
  fetchUserProgress,
  getAuthToken,
  syncUserProgress,
  type AuthUserResponse,
} from "@/lib/api";

export type UserRole = "student" | "instructor" | "admin";

export interface ModuleProgress {
  id: string;
  completedLessons: string[];
  isCompleted: boolean;
  score: number;
}

export interface LastViewedLesson {
  moduleId: string;
  lessonId: string;
}

export interface AuthUserProfile {
  id: number;
  email: string;
  role: UserRole;
  displayName: string;
  researchFocus?: string | null;
}

interface UserState {
  user: AuthUserProfile | null;
  role: UserRole;
  streakDays: number;
  lastLoginDate: string;
  xp: number;
  level: number;
  moduleProgress: Record<string, ModuleProgress>;
  lastViewedLesson: LastViewedLesson | null;
  completedChallenges: string[];
  quizScores: Record<string, number>;
  activityLog: Record<string, { active: boolean; modulesCompleted: number }>;

  // Actions
  setUser: (user: AuthUserProfile | null) => void;
  setRole: (role: UserRole) => void;
  setLastViewedLesson: (moduleId: string, lessonId: string) => void;
  login: () => void;
  logoutUser: () => void;
  hydrateFromBackend: () => Promise<void>;
  syncToBackend: () => Promise<void>;
  completeLesson: (moduleId: string, lessonId: string) => void;
  completeModule: (moduleId: string, score?: number) => void;
  completeChallenge: (challengeId: string, xp: number) => void;
  recordQuizScore: (lessonId: string, score: number) => void;
  addXp: (amount: number) => void;
}

const getTodayDate = () => new Date().toISOString().split("T")[0];

function mapAuthUser(u: AuthUserResponse): AuthUserProfile {
  return {
    id: u.id,
    email: u.email,
    role: u.role,
    displayName: u.display_name || u.email.split("@")[0],
    researchFocus: u.research_focus ?? null,
  };
}

let syncTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSync(syncFn: () => Promise<void>) {
  if (typeof window === "undefined" || !getAuthToken()) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    void syncFn();
  }, 300);
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: null,
      role: "student",
      streakDays: 1,
      lastLoginDate: getTodayDate(),
      xp: 0,
      level: 1,
      moduleProgress: {},
      lastViewedLesson: null,
      completedChallenges: [],
      quizScores: {},
      activityLog: {
        [getTodayDate()]: { active: true, modulesCompleted: 0 },
      },

      setUser: (user) =>
        set((state) => ({
          user,
          role: user ? user.role : state.role,
        })),

      setRole: (role) => set({ role }),

      setLastViewedLesson: (moduleId, lessonId) =>
        set((state) => {
          if (
            state.lastViewedLesson?.moduleId === moduleId &&
            state.lastViewedLesson?.lessonId === lessonId
          ) {
            return {};
          }
          return { lastViewedLesson: { moduleId, lessonId } };
        }),

      logoutUser: () => {
        clearAuthToken();
        set({
          user: null,
          role: "student",
          streakDays: 1,
          lastLoginDate: getTodayDate(),
          xp: 0,
          level: 1,
          moduleProgress: {},
          lastViewedLesson: null,
          completedChallenges: [],
          quizScores: {},
          activityLog: {
            [getTodayDate()]: { active: true, modulesCompleted: 0 },
          },
        });
      },

      hydrateFromBackend: async () => {
        if (!getAuthToken()) return;
        try {
          const [me, prog] = await Promise.all([
            fetchCurrentUser(),
            fetchUserProgress(),
          ]);
          const today = getTodayDate();
          set({
            user: mapAuthUser(me),
            role: me.role,
            streakDays: prog.streak_days,
            lastLoginDate: prog.last_login_date || today,
            xp: prog.xp,
            level: prog.level,
            moduleProgress: prog.module_progress || {},
            completedChallenges: prog.completed_challenges || [],
            quizScores: prog.quiz_scores || {},
            activityLog:
              prog.activity_log && Object.keys(prog.activity_log).length > 0
                ? prog.activity_log
                : { [today]: { active: true, modulesCompleted: 0 } },
          });
        } catch (err: unknown) {
          const status = (err as { status?: number })?.status;
          if (status === 401) {
            clearAuthToken();
            set({ user: null });
          }
        }
      },

      syncToBackend: async () => {
        if (!getAuthToken()) return;
        const s = get();
        try {
          await syncUserProgress({
            streak_days: s.streakDays,
            last_login_date: s.lastLoginDate,
            xp: s.xp,
            level: s.level,
            module_progress: s.moduleProgress,
            completed_challenges: s.completedChallenges,
            quiz_scores: s.quizScores,
            activity_log: s.activityLog,
          });
        } catch {
          // Non-fatal: local store retains state for retry
        }
      },

      login: () => {
        set((state) => {
          const today = getTodayDate();
          const currentActivity = state.activityLog[today] || {
            active: false,
            modulesCompleted: 0,
          };

          if (state.lastLoginDate === today && currentActivity.active) {
            return {};
          }

          const newActivityLog = {
            ...state.activityLog,
            [today]: { ...currentActivity, active: true },
          };

          if (state.lastLoginDate === today) {
            return { activityLog: newActivityLog };
          }

          const lastDate = new Date(state.lastLoginDate);
          const currentDate = new Date(today);
          const diffTime = Math.abs(currentDate.getTime() - lastDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

          if (diffDays === 1) {
            const newXp = state.xp + 50;
            return {
              streakDays: state.streakDays + 1,
              lastLoginDate: today,
              xp: newXp,
              level: Math.floor(newXp / 1000) + 1,
              activityLog: newActivityLog,
            };
          } else {
            const newXp = state.xp + 10;
            return {
              streakDays: 1,
              lastLoginDate: today,
              xp: newXp,
              level: Math.floor(newXp / 1000) + 1,
              activityLog: newActivityLog,
            };
          }
        });
        scheduleSync(get().syncToBackend);
      },

      completeLesson: (moduleId, lessonId) => {
        set((state) => {
          const today = getTodayDate();
          const currentActivity = state.activityLog[today] || {
            active: false,
            modulesCompleted: 0,
          };
          const newActivityLog = {
            ...state.activityLog,
            [today]: { ...currentActivity, active: true },
          };

          const mod = state.moduleProgress[moduleId] || {
            id: moduleId,
            completedLessons: [],
            isCompleted: false,
            score: 0,
          };

          if (mod.completedLessons.includes(lessonId)) {
            return { activityLog: newActivityLog };
          }

          const newXp = state.xp + 20;
          const newLevel = Math.floor(newXp / 1000) + 1;

          return {
            xp: newXp,
            level: newLevel,
            moduleProgress: {
              ...state.moduleProgress,
              [moduleId]: {
                ...mod,
                completedLessons: [...mod.completedLessons, lessonId],
              },
            },
            activityLog: newActivityLog,
          };
        });
        scheduleSync(get().syncToBackend);
      },

      completeModule: (moduleId, score = 100) => {
        set((state) => {
          const today = getTodayDate();
          const currentActivity = state.activityLog[today] || {
            active: false,
            modulesCompleted: 0,
          };
          const mod = state.moduleProgress[moduleId] || {
            id: moduleId,
            completedLessons: [],
            isCompleted: false,
            score: 0,
          };

          if (mod.isCompleted) {
            return {
              activityLog: {
                ...state.activityLog,
                [today]: { ...currentActivity, active: true },
              },
            };
          }

          const newXp = state.xp + 200 + score;
          const newLevel = Math.floor(newXp / 1000) + 1;

          return {
            xp: newXp,
            level: newLevel,
            moduleProgress: {
              ...state.moduleProgress,
              [moduleId]: {
                ...mod,
                isCompleted: true,
                score,
              },
            },
            activityLog: {
              ...state.activityLog,
              [today]: {
                ...currentActivity,
                active: true,
                modulesCompleted: currentActivity.modulesCompleted + 1,
              },
            },
          };
        });
        scheduleSync(get().syncToBackend);
      },

      completeChallenge: (challengeId, xp) => {
        set((state) => {
          if (state.completedChallenges.includes(challengeId)) {
            return {};
          }
          const newXp = state.xp + xp;
          const newLevel = Math.floor(newXp / 1000) + 1;
          return {
            completedChallenges: [...state.completedChallenges, challengeId],
            xp: newXp,
            level: newLevel,
          };
        });
        scheduleSync(get().syncToBackend);
      },

      recordQuizScore: (lessonId, score) => {
        set((state) => {
          const prev = state.quizScores[lessonId] || 0;
          const newXp = score > prev ? state.xp + (score - prev) : state.xp;
          return {
            quizScores: { ...state.quizScores, [lessonId]: Math.max(prev, score) },
            xp: newXp,
            level: Math.floor(newXp / 1000) + 1,
          };
        });
        scheduleSync(get().syncToBackend);
      },

      addXp: (amount) => {
        set((state) => {
          const newXp = state.xp + amount;
          const newLevel = Math.floor(newXp / 1000) + 1;
          return { xp: newXp, level: newLevel };
        });
        scheduleSync(get().syncToBackend);
      },
    }),
    {
      name: "qfree-user-storage",
    }
  )
);
