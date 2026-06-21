export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'EDITOR';
  avatar?: string;
  createdAt: string;
}

export interface Portfolio {
  id: string;
  title: string;
  category: string;
  description: string;
  imageUrl: string;
  projectUrl?: string;
  featured: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface Service {
  id: string;
  title: string;
  description: string;
  detailedDescription?: string;
  imageUrl?: string;
  features?: string[];
  technologies?: string[];
  icon: string;
  color: string;
  order: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Job {
  id: string;
  title: string;
  department: 'JOBS' | 'INTERNSHIP';
  location: string;
  type: string;
  description: string;
  requirements: string[];
  benefits: string[];
  imageUrl?: string;
  compensationType?: string;
  whoCanApply?: string;
  order: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Initiative {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  link?: string;
  order: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Consulting {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  link?: string;
  order: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface News {
  id: string;
  title: string;
  content: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CallRequest {
  id: string;
  name: string;
  purpose: string;
  whatsapp: string;
  datetime: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  projectType: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface SiteSettings {
  id: string;
  siteName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  docbotApiKey: string;
  updatedAt: string;
}

export interface DashboardStats {
  counts: {
    portfolio: number;
    services: number;
    jobs: number;
    initiatives: number;
    consulting: number;
    contacts: number;
  };
  unread: {
    contacts: number;
  };
  recent: {
    contacts: ContactMessage[];
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiError {
  error: string;
  details?: Array<{ field: string; message: string }>;
  message?: string;
}

export interface FooterSection {
  id: string;
  title: string;
  sortOrder: number;
  isActive: boolean;
  links?: FooterLink[];
  createdAt: string;
  updatedAt: string;
}

export interface FooterLink {
  id: string;
  sectionId: string;
  title: string;
  url: string;
  openInNewTab: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FooterSocial {
  id: string;
  platform: string;
  url: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FooterSetting {
  companyName: string;
  description: string;
  copyright: string;
  privacyUrl: string;
  termsUrl: string;
  bgColor: string;
  contactEmail: string;
  contactPhone: string;
  contactLocation: string;
  addressCoords: string;
  showSocial: boolean;
  showDescription: boolean;
  showCopyright: boolean;
  showLegal: boolean;
}

export interface FooterPublic {
  sections: FooterSection[];
  socials: FooterSocial[];
  settings: FooterSetting | null;
}

export interface TeamPageSetting {
  id: string;
  pageTitle: string;
  heroHeading: string;
  heroSubheading: string;
  heroBgImage: string;
  seoTitle: string;
  seoDescription: string;
  metaKeywords: string;
  ogImage: string;
  showLeadership: boolean;
  showDepartments: boolean;
  showTeamMembers: boolean;
  showHierarchy: boolean;
  showTestimonials: boolean;
  showAwards: boolean;
  showLocations: boolean;
  showStatistics: boolean;
  showCustomSections: boolean;
}

export interface LeadershipMember {
  id: string;
  name: string;
  position: string;
  department: string;
  photo: string;
  bio: string;
  email: string;
  linkedIn: string;
  twitter: string;
  github: string;
  displayOrder: number;
  isActive: boolean;
}

export interface TeamDepartment {
  id: string;
  name: string;
  description: string;
  departmentHead: string;
  image: string;
  displayOrder: number;
  isActive: boolean;
}

export interface TeamMember {
  id: string;
  image: string;
  fullName: string;
  jobTitle: string;
  departmentId: string | null;
  department?: TeamDepartment | null;
  reportsToId: string | null;
  reportsTo?: TeamMember | null;
  email: string;
  phone: string;
  linkedIn: string;
  github: string;
  bio: string;
  skills: any;
  experience: string;
  joinDate: string;
  location: string;
  isActive: boolean;
  displayOrder: number;
}

export interface OrgNode {
  id: string;
  label: string;
  parentId: string | null;
  children?: OrgNode[];
  level: number;
  displayOrder: number;
}

export interface Founder {
  id: string;
  name: string;
  position: string;
  story: string;
  photo: string;
  linkedIn: string;
  twitter: string;
  github: string;
  displayOrder: number;
}

export interface Advisor {
  id: string;
  name: string;
  designation: string;
  company: string;
  photo: string;
  bio: string;
  linkedIn: string;
  twitter: string;
  displayOrder: number;
}

export interface TeamStatistic {
  id: string;
  number: string;
  label: string;
  icon: string;
  displayOrder: number;
}

export interface Award {
  id: string;
  title: string;
  description: string;
  date: string;
  image: string;
  externalLink: string;
  displayOrder: number;
}

export interface Testimonial {
  id: string;
  name: string;
  position: string;
  photo: string;
  testimonial: string;
  rating: number;
  displayOrder: number;
}

export interface OfficeLocation {
  id: string;
  country: string;
  city: string;
  officeName: string;
  address: string;
  mapUrl: string;
  image: string;
  displayOrder: number;
}

export interface CustomSection {
  id: string;
  title: string;
  subtitle: string;
  content: string;
  images: any;
  videos: any;
  ctaText: string;
  ctaUrl: string;
  displayOrder: number;
  isActive: boolean;
}

export interface MediaItem {
  id: string;
  type: string;
  url: string;
  altText: string;
  filename: string;
}

export interface HeroCard {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  imageType: 'url' | 'upload';
  tag?: string;
  glowColor?: string;
  glowOpacity?: number;
  titleColor?: string;
  titleGlowColor?: string;
  titleGlowOpacity?: number;
  subtitleColor?: string;
  subtitleGlowColor?: string;
  subtitleGlowOpacity?: number;
  buttonText?: string | null;
  buttonLink?: string | null;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
