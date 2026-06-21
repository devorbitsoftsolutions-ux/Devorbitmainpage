"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  BookOpen, PlayCircle, FileText, HelpCircle, Code2,
  ChevronLeft, Lock, CheckCircle, Clock, ArrowRight,
  Users, Star, Download, ExternalLink,
} from "lucide-react";

const course = {
  id: "1",
  title: "Web Development",
  description: "Master modern web development with React, Next.js, and TypeScript. This comprehensive course covers everything from fundamentals to advanced patterns used in production applications.",
  level: "Beginner",
  duration: "8 weeks",
  enrolled: 342,
  rating: 4.8,
  mentor: "John Mentor",
  modules: [
    {
      id: "m1", title: "Introduction to Web Development", order: 1, isLocked: false, lessons: [
        { id: "l1", title: "Welcome to the Course", type: "video", duration: 180, completed: true },
        { id: "l2", title: "How the Web Works", type: "reading", duration: 300, completed: true },
        { id: "l3", title: "Setting Up Your Environment", type: "video", duration: 420, completed: true },
        { id: "l4", title: "Module 1 Quiz", type: "quiz", duration: 600, completed: false },
      ],
    },
    {
      id: "m2", title: "HTML & CSS Fundamentals", order: 2, isLocked: false, lessons: [
        { id: "l5", title: "HTML Document Structure", type: "reading", duration: 240, completed: false },
        { id: "l6", title: "CSS Selectors & Properties", type: "video", duration: 540, completed: false },
        { id: "l7", title: "Responsive Design", type: "coding", duration: 900, completed: false },
        { id: "l8", title: "Module 2 Quiz", type: "quiz", duration: 600, completed: false },
      ],
    },
    {
      id: "m3", title: "JavaScript Basics", order: 3, isLocked: true, lessons: [
        { id: "l9", title: "Variables & Data Types", type: "video", duration: 360, completed: false },
        { id: "l10", title: "Functions & Scope", type: "reading", duration: 300, completed: false },
      ],
    },
    {
      id: "m4", title: "React Fundamentals", order: 4, isLocked: true, lessons: [],
    },
  ],
};

const lessons = course.modules.flatMap((m) => m.lessons);
const completedLessons = lessons.filter((l) => l.completed).length;
const totalProgress = Math.round((completedLessons / lessons.length) * 100);

const lessonIcon: Record<string, any> = {
  video: PlayCircle,
  reading: FileText,
  quiz: HelpCircle,
  coding: Code2,
};

