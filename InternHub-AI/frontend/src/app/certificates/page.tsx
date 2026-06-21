"use client";

import Link from "next/link";
import {
  Award, Download, Share2, Lock, CheckCircle,
  ExternalLink, Search,
} from "lucide-react";

const certificates = [
  { id: "1", courseName: "Web Development", internName: "Alex Chen", date: "Dec 15, 2025", status: "Ready" as const },
  { id: "2", courseName: "Data Science Fundamentals", internName: "Sarah Kim", date: "Nov 20, 2025", status: "Ready" as const },
  { id: "3", courseName: "Full Stack Bootcamp", internName: "John Doe", date: "Oct 10, 2025", status: "Ready" as const },
  { id: "4", courseName: "AI & Machine Learning", internName: "Mike Ross", date: "Jan 5, 2026", status: "Locked" as const },
  { id: "5", courseName: "Mobile Development", internName: "Lisa Park", date: "Sep 8, 2025", status: "Ready" as const },
  { id: "6", courseName: "Python Programming", internName: "Alex Chen", date: "Aug 22, 2025", status: "Ready" as const },
  { id: "7", courseName: "Cloud Computing", internName: "Emily Wang", date: "Feb 1, 2026", status: "Locked" as const },
  { id: "8", courseName: "DevOps Fundamentals", internName: "James Wilson", date: "Jul 15, 2025", status: "Ready" as const },
];

const statusStyles: Record<string, string> = {
  Ready: "bg-green-50 dark:bg-green-500/10 text-green-600",
  Locked: "bg-slate-100 dark:bg-slate-800 text-slate-500",
};

export default function CertificatesPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Certificates</h1>
          <p className="text-muted-foreground mt-1">View and download your earned certificates</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search certificates..."
            className="w-64 pl-10 pr-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      {/* Certificate Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {certificates.map((cert) => {
          const isLocked = cert.status === "Locked";
          return (
            <div
              key={cert.id}
              className={`card p-5 ${isLocked ? "opacity-60" : "card-hover"}`}
            >
              <div className="relative">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-3 ${
                  isLocked ? "bg-muted text-muted-foreground" : "bg-amber-50 dark:bg-amber-500/10 text-amber-600"
                }`}>
                  {isLocked ? <Lock className="w-6 h-6" /> : <Award className="w-6 h-6" />}
                </div>
                {isLocked && (
                  <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-muted flex items-center justify-center">
                    <Lock className="w-3.5 h-3.5 text-muted-foreground" />
                  </div>
                )}
              </div>
              <h3 className="font-semibold">{cert.courseName}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{cert.internName}</p>
              <p className="text-xs text-muted-foreground">{cert.date}</p>
              <div className="flex items-center gap-2 mt-3">
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-medium ${statusStyles[cert.status]}`}>
                  {cert.status}
                </span>
              </div>
              {!isLocked && (
                <div className="flex gap-2 mt-4 pt-4 border-t border-border">
                  <Link
                    href={`/certificates/${cert.id}`}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" /> PDF
                  </Link>
                  <button className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted text-muted-foreground text-xs font-medium hover:bg-muted/80 transition-colors">
                    <Share2 className="w-3.5 h-3.5" /> Share
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Verification Note */}
      <div className="card p-5 bg-muted/50 border-dashed">
        <div className="flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium">Public Certificate Verification</p>
            <p className="text-xs text-muted-foreground mt-1">
              All certificates can be publicly verified at /verify/[certificate-id]. Share the verification link with employers to validate your credentials.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
