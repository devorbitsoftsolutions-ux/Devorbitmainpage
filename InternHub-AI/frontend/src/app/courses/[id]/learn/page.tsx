"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  PlayCircle, FileText, HelpCircle, Code2, CheckCircle,
  ChevronLeft, ChevronRight, Menu, Maximize2, BookOpen,
  Clock, Download, MessageSquare, List,
} from "lucide-react";

const course = {
  id: "1",
  title: "Web Development",
  modules: [
    {
      id: "m1", title: "Introduction to Web Development", order: 1, lessons: [
        { id: "l1", title: "Welcome to the Course", type: "video", duration: 180, completed: true },
        { id: "l2", title: "How the Web Works", type: "reading", duration: 300, completed: true },
        { id: "l3", title: "Setting Up Your Environment", type: "video", duration: 420, completed: true },
        { id: "l4", title: "Module 1 Quiz", type: "quiz", duration: 600, completed: false },
      ],
    },
    {
      id: "m2", title: "HTML & CSS Fundamentals", order: 2, lessons: [
        { id: "l5", title: "HTML Document Structure", type: "reading", duration: 240, completed: false },
        { id: "l6", title: "CSS Selectors & Properties", type: "video", duration: 540, completed: false },
        { id: "l7", title: "Responsive Design", type: "coding", duration: 900, completed: false },
        { id: "l8", title: "Module 2 Quiz", type: "quiz", duration: 600, completed: false },
      ],
    },
  ],
};

const allLessons = course.modules.flatMap((m) => m.lessons);

const lessonIcon: Record<string, any> = {
  video: PlayCircle,
  reading: FileText,
  quiz: HelpCircle,
  coding: Code2,
};

export default function CourseLearn() {
  const params = useParams();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0);

  const current = allLessons[currentLessonIndex];
  const Icon = lessonIcon[current.type] || FileText;
  const prevLesson = currentLessonIndex > 0 ? allLessons[currentLessonIndex - 1] : null;
  const nextLesson = currentLessonIndex < allLessons.length - 1 ? allLessons[currentLessonIndex + 1] : null;

  return (
    <div className="flex h-screen bg-background">
      {/* Lesson Sidebar */}
      <div className={`${sidebarOpen ? "w-72" : "w-0"} transition-all duration-300 border-r border-border bg-card overflow-hidden flex flex-col`}>
        {sidebarOpen && (
          <>
            <div className="p-4 border-b border-border">
              <Link href={`/courses/${params.id}`} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2">
                <ChevronLeft className="w-4 h-4" /> Back to Course
              </Link>
              <h2 className="font-semibold text-sm">{course.title}</h2>
            </div>
            <div className="flex-1 overflow-y-auto">
              {course.modules.map((mod) => (
                <div key={mod.id}>
                  <div className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider bg-muted/50">
                    {mod.title}
                  </div>
                  {mod.lessons.map((lesson) => {
                    const LIcon = lessonIcon[lesson.type] || FileText;
                    const isCurrent = lesson.id === current.id;
                    return (
                      <button
                        key={lesson.id}
                        onClick={() => {
                          const idx = allLessons.findIndex((l) => l.id === lesson.id);
                          if (idx >= 0) setCurrentLessonIndex(idx);
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                          isCurrent
                            ? "bg-primary/10 text-primary border-l-2 border-primary"
                            : lesson.completed
                            ? "text-muted-foreground hover:bg-muted/50"
                            : "hover:bg-muted/50"
                        }`}
                      >
                        <LIcon className={`w-4 h-4 shrink-0 ${lesson.completed ? "text-green-500" : ""}`} />
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm truncate ${isCurrent ? "font-medium" : ""}`}>{lesson.title}</p>
                          <p className="text-xs text-muted-foreground capitalize">{lesson.type} · {Math.round(lesson.duration / 60)} min</p>
                        </div>
                        {lesson.completed && <CheckCircle className="w-3.5 h-3.5 text-green-500 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <div className="h-14 border-b border-border flex items-center justify-between px-4 bg-background/80 backdrop-blur-xl">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg hover:bg-muted transition-colors">
            <List className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{current.title}</span>
            <span className="hidden sm:inline">· {currentLessonIndex + 1} of {allLessons.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <button className="p-2 rounded-lg hover:bg-muted transition-colors"><Download className="w-4 h-4" /></button>
            <button className="p-2 rounded-lg hover:bg-muted transition-colors"><MessageSquare className="w-4 h-4" /></button>
            <button className="p-2 rounded-lg hover:bg-muted transition-colors"><Maximize2 className="w-4 h-4" /></button>
          </div>
        </div>

        {/* Video / Content Area */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto p-6">
            {/* Video placeholder */}
            {current.type === "video" && (
              <div className="aspect-video bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl flex items-center justify-center mb-6">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-3 cursor-pointer hover:bg-white/30 transition-colors">
                    <PlayCircle className="w-8 h-8 text-white" />
                  </div>
                  <p className="text-white/60 text-sm">Video Lesson</p>
                </div>
              </div>
            )}

            {current.type === "reading" && (
              <div className="prose prose-slate dark:prose-invert max-w-none mb-6">
                <div className="card p-6">
                  <h2 className="text-xl font-bold mb-4">{current.title}</h2>
                  <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
                    <p>Welcome to this lesson on web development fundamentals. In this section, we will explore the core concepts that power the modern web.</p>
                    <h3 className="text-lg font-semibold text-foreground">Key Concepts</h3>
                    <p>The World Wide Web is built on a foundation of standards and protocols that enable millions of devices to communicate seamlessly. Understanding these fundamentals is crucial for any developer.</p>
                    <p>We'll cover HTTP protocol, client-server architecture, and how browsers render web pages. These concepts form the backbone of everything you'll build.</p>
                    <h3 className="text-lg font-semibold text-foreground">Practical Application</h3>
                    <p>As you progress through this course, you'll apply these concepts hands-on. Each module builds on the previous one, ensuring you develop a solid understanding before moving to advanced topics.</p>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
              <div>
                {prevLesson && (
                  <button
                    onClick={() => setCurrentLessonIndex(currentLessonIndex - 1)}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" /> {prevLesson.title}
                  </button>
                )}
              </div>
              <button className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2">
                <CheckCircle className="w-4 h-4" /> Mark as Complete
              </button>
              <div>
                {nextLesson && (
                  <button
                    onClick={() => setCurrentLessonIndex(currentLessonIndex + 1)}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {nextLesson.title} <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
