import fs from "fs";
import path from "path";
import type { QuizQuestion } from "@/components/content/QuizCard";

export interface ParsedLessonSummary {
  id: string;
  title: string;
  duration: string;
  markdown: string;
}

export interface ParsedModule {
  moduleId: string;
  moduleTitle: string;
  lessons: ParsedLessonSummary[];
}

function getLessonDirPath(): string {
  return path.join(
    process.cwd(),
    "src",
    "app",
    "dashboard",
    "learn",
    "[module]",
    "[lesson]"
  );
}

/**
 * Splits a module markdown file into lesson sections without breaking inside fenced code blocks
 * and without prematurely cutting m00–m09 lessons at `### Content` / `### Lab` / `### Checkpoint quiz`.
 */
export function loadParsedModule(moduleId: string): ParsedModule | null {
  const lessonDirPath = getLessonDirPath();
  let files: string[] = [];
  try {
    files = fs.readdirSync(lessonDirPath);
  } catch {
    return null;
  }

  const moduleFile = files.find(
    (f) => f.startsWith(`${moduleId}_`) && f.endsWith(".md")
  );
  if (!moduleFile) return null;

  const fullContent = fs.readFileSync(
    path.join(lessonDirPath, moduleFile),
    "utf-8"
  );

  const moduleTitleMatch = fullContent.match(/^#\s+(.+)$/m);
  const moduleTitle = moduleTitleMatch
    ? moduleTitleMatch[1].trim()
    : `Module ${moduleId.toUpperCase()}`;

  const lines = fullContent.split(/\r?\n/);
  const sections: string[] = [];
  let currentSection: string[] | null = null;
  let inCodeFence = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      inCodeFence = !inCodeFence;
    }

    const isBoundaryHeading =
      !inCodeFence &&
      (/^##\s+/.test(line) ||
        /^###\s+(?:Lesson\s+\d+|M\d+\s+module)/i.test(line));

    if (isBoundaryHeading) {
      if (currentSection) {
        sections.push(currentSection.join("\n"));
      }
      currentSection = [line];
    } else if (currentSection) {
      currentSection.push(line);
    }
  }
  if (currentSection) {
    sections.push(currentSection.join("\n"));
  }

  const lessons: ParsedLessonSummary[] = [];

  for (const rawSection of sections) {
    const idMatch = rawSection.match(/id:\s*([a-zA-Z0-9-]+)/);
    if (!idMatch) continue;

    const id = idMatch[1];
    const firstLine = rawSection.split(/\r?\n/)[0] || "";
    const title = firstLine
      .replace(/^#{2,3}\s+/, "")
      .replace(/^Lesson\s+/i, "")
      .trim();

    const durationMatch =
      rawSection.match(/·\s*([0-9]+)\s*min/i) ||
      rawSection.match(/duration_min:\s*([0-9]+)/i);
    const duration = durationMatch ? `${durationMatch[1]} min` : "";

    lessons.push({
      id,
      title,
      duration,
      markdown: rawSection,
    });
  }

  return { moduleId, moduleTitle, lessons };
}

/**
 * Extracts interactive multiple-choice checkpoint quiz questions from m00–m09 lessons
 * (supporting both Unicode arrow `→` and ASCII `->`, and parentheses inside option math).
 */
export function extractQuizQuestions(content: string): {
  questions: QuizQuestion[];
  cleanedContent: string;
} {
  const quizSectionMatch = content.match(
    /### Checkpoint quiz([\s\S]*?)(?:\n---|\n\*\*Ask the tutor|\n### Ask the tutor|$)/i
  );
  if (!quizSectionMatch) {
    return { questions: [], cleanedContent: content };
  }

  const rawQuizText = quizSectionMatch[1];
  const questionBlocks = rawQuizText.split(/\n(?=\d+\.)/);
  const questions: QuizQuestion[] = [];

  questionBlocks.forEach((block, idx) => {
    const cleaned = block.trim();
    if (!cleaned) return;

    const answerMatch =
      cleaned.match(/(?:->|\u2192)\s*\*\*([a-d])\*\*/i) ||
      cleaned.match(/Answer:\s*([a-d])/i);
    const correctAnswer = answerMatch ? answerMatch[1].toLowerCase() : "a";

    const withoutAns = cleaned
      .replace(/(?:->|\u2192)\s*\*\*([a-d])\*\*[\s\S]*$/i, "")
      .replace(/Answer:\s*([a-d])[\s\S]*$/i, "")
      .trim();

    const optMatches = Array.from(
      withoutAns.matchAll(/\(([a-d])\)\s*([\s\S]*?)(?=\s+\([a-d]\)\s|$)/gi)
    );

    if (optMatches.length >= 2) {
      const qTextMatch = withoutAns.match(/^\d+\.\s*([\s\S]*?)(?=\([a-d]\)\s)/i);
      const questionText = qTextMatch
        ? qTextMatch[1].trim()
        : `Question ${idx + 1}`;
      const options = optMatches.map((m) => ({
        label: m[1].toLowerCase(),
        text: m[2].trim(),
      }));

      questions.push({
        id: idx + 1,
        question: questionText,
        options,
        correctAnswer,
        explanation: `Option (${correctAnswer.toUpperCase()}) is the correct formulation from this lesson.`,
      });
    }
  });

  const cleanedContent = content.replace(
    /### Checkpoint quiz[\s\S]*?(?=\n---|\n\*\*Ask the tutor|\n### Ask the tutor|$)/i,
    ""
  );

  return { questions, cleanedContent: cleanedContent.trim() };
}