export default function CourseDetail() {
  const params = useParams();
  const [expandedModule, setExpandedModule] = useState<string | null>("m1");

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/courses" className="hover:text-foreground transition-colors">Courses</Link>
        <span>/</span>
        <span className="text-foreground font-medium">{course.title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Hero */}
          <div className="card p-6">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-medium rounded-md">{course.level}</span>
                  <span className="px-2 py-0.5 bg-green-50 dark:bg-green-500/10 text-green-600 text-[10px] font-medium rounded-md">{course.duration}</span>
                </div>
                <h1 className="text-2xl font-bold">{course.title}</h1>
                <p className="text-sm text-muted-foreground mt-2 max-w-xl">{course.description}</p>
                <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="w-4 h-4" /> {course.enrolled} enrolled</span>
                  <span className="flex items-center gap-1"><Star className="w-4 h-4 fill-yellow-400 text-yellow-400" /> {course.rating}</span>
                  <span className="flex items-center gap-1"><BookOpen className="w-4 h-4" /> {course.modules.length} modules</span>
                </div>
                <div className="flex items-center gap-3 mt-4">
                  <Link href={`/courses/${params.id}/learn`} className="btn-primary">
                    <PlayCircle className="w-4 h-4" /> Continue Learning
                  </Link>
                  <button className="btn-secondary">
                    <Download className="w-4 h-4" /> Resources
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Progress */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-semibold">Your Progress</h2>
              <span className="text-sm text-muted-foreground">{completedLessons}/{lessons.length} lessons</span>
            </div>
            <div className="h-2.5 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${totalProgress}%` }} />
            </div>
          </div>

          {/* Modules */}
          <div className="space-y-3">
            {course.modules.map((mod) => {
              const isExpanded = expandedModule === mod.id;
              const modCompleted = mod.lessons.filter((l) => l.completed).length;
              return (
                <div key={mod.id} className="card overflow-hidden">
                  <button
                    onClick={() => setExpandedModule(isExpanded ? null : mod.id)}
                    className="w-full p-4 flex items-center justify-between hover:bg-muted/50 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      {mod.isLocked ? (
                        <Lock className="w-5 h-5 text-muted-foreground" />
                      ) : isExpanded ? (
                        <ChevronLeft className="w-5 h-5 text-primary -rotate-90 transition-transform" />
                      ) : (
                        <ChevronLeft className="w-5 h-5 text-muted-foreground transition-transform" />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground font-mono">Module {mod.order}</span>
                          {mod.isLocked && <Lock className="w-3 h-3 text-muted-foreground" />}
                        </div>
                        <h3 className={`font-semibold ${mod.isLocked ? "text-muted-foreground" : ""}`}>
                          {mod.title}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {mod.lessons.length} lessons · {modCompleted}/{mod.lessons.length} completed
                        </p>
                      </div>
                    </div>
                    {mod.isLocked ? (
                      <span className="text-xs text-muted-foreground">Locked</span>
                    ) : (
                      <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${(modCompleted / mod.lessons.length) * 100}%` }} />
                      </div>
                    )}
                  </button>

                  {isExpanded && !mod.isLocked && (
                    <div className="divide-y divide-border border-t border-border">
                      {mod.lessons.map((lesson) => {
                        const Icon = lessonIcon[lesson.type] || FileText;
                        return (
                          <Link
                            key={lesson.id}
                            href={`/lessons/${lesson.id}`}
                            className="flex items-center justify-between p-4 pl-14 hover:bg-muted/50 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <Icon className={`w-4 h-4 ${lesson.completed ? "text-green-500" : "text-muted-foreground"}`} />
                              <div>
                                <p className={`text-sm ${lesson.completed ? "text-muted-foreground line-through" : ""}`}>
                                  {lesson.title}
                                </p>
                                <p className="text-xs text-muted-foreground capitalize">{lesson.type} · {Math.round(lesson.duration / 60)} min</p>
                              </div>
                            </div>
                            {lesson.completed ? (
                              <CheckCircle className="w-4 h-4 text-green-500" />
                            ) : (
                              <ArrowRight className="w-4 h-4 text-muted-foreground" />
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Course Info */}
          <div className="card p-5">
            <h3 className="font-semibold mb-3">Course Info</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Mentor</span>
                <span className="font-medium">{course.mentor}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Level</span>
                <span className="font-medium">{course.level}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Duration</span>
                <span className="font-medium">{course.duration}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Total Lessons</span>
                <span className="font-medium">{lessons.length}</span>
              </div>
            </div>
          </div>

          {/* Mentor */}
          <div className="card p-5">
            <h3 className="font-semibold mb-3">Your Mentor</h3>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold">
                JM
              </div>
              <div>
                <p className="font-medium">{course.mentor}</p>
                <p className="text-xs text-muted-foreground">Senior Developer</p>
                <Link href="/messages" className="text-xs text-primary font-medium mt-1 block">Send Message</Link>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card p-5">
            <h3 className="font-semibold mb-3">Quick Actions</h3>
            <div className="space-y-2">
              <Link href={`/courses/${params.id}/workspace`} className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted text-sm transition-colors">
                <Code2 className="w-4 h-4" /> Launch Workspace
              </Link>
              <Link href={`/courses/${params.id}/resources`} className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted text-sm transition-colors">
                <Download className="w-4 h-4" /> Resources
              </Link>
              <Link href={`/courses/${params.id}/discussions`} className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted text-sm transition-colors">
                <HelpCircle className="w-4 h-4" /> Discussions
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
