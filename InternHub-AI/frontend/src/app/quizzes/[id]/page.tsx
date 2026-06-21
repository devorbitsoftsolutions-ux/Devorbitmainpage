"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Clock, ChevronLeft, ChevronRight, CheckCircle, XCircle,
  AlertTriangle,
} from "lucide-react";

type QuestionType = "MCQ" | "MULTIPLE_SELECT";

interface Question {
  id: string;
  text: string;
  type: QuestionType;
  options: string[];
  points: number;
}

interface Result {
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  answers: Record<string, string | string[]>;
}

const quizData = {
  id: "1",
  title: "JavaScript Fundamentals",
  timeLimit: 30,
  passingScore: 70,
  questions: [
    {
      id: "q1", text: "Which of the following is the correct way to declare a variable in JavaScript that cannot be reassigned?",
      type: "MCQ" as const, options: ["let x = 5", "var x = 5", "const x = 5", "static x = 5"], points: 10,
    },
    {
      id: "q2", text: "Which methods are used to add/remove elements from the end of an array? (Select all that apply)",
      type: "MULTIPLE_SELECT" as const, options: ["push()", "pop()", "shift()", "unshift()"], points: 10,
    },
    {
      id: "q3", text: "What does the `===` operator do in JavaScript?",
      type: "MCQ" as const, options: ["Assigns a value", "Compares values with type coercion", "Compares values and types", "Checks if a property exists"], points: 10,
    },
    {
      id: "q4", text: "Which of the following are valid JavaScript data types? (Select all that apply)",
      type: "MULTIPLE_SELECT" as const, options: ["String", "Integer", "Boolean", "Float"], points: 10,
    },
    {
      id: "q5", text: "What is the output of `typeof []` in JavaScript?",
      type: "MCQ" as const, options: ["array", "object", "undefined", "null"], points: 10,
    },
    {
      id: "q6", text: "Which method creates a new array with the results of calling a function on every element?",
      type: "MCQ" as const, options: ["forEach()", "map()", "filter()", "reduce()"], points: 10,
    },
    {
      id: "q7", text: "What does the spread operator (...) do?",
      type: "MCQ" as const, options: ["Creates a loop", "Expands iterables into individual elements", "Defines a function", "Creates a promise"], points: 10,
    },
    {
      id: "q8", text: "Which of the following are ways to handle asynchronous code in JavaScript? (Select all that apply)",
      type: "MULTIPLE_SELECT" as const, options: ["Callbacks", "Promises", "async/await", "setTimeout"], points: 10,
    },
    {
      id: "q9", text: "What is the correct syntax for an arrow function?",
      type: "MCQ" as const, options: ["function => {}", "() => {}", "=> function() {}", "function() => {}"], points: 10,
    },
    {
      id: "q10", text: "Which of the following will log 'true'? (Select all that apply)",
      type: "MULTIPLE_SELECT" as const, options: ["console.log(5 == '5')", "console.log(5 === '5')", "console.log(5 === 5)", "console.log('5' == 5)"], points: 10,
    },
  ],
};

