"use client";

import { useState } from "react";
import { CheckCircle2, XCircle, HelpCircle, RotateCcw } from "lucide-react";
import { useUserStore } from "@/store/user";
import { StatusBadge } from "@/components/ui/StatusBadge";

export interface QuizQuestion {
  id: number;
  question: string;
  options: { label: string; text: string }[];
  correctAnswer: string;
  explanation?: string;
}

interface QuizCardProps {
  lessonId: string;
  questions: QuizQuestion[];
}

export function QuizCard({ lessonId, questions }: QuizCardProps) {
  const { recordQuizScore, addXp } = useUserStore();
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSelect = (questionId: number, optionLabel: string) => {
    if (submitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionLabel.toLowerCase() }));
  };

  const calculateScore = () => {
    let correctCount = 0;
    questions.forEach((q) => {
      if (selectedAnswers[q.id]?.toLowerCase() === q.correctAnswer.toLowerCase()) {
        correctCount++;
      }
    });
    return Math.round((correctCount / questions.length) * 100);
  };

  const handleSubmit = () => {
    setSubmitted(true);
    const score = calculateScore();
    recordQuizScore(lessonId, score);
    if (score >= 70) {
      addXp(50);
    }
  };

  const handleReset = () => {
    setSelectedAnswers({});
    setSubmitted(false);
  };

  if (!questions || questions.length === 0) return null;

  const score = calculateScore();
  const isPassing = score >= 70;

  return (
    <section
      aria-label="Checkpoint quiz"
      className="my-8 p-5 sm:p-6 rounded-xl bg-[#F8FAFC] border border-[#D5DBE1]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-[#E6E9EC]">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-[#EBF3FE] text-[#1A73E8] flex items-center justify-center shrink-0">
            <HelpCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0D1B2A]">Checkpoint quiz</h2>
            <p className="text-xs text-[#475569]">
              Score 70% or higher to earn +50 XP
            </p>
          </div>
        </div>

        {submitted && (
          <div className="flex items-center gap-2" aria-live="polite">
            <StatusBadge
              tone={isPassing ? "success" : "warning"}
              label={`Score: ${score}%`}
            />
            <button
              type="button"
              onClick={handleReset}
              aria-label="Retake quiz"
              className="p-1.5 rounded-lg border border-[#D5DBE1] bg-white text-[#475569] hover:text-[#0D1B2A] transition-colors"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div className="space-y-5">
        {questions.map((q, idx) => {
          const userAns = selectedAnswers[q.id];

          return (
            <fieldset
              key={q.id}
              className="p-4 rounded-xl bg-white border border-[#D5DBE1]"
            >
              <legend className="text-sm font-semibold text-[#0D1B2A] mb-3 px-1">
                <span className="text-[#1A73E8] font-mono mr-2">Q{idx + 1}.</span>
                {q.question}
              </legend>

              <div className="space-y-2">
                {q.options.map((opt) => {
                  const isOptionSelected = userAns === opt.label.toLowerCase();
                  const isOptionCorrect =
                    opt.label.toLowerCase() === q.correctAnswer.toLowerCase();

                  let optClass =
                    "border-[#D5DBE1] bg-white hover:border-[#1A73E8] text-[#0D1B2A]";
                  if (submitted) {
                    if (isOptionCorrect) {
                      optClass =
                        "border-[#2BC48A] bg-[#E9F9F2] text-[#126345] font-semibold";
                    } else if (isOptionSelected && !isOptionCorrect) {
                      optClass =
                        "border-[#B42318] bg-[#FEF2F2] text-[#B42318] font-medium";
                    } else {
                      optClass = "border-[#E6E9EC] bg-[#F8FAFC] text-[#475569] opacity-70";
                    }
                  } else if (isOptionSelected) {
                    optClass =
                      "border-[#1A73E8] bg-[#EBF3FE] text-[#0D1B2A] font-semibold";
                  }

                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => handleSelect(q.id, opt.label)}
                      disabled={submitted}
                      aria-pressed={isOptionSelected}
                      className={`w-full text-left p-3 rounded-lg border text-sm flex items-center justify-between gap-3 transition-colors ${optClass}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="h-6 w-6 rounded-full border border-current flex items-center justify-center font-mono font-bold text-xs shrink-0 uppercase">
                          {opt.label}
                        </span>
                        <span className="break-words">{opt.text}</span>
                      </div>

                      {submitted && isOptionCorrect && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#126345] shrink-0">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>Correct</span>
                        </span>
                      )}
                      {submitted && isOptionSelected && !isOptionCorrect && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B42318] shrink-0">
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          <span>Incorrect</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {submitted && q.explanation && (
                <p className="mt-3 text-xs text-[#475569] bg-[#F8FAFC] px-3 py-2 rounded-lg border border-[#E6E9EC]">
                  {q.explanation}
                </p>
              )}
            </fieldset>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E6E9EC]">
        <span className="text-xs font-medium text-[#475569]">
          {Object.keys(selectedAnswers).length} of {questions.length} answered
        </span>

        {!submitted ? (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={Object.keys(selectedAnswers).length < questions.length}
            className="px-4 py-2 rounded-lg bg-[#1A73E8] hover:bg-[#155EC2] text-white font-semibold text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Check answers
          </button>
        ) : (
          <div className="flex items-center gap-2" aria-live="polite">
            {isPassing ? (
              <StatusBadge tone="success" label="Passed · +50 XP awarded" />
            ) : (
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 rounded-lg border border-[#D5DBE1] bg-white text-sm font-semibold text-[#0D1B2A] hover:bg-[#E6E9EC] transition-colors"
              >
                Try again
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
