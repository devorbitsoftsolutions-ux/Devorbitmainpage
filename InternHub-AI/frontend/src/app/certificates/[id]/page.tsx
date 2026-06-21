"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Award, Download, Share2, CheckCircle, ArrowLeft,
} from "lucide-react";

const certificateData = {
  id: "1",
  certificateId: "CERT-2025-001",
  internName: "Alex Chen",
  courseName: "Web Development",
  completionDate: "December 15, 2025",
  description: "Has successfully completed all modules, projects, and assessments demonstrating proficiency in modern web development technologies including React, Next.js, and TypeScript.",
};

export default function CertificateViewPage() {
  const params = useParams();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/certificates" className="hover:text-foreground transition-colors">Certificates</Link>
        <span>/</span>
        <span className="text-foreground font-medium">{certificateData.courseName}</span>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{certificateData.courseName} Certificate</h1>
          <p className="text-muted-foreground mt-1">View and download your certificate</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary">
            <Share2 className="w-4 h-4" /> Share
          </button>
          <button className="btn-primary">
            <Download className="w-4 h-4" /> Download PDF
          </button>
        </div>
      </div>

      {/* Certificate Design */}
      <div className="flex justify-center py-8">
        <div className="w-[800px] max-w-full bg-white dark:bg-slate-900 rounded-2xl border-2 border-primary/20 shadow-xl overflow-hidden">
          {/* Top Border */}
          <div className="h-2 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

          <div className="p-12 text-center space-y-6">
            {/* Logo */}
            <div className="flex justify-center">
              <div className="w-20 h-20 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <Award className="w-10 h-10" />
              </div>
            </div>

            {/* Title */}
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground font-medium">Certificate of Completion</p>
              <h2 className="text-3xl font-bold mt-3 text-foreground">Web Development</h2>
            </div>

            {/* Awarded To */}
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">This certifies that</p>
              <p className="text-2xl font-bold text-primary">{certificateData.internName}</p>
              <p className="text-sm text-muted-foreground">has successfully completed the course</p>
            </div>

            {/* Description */}
            <p className="text-sm text-muted-foreground max-w-lg mx-auto leading-relaxed">
              {certificateData.description}
            </p>

            {/* Date & ID */}
            <div className="flex items-center justify-center gap-12 pt-6 border-t border-border">
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Completion Date</p>
                <p className="text-sm font-semibold">{certificateData.completionDate}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Certificate ID</p>
                <p className="text-sm font-semibold font-mono">{certificateData.certificateId}</p>
              </div>
            </div>

            {/* Verify Badge */}
            <div className="flex items-center justify-center gap-2 text-sm text-green-600">
              <CheckCircle className="w-4 h-4" />
              <span>Verified by InternHub AI</span>
            </div>

            {/* Verify Link */}
            <Link
              href={`/verify/${params.id}`}
              className="inline-flex items-center gap-1.5 text-xs text-primary font-medium hover:underline"
            >
              <CheckCircle className="w-3.5 h-3.5" /> Verify this certificate
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
