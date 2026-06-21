"use client";

import { useParams } from "next/navigation";
import {
  Award, CheckCircle, Shield,
} from "lucide-react";

const certificateData = {
  id: "1",
  certificateId: "CERT-2025-001",
  internName: "Alex Chen",
  courseName: "Web Development",
  completionDate: "December 15, 2025",
  description: "Has successfully completed all modules, projects, and assessments demonstrating proficiency in modern web development technologies including React, Next.js, and TypeScript.",
  status: "valid" as const,
  issuedBy: "InternHub AI",
  verifiedAt: new Date().toISOString(),
};

export default function VerifyCertificatePage() {
  const params = useParams();
  const isValid = certificateData.status === "valid";

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-slate-900 dark:via-slate-950 dark:to-indigo-950 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl space-y-6 animate-fade-in">
        {/* Verification Status */}
        {isValid && (
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-full bg-green-50 dark:bg-green-500/10 flex items-center justify-center mx-auto">
              <Shield className="w-8 h-8 text-green-500" />
            </div>
            <h1 className="text-2xl font-bold text-green-600 dark:text-green-400">Certificate Verified</h1>
            <p className="text-muted-foreground">This certificate is valid and authentic</p>
          </div>
        )}

        {!isValid && (
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center mx-auto">
              <Shield className="w-8 h-8 text-red-500" />
            </div>
            <h1 className="text-2xl font-bold text-red-600">Certificate Not Found</h1>
            <p className="text-muted-foreground">This certificate could not be verified</p>
          </div>
        )}

        {/* Certificate Display */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 shadow-xl overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

          <div className="p-10 text-center space-y-5">
            {/* Logo */}
            <div className="flex justify-center">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <Award className="w-8 h-8" />
              </div>
            </div>

            <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground font-medium">Certificate of Completion</p>
            <h2 className="text-2xl font-bold">{certificateData.courseName}</h2>

            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">This certifies that</p>
              <p className="text-xl font-bold text-primary">{certificateData.internName}</p>
            </div>

            <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
              {certificateData.description}
            </p>

            {/* Metadata */}
            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-border">
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Completion Date</p>
                <p className="text-sm font-semibold">{certificateData.completionDate}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Certificate ID</p>
                <p className="text-sm font-semibold font-mono">{certificateData.certificateId}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Issued By</p>
                <p className="text-sm font-semibold">{certificateData.issuedBy}</p>
              </div>
            </div>

            {isValid && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-50 dark:bg-green-500/10 text-green-600 text-sm font-medium">
                <CheckCircle className="w-4 h-4" />
                This certificate is valid
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground">
          Certificate verification provided by InternHub AI &mdash; {new Date().toLocaleDateString()}
        </p>
      </div>
    </div>
  );
}
