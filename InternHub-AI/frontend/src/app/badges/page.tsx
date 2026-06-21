"use client";

import {
  Award, Star, Zap, Code2, BookOpen, Users,
  Trophy, Target, Shield, Lightbulb, Rocket, Heart,
} from "lucide-react";

interface Badge {
  id: string;
  name: string;
  description: string;
  icon: any;
  color: string;
  bgColor: string;
  earned?: string;
}

const badges: Badge[] = [
  { id: "1", name: "Quick Starter", description: "Completed your first lesson", icon: Rocket, color: "text-blue-500", bgColor: "bg-blue-50 dark:bg-blue-500/10", earned: "Jan 5, 2026" },
  { id: "2", name: "Code Master", description: "Completed 10 coding challenges", icon: Code2, color: "text-green-500", bgColor: "bg-green-50 dark:bg-green-500/10", earned: "Jan 12, 2026" },
  { id: "3", name: "Knowledge Seeker", description: "Read 20 articles", icon: BookOpen, color: "text-purple-500", bgColor: "bg-purple-50 dark:bg-purple-500/10", earned: "Jan 20, 2026" },
  { id: "4", name: "Team Player", description: "Collaborated on 5 group projects", icon: Users, color: "text-orange-500", bgColor: "bg-orange-50 dark:bg-orange-500/10", earned: "Feb 1, 2026" },
  { id: "5", name: "Perfect Score", description: "Achieved 100% on any test", icon: Star, color: "text-yellow-500", bgColor: "bg-yellow-50 dark:bg-yellow-500/10", earned: "Feb 10, 2026" },
  { id: "6", name: "Streak Master", description: "7-day learning streak", icon: Zap, color: "text-amber-500", bgColor: "bg-amber-50 dark:bg-amber-500/10", earned: "Feb 15, 2026" },
  { id: "7", name: "Top Performer", description: "Ranked in top 10 of the leaderboard", icon: Trophy, color: "text-indigo-500", bgColor: "bg-indigo-50 dark:bg-indigo-500/10" },
  { id: "8", name: "Goal Crusher", description: "Completed all milestones in a course", icon: Target, color: "text-red-500", bgColor: "bg-red-50 dark:bg-red-500/10" },
  { id: "9", name: "Security Expert", description: "Passed the security certification", icon: Shield, color: "text-cyan-500", bgColor: "bg-cyan-50 dark:bg-cyan-500/10" },
  { id: "10", name: "Innovator", description: "Submitted a unique project idea", icon: Lightbulb, color: "text-violet-500", bgColor: "bg-violet-50 dark:bg-violet-500/10" },
  { id: "11", name: "Helping Hand", description: "Answered 25 discussion questions", icon: Heart, color: "text-rose-500", bgColor: "bg-rose-50 dark:bg-rose-500/10" },
  { id: "12", name: "Century Club", description: "Completed 100 lessons", icon: Award, color: "text-emerald-500", bgColor: "bg-emerald-50 dark:bg-emerald-500/10" },
];

export default function BadgesPage() {
  const earned = badges.filter((b) => b.earned);
  const locked = badges.filter((b) => !b.earned);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Badges & Achievements</h1>
          <p className="text-muted-foreground mt-1">Collect badges as you progress through your learning journey</p>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center">
            <Award className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Total Badges Earned</p>
            <p className="text-3xl font-bold">{earned.length} / {badges.length}</p>
            <div className="mt-2 h-2 w-48 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(earned.length / badges.length) * 100}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="font-semibold mb-3 flex items-center gap-2">
          <Award className="w-4 h-4 text-green-500" />
          Earned Badges ({earned.length})
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {earned.map((badge) => {
            const Icon = badge.icon;
            return (
              <div key={badge.id} className="card p-4 card-hover text-center">
                <div className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${badge.bgColor} ${badge.color}`}>
                  <Icon className="w-7 h-7" />
                </div>
                <h3 className="text-sm font-semibold mt-3">{badge.name}</h3>
                <p className="text-[10px] text-muted-foreground mt-0.5">{badge.description}</p>
                <p className="text-[10px] text-green-600 mt-2">Earned {badge.earned}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="font-semibold mb-3 flex items-center gap-2">
          <Award className="w-4 h-4 text-muted-foreground" />
          Locked Badges ({locked.length})
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {locked.map((badge) => {
            const Icon = badge.icon;
            return (
              <div key={badge.id} className="card p-4 text-center opacity-50 grayscale">
                <div className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${badge.bgColor} ${badge.color}`}>
                  <Icon className="w-7 h-7" />
                </div>
                <h3 className="text-sm font-semibold mt-3">{badge.name}</h3>
                <p className="text-[10px] text-muted-foreground mt-0.5">{badge.description}</p>
                <p className="text-[10px] text-muted-foreground mt-2">Locked</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
