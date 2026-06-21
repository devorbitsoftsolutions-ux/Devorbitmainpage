"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Play, ChevronLeft, ChevronRight, CheckCircle, FileText,
  MessageSquare, Download, Clock, BookOpen,
} from "lucide-react";

const lessonData = {
  id: "l1",
  title: "Understanding React Components",
  moduleTitle: "React Fundamentals",
  courseId: "1",
  courseTitle: "Web Development",
  duration: 1800,
  content: `
    <h2>What are React Components?</h2>
    <p>React components are the building blocks of any React application. A component is a self-contained piece of UI that manages its own content, state, and behavior. Components allow you to split the UI into independent, reusable pieces and think about each piece in isolation.</p>
    
    <h3>Functional Components</h3>
    <p>Modern React development uses functional components — plain JavaScript functions that return JSX. With the introduction of Hooks in React 16.8, functional components can now manage state and side effects just like class components.</p>
    
    <pre><code>function Welcome({ name }) {
      return &lt;h1&gt;Hello, {name}!&lt;/h1&gt;;
    }</code></pre>

    <h3>Component Composition</h3>
    <p>Components can be composed together to build complex UIs. A parent component can render child components and pass data to them via props. This compositional model makes React applications easy to reason about and maintain.</p>

    <h3>Props and State</h3>
    <p><strong>Props</strong> are read-only data passed from parent to child components. They allow components to be dynamic and reusable with different configurations.</p>
    <p><strong>State</strong> is internal data that a component manages. When state changes, React automatically re-renders the component to reflect the new data in the UI.</p>

    <h3>Key Concepts</h3>
    <ul>
      <li><strong>Single Responsibility:</strong> Each component should do one thing well</li>
      <li><strong>Reusability:</strong> Design components to be reused across your application</li>
      <li><strong>Encapsulation:</strong> Components manage their own structure, style, and behavior</li>
      <li><strong>Composability:</strong> Build complex UIs by combining simpler components</li>
    </ul>

    <h3>Best Practices</h3>
    <p>Keep components focused and small. Extract reusable pieces into their own components. Use meaningful names that describe what the component renders. Avoid deep nesting of components — prefer composition over inheritance.</p>
  `,
  transcript: "Welcome to this lesson on React Components. In this session, we'll explore the fundamental building blocks of React applications. We'll start by understanding what components are and why they're important, then dive into functional components, props, state, and best practices for building maintainable component hierarchies.",
  resources: [
    { title: "React Official Documentation", type: "Link", url: "#" },
    { title: "Component Design Patterns", type: "PDF", url: "#" },
    { title: "React Hooks Cheatsheet", type: "PDF", url: "#" },
    { title: "Example Project - Todo App", type: "Code", url: "#" },
  ],
};

const relatedLessons = [
  { id: "prev", title: "Introduction to JSX", completed: true },
  { id: "current", title: "Understanding React Components", completed: false },
  { id: "next", title: "State Management with Hooks", completed: false },
];

