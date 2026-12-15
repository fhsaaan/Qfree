import { CURRICULUM_MODULES, type CurriculumModuleMeta } from "@/lib/curriculum-meta";
import type { LastViewedLesson, ModuleProgress } from "@/store/user";

export interface ResumeRecommendation {
  isNewLearner: boolean;
  isCourseCompleted: boolean;
  actionLabel: "Resume lesson" | "Continue module" | "Start first lesson" | "Review curriculum";
  href: string;
  activeModule: CurriculumModuleMeta;
  nextLessonTitle: string;
  completedInActiveModule: number;
  totalInActiveModule: number;
  sequenceModules: CurriculumModuleMeta[];
}

export function getModuleCompletedCount(
  mod: CurriculumModuleMeta,
  progress?: ModuleProgress
): number {
  if (!progress) return 0;
  if (progress.isCompleted) return mod.lessons;
  const validIds = new Set(mod.lessonItems.map((l) => l.id));
  return progress.completedLessons.filter((id) => validIds.has(id)).length;
}

export function getResumeRecommendation(
  moduleProgress: Record<string, ModuleProgress>,
  lastViewedLesson: LastViewedLesson | null
): ResumeRecommendation {
  const hasAnyProgress =
    Boolean(lastViewedLesson) ||
    Object.values(moduleProgress).some(
      (p) => p.isCompleted || p.completedLessons.length > 0
    );

  // 1. Check if valid lastViewedLesson exists and is unfinished
  if (lastViewedLesson) {
    const mod = CURRICULUM_MODULES.find((m) => m.id === lastViewedLesson.moduleId);
    const lesson = mod?.lessonItems.find((l) => l.id === lastViewedLesson.lessonId);
    const prog = mod ? moduleProgress[mod.id] : undefined;
    const isFinished =
      Boolean(prog?.isCompleted) ||
      Boolean(lesson && prog?.completedLessons.includes(lesson.id));

    if (mod && lesson && !isFinished) {
      const activeIdx = CURRICULUM_MODULES.findIndex((m) => m.id === mod.id);
      return {
        isNewLearner: false,
        isCourseCompleted: false,
        actionLabel: "Resume lesson",
        href: `/dashboard/learn/${mod.id}/${lesson.id}`,
        activeModule: mod,
        nextLessonTitle: lesson.title,
        completedInActiveModule: getModuleCompletedCount(mod, prog),
        totalInActiveModule: mod.lessons,
        sequenceModules: sliceSequenceAround(activeIdx),
      };
    }
  }

  // 2. Empty history -> Start first lesson at M00
  if (!hasAnyProgress) {
    const firstMod = CURRICULUM_MODULES[0];
    const firstLesson = firstMod.lessonItems[0];
    return {
      isNewLearner: true,
      isCourseCompleted: false,
      actionLabel: "Start first lesson",
      href: `/dashboard/learn/${firstMod.id}/${firstLesson.id}`,
      activeModule: firstMod,
      nextLessonTitle: firstLesson.title,
      completedInActiveModule: 0,
      totalInActiveModule: firstMod.lessons,
      sequenceModules: sliceSequenceAround(0),
    };
  }

  // 3. Find first unfinished module (prefer partially started module if any)
  const partialIdx = CURRICULUM_MODULES.findIndex((m) => {
    const prog = moduleProgress[m.id];
    const count = getModuleCompletedCount(m, prog);
    return !prog?.isCompleted && count > 0 && count < m.lessons;
  });

  const targetIdx =
    partialIdx !== -1
      ? partialIdx
      : CURRICULUM_MODULES.findIndex((m) => !moduleProgress[m.id]?.isCompleted);

  if (targetIdx === -1) {
    // 4. All 16 modules completed
    const lastMod = CURRICULUM_MODULES[CURRICULUM_MODULES.length - 1];
    return {
      isNewLearner: false,
      isCourseCompleted: true,
      actionLabel: "Review curriculum",
      href: "/dashboard/learn",
      activeModule: lastMod,
      nextLessonTitle: "All 16 modules completed",
      completedInActiveModule: lastMod.lessons,
      totalInActiveModule: lastMod.lessons,
      sequenceModules: sliceSequenceAround(CURRICULUM_MODULES.length - 1),
    };
  }

  const activeMod = CURRICULUM_MODULES[targetIdx];
  const prog = moduleProgress[activeMod.id];
  const doneSet = new Set(prog?.completedLessons || []);
  const nextLesson =
    activeMod.lessonItems.find((l) => !doneSet.has(l.id)) || activeMod.lessonItems[0];

  return {
    isNewLearner: false,
    isCourseCompleted: false,
    actionLabel: "Continue module",
    href: `/dashboard/learn/${activeMod.id}/${nextLesson.id}`,
    activeModule: activeMod,
    nextLessonTitle: nextLesson.title,
    completedInActiveModule: getModuleCompletedCount(activeMod, prog),
    totalInActiveModule: activeMod.lessons,
    sequenceModules: sliceSequenceAround(targetIdx),
  };
}

function sliceSequenceAround(activeIdx: number): CurriculumModuleMeta[] {
  const start = Math.max(0, Math.min(activeIdx - 1, CURRICULUM_MODULES.length - 5));
  return CURRICULUM_MODULES.slice(start, start + 5);
}
