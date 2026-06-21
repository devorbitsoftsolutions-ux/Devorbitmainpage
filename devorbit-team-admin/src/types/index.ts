export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'EDITOR';
  avatar?: string;
  createdAt: string;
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
