import { MDXRemote } from "next-mdx-remote/rsc";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { mdxComponents } from "@/components/content/mdx-components";
import { LessonNavigation } from "@/components/content/LessonNavigation";
import { LessonVisitTracker } from "@/components/content/LessonVisitTracker";
import { QuizCard } from "@/components/content/QuizCard";
import { CURRICULUM_MODULES } from "@/lib/curriculum-meta";
import { extractQuizQuestions, loadParsedModule } from "@/lib/curriculum-server";

export function generateStaticParams() {
  return CURRICULUM_MODULES.flatMap((mod) =>
    mod.lessonItems.map((item) => ({
      module: mod.id,
      lesson: item.id,
    }))
  );
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ module: string; lesson: string }>;
}) {
  const { module, lesson } = await params;

  const parsedModule = loadParsedModule(module);
  if (!parsedModule) return notFound();

  const currentIndex = parsedModule.lessons.findIndex((l) => l.id === lesson);
  const prevLessonId =
    currentIndex > 0 ? parsedModule.lessons[currentIndex - 1].id : undefined;
  const nextLessonId =
    currentIndex !== -1 && currentIndex < parsedModule.lessons.length - 1
      ? parsedModule.lessons[currentIndex + 1].id
      : undefined;

  const currentLesson =
    currentIndex !== -1 ? parsedModule.lessons[currentIndex] : null;

  let markdownContent = `# Error\nCould not find lesson **${lesson}** in module **${module}**.`;
  let quizQuestions: ReturnType<typeof extractQuizQuestions>["questions"] = [];

  if (currentLesson) {
    const extracted = extractQuizQuestions(currentLesson.markdown);
    quizQuestions = extracted.questions;
    markdownContent = extracted.cleanedContent;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <LessonVisitTracker moduleId={module} lessonId={lesson} />

      <div className="mb-5 flex items-center justify-between gap-4">
        <Link
          href={`/dashboard/learn/${module}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1A73E8] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to {parsedModule.moduleTitle.replace(/^#\s*/, "")}</span>
        </Link>
        {currentLesson?.duration && (
          <span className="text-xs font-medium text-[#475569] shrink-0">
            {currentLesson.duration}
          </span>
        )}
      </div>

      {/* Quiet 65–75ch reading surface */}
      <div className="bg-white rounded-xl border border-[#D5DBE1] p-6 sm:p-10 shadow-xs">
        <div className="mx-auto max-w-[70ch]">
          <article className="lesson-prose max-w-none">
            <MDXRemote
              source={markdownContent}
              components={mdxComponents}
              options={{
                mdxOptions: {
                  format: "md",
                  remarkPlugins: [remarkMath],
                  rehypePlugins: [rehypeKatex],
                },
              }}
            />
          </article>

          {quizQuestions.length > 0 && (
            <QuizCard lessonId={lesson} questions={quizQuestions} />
          )}

          <LessonNavigation
            moduleId={module}
            lessonId={lesson}
            prevLessonId={prevLessonId}
            nextLessonId={nextLessonId}
          />
        </div>
      </div>
    </div>
  );
}
