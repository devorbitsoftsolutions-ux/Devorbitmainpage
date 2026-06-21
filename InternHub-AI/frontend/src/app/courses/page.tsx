"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen, Search, Filter, Clock, Users, Star,
  Plus, GraduationCap, Layout, ChevronDown,
} from "lucide-react";

const courses = [
  { id: "1", title: "Web Development", description: "Master modern web development with React, Next.js, and TypeScript", level: "Beginner", duration: "8 weeks", enrolled: 342, rating: 4.8, mentor: "John Mentor", modules: 12, lessons: 48, image: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=400&h=250&fit=crop" },
  { id: "2", title: "Data Science Fundamentals", description: "Learn Python, statistics, and machine learning from scratch", level: "Intermediate", duration: "10 weeks", enrolled: 198, rating: 4.6, mentor: "Sarah Mentor", modules: 10, lessons: 40, image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=250&fit=crop" },
  { id: "3", title: "Full Stack Bootcamp", description: "Intensive program covering frontend, backend, and DevOps", level: "Advanced", duration: "12 weeks", enrolled: 156, rating: 4.9, mentor: "Mike Mentor", modules: 15, lessons: 60, image: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=400&h=250&fit=crop" },
  { id: "4", title: "AI & Machine Learning", description: "Deep dive into neural networks, NLP, and computer vision", level: "Expert", duration: "14 weeks", enrolled: 89, rating: 4.7, mentor: "Dr. AI", modules: 14, lessons: 56, image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=250&fit=crop" },
  { id: "5", title: "Mobile Development", description: "Build cross-platform apps with React Native", level: "Intermediate", duration: "8 weeks", enrolled: 124, rating: 4.5, mentor: "Lisa Mentor", modules: 8, lessons: 32, image: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=400&h=250&fit=crop" },
  { id: "6", title: "Python Programming", description: "Fundamentals of Python for beginners", level: "Beginner", duration: "6 weeks", enrolled: 445, rating: 4.8, mentor: "John Mentor", modules: 8, lessons: 32, image: "https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=400&h=250&fit=crop" },
];

export default function CoursesPage() {
  const [search, setSearch] = useState("");

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Courses</h1>
          <p className="text-muted-foreground mt-1">Browse and manage all courses</p>
        </div>
        <Link href="/courses/new" className="btn-primary">
          <Plus className="w-4 h-4" /> New Course
        </Link>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex gap-2">
          <select className="px-3 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            <option>All Levels</option>
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
            <option>Expert</option>
          </select>
          <button className="px-3 py-2.5 rounded-xl border border-input bg-background text-sm hover:bg-muted transition-colors">
            <Filter className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Course Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {courses.map((course) => (
          <Link key={course.id} href={`/courses/${course.id}`} className="card overflow-hidden card-hover group block">
            <div className="aspect-video bg-gradient-to-br from-blue-500 to-indigo-600 relative overflow-hidden">
              <div className="absolute inset-0 bg-black/20" />
              <div className="absolute top-3 left-3">
                <span className="px-2 py-1 bg-white/20 backdrop-blur-sm rounded-md text-[10px] font-medium text-white">
                  {course.level}
                </span>
              </div>
              <div className="absolute bottom-3 right-3">
                <span className="px-2 py-1 bg-white/20 backdrop-blur-sm rounded-md text-[10px] font-medium text-white flex items-center gap-1">
                  <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" /> {course.rating}
                </span>
              </div>
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center">
                  <GraduationCap className="w-6 h-6 text-primary" />
                </div>
              </div>
            </div>
            <div className="p-4">
              <h3 className="font-semibold">{course.title}</h3>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{course.description}</p>
              <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Layout className="w-3 h-3" /> {course.modules} modules</span>
                <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" /> {course.lessons} lessons</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {course.duration}</span>
              </div>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Users className="w-3 h-3" /> {course.enrolled} enrolled
                </span>
                <span className="text-xs font-medium text-primary">{course.mentor}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
