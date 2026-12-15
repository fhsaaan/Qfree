"use client";

import { useEffect } from "react";
import { useUserStore } from "@/store/user";

export function LessonVisitTracker({
  moduleId,
  lessonId,
}: {
  moduleId: string;
  lessonId: string;
}) {
  const setLastViewedLesson = useUserStore((s) => s.setLastViewedLesson);

  useEffect(() => {
    setLastViewedLesson(moduleId, lessonId);
  }, [moduleId, lessonId, setLastViewedLesson]);

  return null;
}
