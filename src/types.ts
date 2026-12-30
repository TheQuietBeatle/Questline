import type { Timestamp } from 'firebase/firestore';

export type NavSection =
  | 'overview'
  | 'characters'
  | 'inventory'
  | 'events'
  | 'books'
  | 'certificates'
  | 'projects'
  | 'assignments'
  | 'calendar'
  | 'advisor';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  photoURL: string;
  demoSeeded: boolean;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface CharacterStats {
  might: number;
  agility: number;
  intellect: number;
  presence: number;
  lore: number;
  resolve: number;
}

export type CharacterStatus = 'active' | 'reserve' | 'retired';

export interface CharacterSheet {
  id: string;
  ownerId: string;
  name: string;
  system: string;
  role: string;
  faction: string;
  level: number;
  status: CharacterStatus;
  hpCurrent: number;
  hpMax: number;
  energyCurrent: number;
  energyMax: number;
  stats: CharacterStats;
  skills: string[];
  backstory: string;
  campaignNotes: string;
  portraitUrl: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export type InventoryCategory = 'weapon' | 'armor' | 'garb' | 'alchemy' | 'camp' | 'prop';
export type InventoryCondition = 'ready' | 'repair' | 'missing';

export interface InventoryItem {
  id: string;
  ownerId: string;
  name: string;
  category: InventoryCategory;
  characterId: string;
  quantity: number;
  weightKg: number;
  condition: InventoryCondition;
  packed: boolean;
  location: string;
  notes: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export type EventType = 'larp' | 'workshop' | 'social' | 'prep';
export type EventStatus = 'planned' | 'confirmed' | 'packed' | 'done';

export interface ScheduleEvent {
  id: string;
  ownerId: string;
  title: string;
  type: EventType;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  timeLabel: string;
  location: string;
  characterId: string;
  status: EventStatus;
  notes: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export type BookStatus = 'to_read' | 'reading' | 'finished';

export interface BookEntry {
  id: string;
  ownerId: string;
  title: string;
  author: string;
  genre: string;
  status: BookStatus;
  pagesRead: number;
  totalPages: number;
  targetDate: string; // YYYY-MM-DD or ''
  rating: number;     // 0-5
  notes: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export type CertificateStatus = 'wishlist' | 'studying' | 'scheduled' | 'earned';

export interface CertificateGoal {
  id: string;
  ownerId: string;
  title: string;
  provider: string;
  category: string;
  status: CertificateStatus;
  progress: number;    // 0-100
  hoursLogged: number;
  targetDate: string;  // YYYY-MM-DD or ''
  costNote: string;
  url: string;
  notes: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export type AssignmentScope = 'class' | 'personal';
export type AssignmentPriority = 'low' | 'medium' | 'high';
export type AssignmentStatus = 'todo' | 'in_progress' | 'done';

export interface AssignmentTask {
  id: string;
  ownerId: string;
  title: string;
  scope: AssignmentScope;
  courseOrProject: string;
  dueDate: string; // YYYY-MM-DD
  priority: AssignmentPriority;
  status: AssignmentStatus;
  progress: number; // 0-100
  notes: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export type AiInsightKind = 'briefing' | 'suggestions' | 'summary';

export interface AiInsight {
  id: string;
  ownerId: string;
  kind: AiInsightKind;
  title: string;
  summaryText: string;
  items: string[];
  createdAt?: Timestamp | Date;
}

export interface AiBriefingResponse {
  headline: string;
  summary: string;
  priorities: string[];
  suggestions: string[];
  larpPrepTip: string;
  studyBalanceTip: string;
}

export interface AiAskResponse {
  title: string;
  answer: string;
  actionItems: string[];
}

export interface AiCharacterHooksResponse {
  hookSummary: string;
  sideQuests: string[];
  propIdeas: string[];
}

export interface ParsedCertificateItem {
  title: string;
  provider: string;
  category: string;
  url: string;
  costNote: string;
  notes: string;
}

export type ProjectDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type ProjectStatus = 'idea' | 'building' | 'built';

export interface ProjectIdea {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  stack: string;
  difficulty: ProjectDifficulty;
  status: ProjectStatus;
  progress: number;
  url: string;
  notes: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface ParsedProjectItem {
  title: string;
  category: string;
  stack: string;
  difficulty: ProjectDifficulty;
  url: string;
  notes: string;
}

export interface WorkspaceData {
  characters: CharacterSheet[];
  inventory: InventoryItem[];
  events: ScheduleEvent[];
  books: BookEntry[];
  certificates: CertificateGoal[];
  projects: ProjectIdea[];
  assignments: AssignmentTask[];
  aiInsights: AiInsight[];
}

export type QuickCreateKind =
  | 'character'
  | 'inventory'
  | 'event'
  | 'book'
  | 'certificate'
  | 'project'
  | 'assignment';
