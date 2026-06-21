"use client";

import { useState } from "react";
import {
  FileText, Download, ExternalLink, BookOpen,
  Code2, Wrench, BookMarked, Search, Filter,
} from "lucide-react";

interface Resource {
  id: string;
  title: string;
  description: string;
  icon: any;
  category: string;
  type: "pdf" | "link" | "template" | "tool";
  downloads: number;
}

const resources: Resource[] = [
  { id: "1", title: "JavaScript Cheat Sheet", description: "Comprehensive JS reference guide with examples", icon: FileText, category: "Documentation", type: "pdf", downloads: 1245 },
  { id: "2", title: "React Project Starter", description: "Boilerplate with routing, state management, and testing", icon: Code2, category: "Templates", type: "template", downloads: 892 },
  { id: "3", title: "VS Code Extensions Guide", description: "Essential extensions for web development", icon: Wrench, category: "Tools", type: "tool", downloads: 2103 },
  { id: "4", title: "API Design Best Practices", description: "Guide to building RESTful and GraphQL APIs", icon: BookOpen, category: "Guides", type: "pdf", downloads: 756 },
  { id: "5", title: "CSS Grid & Flexbox Cheat Sheet", description: "Visual reference for modern CSS layouts", icon: FileText, category: "Documentation", type: "pdf", downloads: 1890 },
  { id: "6", title: "Full Stack App Template", description: "Complete Next.js + Prisma + Tailwind template", icon: Code2, category: "Templates", type: "template", downloads: 654 },
  { id: "7", title: "Docker Compose Examples", description: "Pre-configured Docker setups for common stacks", icon: Wrench, category: "Tools", type: "tool", downloads: 987 },
  { id: "8", title: "Database Schema Design Guide", description: "Best practices for designing scalable databases", icon: BookOpen, category: "Guides", type: "pdf", downloads: 543 },
  { id: "9", title: "Python Standard Library Reference", description: "Quick reference for Python built-in modules", icon: FileText, category: "Documentation", type: "pdf", downloads: 1567 },
  { id: "10", title: "Portfolio Website Template", description: "Modern portfolio with dark mode and animations", icon: Code2, category: "Templates", type: "template", downloads: 1234 },
];

const categories = ["All", "Documentation", "Templates", "Tools", "Guides"];

const categoryIcons: Record<string, any> = {
  Documentation: BookMarked,
  Templates: Code2,
  Tools: Wrench,
  Guides: BookOpen,
};

export default function ResourcesPage() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");

  const filtered = resources
    .filter((r) => activeCategory === "All" || r.category === activeCategory)
    .filter((r) => r.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Resources</h1>
          <p className="text-muted-foreground mt-1">Access documentation, templates, tools, and guides</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resources..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex gap-1 p-1 bg-muted rounded-xl">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeCategory === cat
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <button className="p-2.5 rounded-xl border border-input bg-background hover:bg-muted transition-colors">
          <Filter className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((resource) => {
          const Icon = resource.icon;
          const CatIcon = categoryIcons[resource.category];
          return (
            <div key={resource.id} className="card p-5 card-hover">
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <Icon className="w-6 h-6" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-muted text-muted-foreground text-[10px] font-medium flex items-center gap-1">
                  <CatIcon className="w-3 h-3" />
                  {resource.category}
                </span>
              </div>
              <h3 className="font-semibold">{resource.title}</h3>
              <p className="text-xs text-muted-foreground mt-1">{resource.description}</p>
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Download className="w-3 h-3" /> {resource.downloads.toLocaleString()} downloads
                </span>
                <div className="flex gap-2">
                  <button className="btn-secondary px-3 py-1.5 text-xs">
                    <Download className="w-3 h-3" />
                    {resource.type === "pdf" ? "PDF" : resource.type === "template" ? "Clone" : resource.type === "tool" ? "Get" : "Read"}
                  </button>
                  <button className="btn-primary px-3 py-1.5 text-xs">
                    <ExternalLink className="w-3 h-3" /> View
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <BookMarked className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No resources found</p>
        </div>
      )}
    </div>
  );
}