export default function LessonPage() {
  const params = useParams();
  const [activeTab, setActiveTab] = useState<"notes" | "transcript" | "resources">("notes");
  const [isPlaying, setIsPlaying] = useState(false);
  const [completed, setCompleted] = useState(false);

  const currentLesson = relatedLessons.find((l) => l.id === params.id) || relatedLessons[1];
  const currentIndex = relatedLessons.findIndex((l) => l.id === params.id);
  const prevLesson = currentIndex > 0 ? relatedLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex < relatedLessons.length - 1 ? relatedLessons[currentIndex + 1] : null;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/courses" className="hover:text-foreground transition-colors">Courses</Link>
        <span>/</span>
        <Link href={`/courses/${lessonData.courseId}`} className="hover:text-foreground transition-colors">{lessonData.courseTitle}</Link>
        <span>/</span>
        <span className="text-foreground font-medium">{lessonData.title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Video Player */}
          <div className="card overflow-hidden">
            <div className="aspect-video bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800 relative flex items-center justify-center">
              <div className="absolute inset-0 bg-black/20" />
              {!isPlaying ? (
                <button
                  onClick={() => setIsPlaying(true)}
                  className="w-20 h-20 rounded-full bg-white/90 flex items-center justify-center shadow-xl hover:scale-105 transition-transform"
                >
                  <Play className="w-8 h-8 text-primary ml-1" />
                </button>
              ) : (
                <div className="text-center text-white">
                  <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-3">
                    <Play className="w-8 h-8 ml-1" />
                  </div>
                  <p className="text-sm font-medium">Video playing...</p>
                </div>
              )}
              <div className="absolute top-4 left-4">
                <span className="px-3 py-1 bg-white/20 backdrop-blur-sm rounded-full text-xs font-medium text-white flex items-center gap-1.5">
                  <Clock className="w-3 h-3" /> {Math.floor(lessonData.duration / 60)} min
                </span>
              </div>
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{lessonData.moduleTitle}</p>
                  <h1 className="text-xl font-bold mt-0.5">{lessonData.title}</h1>
                </div>
                <button
                  onClick={() => setCompleted(!completed)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    completed
                      ? "bg-green-50 dark:bg-green-500/10 text-green-600"
                      : "bg-primary/10 text-primary hover:bg-primary/20"
                  }`}
                >
                  <CheckCircle className={`w-4 h-4 ${completed ? "fill-green-500 text-white" : ""}`} />
                  {completed ? "Completed" : "Mark as Complete"}
                </button>
              </div>
            </div>
          </div>

          {/* Content Area */}
          <div className="card p-6">
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <div className="bg-blue-50 dark:bg-blue-500/5 rounded-xl p-6 border border-blue-100 dark:border-blue-500/10">
                <h2 className="text-lg font-bold text-blue-800 dark:text-blue-300 mb-3">Lesson Content</h2>
                <div className="text-blue-700 dark:text-blue-200 space-y-4 text-sm leading-relaxed">
                  <h3 className="text-base font-semibold text-blue-800 dark:text-blue-300">What are React Components?</h3>
                  <p>React components are the building blocks of any React application. A component is a self-contained piece of UI that manages its own content, state, and behavior. Components allow you to split the UI into independent, reusable pieces and think about each piece in isolation.</p>

                  <h3 className="text-base font-semibold text-blue-800 dark:text-blue-300">Functional Components</h3>
                  <p>Modern React development uses functional components — plain JavaScript functions that return JSX. With the introduction of Hooks in React 16.8, functional components can now manage state and side effects just like class components.</p>

                  <div className="bg-blue-100 dark:bg-blue-500/10 rounded-lg p-4 font-mono text-xs">
                    <code>{`function Welcome({ name }) {\n  return <h1>Hello, {name}!</h1>;\n}`}</code>
                  </div>

                  <h3 className="text-base font-semibold text-blue-800 dark:text-blue-300">Component Composition</h3>
                  <p>Components can be composed together to build complex UIs. A parent component can render child components and pass data to them via props. This compositional model makes React applications easy to reason about and maintain.</p>

                  <h3 className="text-base font-semibold text-blue-800 dark:text-blue-300">Props and State</h3>
                  <p><strong>Props</strong> are read-only data passed from parent to child components. They allow components to be dynamic and reusable with different configurations.</p>
                  <p><strong>State</strong> is internal data that a component manages. When state changes, React automatically re-renders the component to reflect the new data in the UI.</p>

                  <h3 className="text-base font-semibold text-blue-800 dark:text-blue-300">Key Concepts</h3>
                  <ul className="list-disc pl-5 space-y-1">
                    <li><strong>Single Responsibility:</strong> Each component should do one thing well</li>
                    <li><strong>Reusability:</strong> Design components to be reused across your application</li>
                    <li><strong>Encapsulation:</strong> Components manage their own structure, style, and behavior</li>
                    <li><strong>Composability:</strong> Build complex UIs by combining simpler components</li>
                  </ul>

                  <h3 className="text-base font-semibold text-blue-800 dark:text-blue-300">Best Practices</h3>
                  <p>Keep components focused and small. Extract reusable pieces into their own components. Use meaningful names that describe what the component renders. Avoid deep nesting of components — prefer composition over inheritance.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between">
            {prevLesson ? (
              <Link
                href={`/lessons/${prevLesson.id}`}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-input bg-background text-sm font-medium hover:bg-muted transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                {prevLesson.title}
              </Link>
            ) : (
              <div />
            )}
            {nextLesson ? (
              <Link
                href={`/lessons/${nextLesson.id}`}
                className="btn-primary"
              >
                {nextLesson.title}
                <ChevronRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                href={`/courses/${lessonData.courseId}`}
                className="btn-primary"
              >
                Complete Course
                <CheckCircle className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Tabs */}
          <div className="card p-0">
            <div className="flex border-b border-border">
              {(["notes", "transcript", "resources"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 px-3 py-3 text-xs font-medium capitalize transition-colors ${
                    activeTab === tab
                      ? "text-primary border-b-2 border-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <div className="p-4 max-h-[500px] overflow-y-auto">
              {activeTab === "notes" && (
                <div className="space-y-3 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground">Your Notes</p>
                  <textarea
                    className="w-full h-32 p-3 rounded-lg border border-input bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                    placeholder="Type your notes here..."
                  />
                  <button className="btn-primary w-full justify-center text-xs">Save Notes</button>
                </div>
              )}
              {activeTab === "transcript" && (
                <div className="space-y-3 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground">Video Transcript</p>
                  <p className="leading-relaxed">{lessonData.transcript}</p>
                </div>
              )}
              {activeTab === "resources" && (
                <div className="space-y-2">
                  <p className="font-medium text-foreground text-sm">Lesson Resources</p>
                  {lessonData.resources.map((r, i) => (
                    <a
                      key={i}
                      href={r.url}
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors"
                    >
                      <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{r.title}</p>
                        <p className="text-xs text-muted-foreground">{r.type}</p>
                      </div>
                      <Download className="w-4 h-4 text-muted-foreground shrink-0" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Lesson List */}
          <div className="card p-4">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              Lesson Progress
            </h3>
            <div className="space-y-2">
              {relatedLessons.map((lesson, i) => (
                <Link
                  key={lesson.id}
                  href={`/lessons/${lesson.id}`}
                  className={`flex items-center gap-3 p-2.5 rounded-lg text-sm transition-colors ${
                    lesson.id === params.id
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-muted"
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                    lesson.completed
                      ? "bg-green-100 dark:bg-green-500/10 text-green-600"
                      : lesson.id === params.id
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                  }`}>
                    {lesson.completed ? <CheckCircle className="w-3.5 h-3.5" /> : i + 1}
                  </div>
                  <span className={`truncate ${lesson.id === params.id ? "font-medium" : ""}`}>
                    {lesson.title}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