export default function TakeQuizPage() {
  const params = useParams();
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [timeLeft, setTimeLeft] = useState(quizData.timeLimit * 60);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const totalPoints = quizData.questions.reduce((sum, q) => sum + q.points, 0);

  const handleSubmit = useCallback(() => {
    let score = 0;
    quizData.questions.forEach((q) => {
      const ans = answers[q.id];
      if (!ans) return;
      if (q.type === "MCQ" && ans === q.options[0]) score += q.points;
      if (q.type === "MULTIPLE_SELECT" && Array.isArray(ans)) {
        const correctIndices = [0, 1];
        const selected = ans.sort().join(",");
        const correct = correctIndices.map((i) => q.options[i]).sort().join(",");
        if (selected === correct) score += q.points;
      }
    });
    const percentage = Math.round((score / totalPoints) * 100);
    setResult({
      score,
      total: totalPoints,
      percentage,
      passed: percentage >= quizData.passingScore,
      answers,
    });
    setSubmitted(true);
  }, [answers, totalPoints]);

  useEffect(() => {
    if (submitted) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [submitted, handleSubmit]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const handleAnswer = (qId: string, value: string | string[]) => {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
  };

  const question = quizData.questions[currentQ];
  const answeredCount = Object.keys(answers).length;

  if (submitted && result) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center animate-fade-in">
        <div className="card p-8 max-w-lg w-full text-center">
          <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${
            result.passed ? "bg-green-50 dark:bg-green-500/10" : "bg-red-50 dark:bg-red-500/10"
          }`}>
            {result.passed ? (
              <CheckCircle className="w-10 h-10 text-green-500" />
            ) : (
              <XCircle className="w-10 h-10 text-red-500" />
            )}
          </div>
          <h2 className="text-2xl font-bold">{result.passed ? "Congratulations!" : "Keep Trying!"}</h2>
          <p className="text-muted-foreground mt-1">
            {result.passed ? "You passed the quiz!" : "You didn't pass this time."}
          </p>
          <div className="mt-6 p-4 rounded-xl bg-muted">
            <p className="text-4xl font-bold">{result.percentage}%</p>
            <p className="text-sm text-muted-foreground mt-1">
              {result.score} / {result.total} points
            </p>
          </div>
          <div className="mt-2 text-xs text-muted-foreground">
            Passing score: {quizData.passingScore}%
          </div>
          <div className="flex gap-3 mt-6">
            <Link href="/quizzes" className="btn-secondary flex-1 justify-center">Back to Quizzes</Link>
            <Link href={`/quizzes/${params.id}`} className="btn-primary flex-1 justify-center">Retry</Link>
          </div>
        </div>
      </div>
    );
  }

  const isLast = currentQ === quizData.questions.length - 1;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Link href="/quizzes" className="hover:text-foreground transition-colors">Quizzes</Link>
            <span>/</span>
            <span className="text-foreground font-medium">{quizData.title}</span>
          </div>
          <h1 className="text-xl font-bold">{quizData.title}</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium ${
            timeLeft < 300 ? "bg-red-50 dark:bg-red-500/10 text-red-600 animate-pulse" : "bg-muted"
          }`}>
            <Clock className="w-4 h-4" />
            {formatTime(timeLeft)}
          </div>
          <div className="text-sm text-muted-foreground">
            {answeredCount}/{quizData.questions.length} answered
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Question */}
        <div className="lg:col-span-3">
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-medium text-muted-foreground">
                Question {currentQ + 1} of {quizData.questions.length}
              </span>
              <span className="text-xs font-medium text-primary">{question.points} points</span>
            </div>
            <h2 className="text-lg font-semibold mb-5">{question.text}</h2>

            <div className="space-y-3">
              {question.options.map((option, i) => {
                const isMCQ = question.type === "MCQ";
                const currentAnswer = answers[question.id];
                const isSelected = isMCQ
                  ? currentAnswer === option
                  : Array.isArray(currentAnswer) && currentAnswer.includes(option);

                const toggleMultiple = (opt: string) => {
                  const current = (answers[question.id] as string[]) || [];
                  const next = current.includes(opt)
                    ? current.filter((v) => v !== opt)
                    : [...current, opt];
                  handleAnswer(question.id, next);
                };

                return (
                  <button
                    key={i}
                    onClick={() => {
                      if (isMCQ) {
                        handleAnswer(question.id, option);
                      } else {
                        toggleMultiple(option);
                      }
                    }}
                    className={`w-full flex items-center gap-3 p-4 rounded-xl border text-sm text-left transition-all ${
                      isSelected
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-input hover:border-muted-foreground"
                    }`}
                  >
                    <div className={`w-5 h-5 shrink-0 rounded-${isMCQ ? "full" : "lg"} border-2 flex items-center justify-center ${
                      isSelected ? "border-primary" : "border-input"
                    }`}>
                      {isSelected && (
                        <div className={`${isMCQ ? "w-2.5 h-2.5 rounded-full bg-primary" : "w-3 h-3 rounded-[3px] bg-primary"}`} />
                      )}
                    </div>
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between mt-8 pt-4 border-t border-border">
              <button
                onClick={() => setCurrentQ((q) => Math.max(0, q - 1))}
                disabled={currentQ === 0}
                className="btn-secondary disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              {isLast ? (
                <button onClick={handleSubmit} className="btn-primary">
                  <CheckCircle className="w-4 h-4" /> Submit Quiz
                </button>
              ) : (
                <button
                  onClick={() => setCurrentQ((q) => Math.min(quizData.questions.length - 1, q + 1))}
                  className="btn-primary"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Question Nav */}
        <div className="card p-4 h-fit">
          <h3 className="font-semibold text-sm mb-3">Questions</h3>
          <div className="grid grid-cols-5 gap-2">
            {quizData.questions.map((q, i) => {
              const isAnswered = !!answers[q.id];
              const isActive = i === currentQ;
              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentQ(i)}
                  className={`w-9 h-9 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? "bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2"
                      : isAnswered
                        ? "bg-green-50 dark:bg-green-500/10 text-green-600"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-green-50 dark:bg-green-500/10 border border-green-200" />
              Answered
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-muted border border-input" />
              Unanswered
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-border">
            <button
              onClick={handleSubmit}
              className="btn-primary w-full justify-center text-xs"
            >
              Submit Quiz
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
