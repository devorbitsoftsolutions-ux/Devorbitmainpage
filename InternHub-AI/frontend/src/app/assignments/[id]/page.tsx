"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FileText, Clock, Upload, Github, ChevronLeft,
  Download, CheckCircle, AlertCircle,
} from "lucide-react";

const assignmentData = {
  id: "1",
  title: "HTML Portfolio Page",
  course: "Web Development",
  dueDate: "Jan 15, 2026",
  maxMarks: 100,
  description: "Create a personal portfolio page using HTML5 and CSS3. Your portfolio should showcase your skills, projects, and provide a way for potential employers to contact you.",
  instructions: `
    1. Create a semantic HTML structure with header, navigation, main content, and footer sections
    2. Include a hero section with your name and tagline
    3. Add a skills section with progress bars or icons
    4. Create a projects gallery with at least 3 project cards
    5. Add a contact form with name, email, and message fields
    6. Style everything with CSS using flexbox/grid for layout
    7. Ensure the page is fully responsive
    8. Use CSS custom properties for consistent theming
  `,
  rubric: [
    { criterion: "HTML Semantics", weight: "20%", description: "Proper use of semantic HTML5 elements and accessibility attributes" },
    { criterion: "CSS Styling", weight: "25%", description: "Visual design, use of CSS Grid/Flexbox, responsive layout" },
    { criterion: "Content Quality", weight: "20%", description: "Quality and completeness of portfolio content" },
    { criterion: "Responsiveness", weight: "20%", description: "Mobile-first approach, works on all screen sizes" },
    { criterion: "Code Quality", weight: "15%", description: "Clean, well-organized, properly indented code" },
  ],
  previousSubmissions: [
    { id: "s1", submittedAt: "Dec 28, 2025", status: "Graded", marks: 82, feedback: "Great semantic structure! Improve responsive design on mobile." },
    { id: "s2", submittedAt: "Dec 15, 2025", status: "Graded", marks: 65, feedback: "Good start but needs more work on layout and styling." },
  ],
};

export default function AssignmentDetailPage() {
  const params = useParams();
  const [fileDragOver, setFileDragOver] = useState(false);
  const [githubUrl, setGithubUrl] = useState("");
  const [textSubmission, setTextSubmission] = useState("");
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/assignments" className="hover:text-foreground transition-colors">Assignments</Link>
        <span>/</span>
        <span className="text-foreground font-medium">{assignmentData.title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="card p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h1 className="text-xl font-bold">{assignmentData.title}</h1>
                <p className="text-sm text-muted-foreground mt-0.5">{assignmentData.course}</p>
              </div>
              <span className="text-xs text-muted-foreground">Due: {assignmentData.dueDate}</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">{assignmentData.description}</p>
          </div>

          {/* Instructions */}
          <div className="card p-6">
            <h2 className="font-semibold mb-3">Instructions</h2>
            <pre className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap font-sans">{assignmentData.instructions}</pre>
          </div>

          {/* Submission Area */}
          <div className="card p-6">
            <h2 className="font-semibold mb-4">Your Submission</h2>

            {submitted ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 rounded-full bg-green-50 dark:bg-green-500/10 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle className="w-8 h-8 text-green-500" />
                </div>
                <h3 className="font-semibold">Submission Received!</h3>
                <p className="text-sm text-muted-foreground mt-1">Your assignment has been submitted for review.</p>
                <button onClick={() => setSubmitted(false)} className="btn-secondary mt-4">Submit Again</button>
              </div>
            ) : (
              <div className="space-y-5">
                {/* File Upload */}
                <div
                  onDragOver={(e) => { e.preventDefault(); setFileDragOver(true); }}
                  onDragLeave={() => setFileDragOver(false)}
                  onDrop={(e) => { e.preventDefault(); setFileDragOver(false); }}
                  className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
                    fileDragOver ? "border-primary bg-primary/5" : "border-input hover:border-muted-foreground"
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3">
                    <Upload className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-medium">Drag & drop your files here</p>
                  <p className="text-xs text-muted-foreground mt-1">PDF, ZIP, DOC (Max 50MB)</p>
                  <button className="btn-secondary mt-3 text-xs">Browse Files</button>
                </div>

                {/* GitHub URL */}
                <div>
                  <label className="block text-sm font-medium mb-1.5">
                    <Github className="w-4 h-4 inline mr-1" /> GitHub Repository URL
                  </label>
                  <input
                    type="url"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username/repo"
                    className="w-full px-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>

                {/* Text Submission */}
                <div>
                  <label className="block text-sm font-medium mb-1.5">Notes / Comments</label>
                  <textarea
                    value={textSubmission}
                    onChange={(e) => setTextSubmission(e.target.value)}
                    placeholder="Add any notes or comments about your submission..."
                    rows={4}
                    className="w-full px-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                  />
                </div>

                <button
                  onClick={() => setSubmitted(true)}
                  className="btn-primary w-full justify-center"
                >
                  <Upload className="w-4 h-4" /> Submit Assignment
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Meta */}
          <div className="card p-5">
            <h3 className="font-semibold text-sm mb-3">Assignment Info</h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Course</span>
                <span className="font-medium">{assignmentData.course}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Due Date</span>
                <span className="font-medium">{assignmentData.dueDate}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Max Marks</span>
                <span className="font-medium">{assignmentData.maxMarks}</span>
              </div>
            </div>
          </div>

          {/* Rubric */}
          <div className="card p-5">
            <h3 className="font-semibold text-sm mb-3">Rubric</h3>
            <div className="space-y-3">
              {assignmentData.rubric.map((item, i) => (
                <div key={i} className="text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{item.criterion}</span>
                    <span className="text-xs text-primary font-medium">{item.weight}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Previous Submissions */}
          <div className="card p-5">
            <h3 className="font-semibold text-sm mb-3">Previous Submissions</h3>
            <div className="space-y-3">
              {assignmentData.previousSubmissions.map((sub) => (
                <div key={sub.id} className="p-3 rounded-lg bg-muted">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{sub.status}</span>
                    <span className="text-xs text-muted-foreground">{sub.marks}/{assignmentData.maxMarks}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{sub.submittedAt}</p>
                  <p className="text-xs text-muted-foreground mt-1 italic">&ldquo;{sub.feedback}&rdquo;</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
