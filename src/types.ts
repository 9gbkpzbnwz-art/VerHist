export type QuestionFormat =
  | 'хронологія'
  | 'вибір'
  | 'термінологія'
  | 'постаті'
  | 'правда/міф'
  | 'зайве'
  | 'контекст джерел';

export interface LessonSection {
  title: string;
  points: string[];
  highlight?: string;
}

export interface LessonTerm {
  term: string;
  definition: string;
}

export interface LessonDate {
  date: string;
  event: string;
}

export interface LessonFigure {
  name: string;
  role: string;
  achievement: string;
}

export interface LessonSourceItem {
  quote: string;
  attribution: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonMythItem {
  statement: string;
  isTrue: boolean;
  explanation: string;
}

export interface LessonOddOneItem {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonMcqItem {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonChronologyItem {
  prompt: string;
  orderedEvents: [string, string, string, string];
  explanation: string;
}

export interface LessonRecord {
  id: string;
  kind: 'topic' | 'overview';
  number: number;
  eraId: number;
  title: string;
  timeframe: string;
  summaryLead: string;
  sections: LessonSection[];
  terms: LessonTerm[];
  dates: LessonDate[];
  figures: LessonFigure[];
  nmtTip: string;
  sources: LessonSourceItem[];
  myths: LessonMythItem[];
  oddOnes: LessonOddOneItem[];
  mcqs: LessonMcqItem[];
  chronologies: LessonChronologyItem[];
}

export interface QuizQuestion {
  id: string;
  lessonId: string;
  lessonTitle: string;
  eraId: number;
  format: QuestionFormat;
  prompt: string;
  sourceQuote?: string;
  sourceAttribution?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface EraInfo {
  id: number;
  shortTitle: string;
  title: string;
  timeframe: string;
  topicRange: string;
  description: string;
}

export interface MnemonicItem {
  id: string;
  eraId: number;
  date: string;
  event: string;
  hookTitle: string;
  mnemonic: string;
  visualCue: string;
}

export type PortraitAuthenticity =
  | 'Автентичне зображення'
  | 'Художня реконструкція'
  | 'Сучасна ілюстрація'
  | 'Достовірність не підтверджено';

export interface ProfileAvatar {
  id: string;
  name: string;
  era: string;
  motto: string;
  imageUrl: string;
  authenticityLabel: PortraitAuthenticity;
  authenticityNote: string;
}

export interface QuizAttemptSummary {
  id: string;
  mode: 'lesson' | 'diagnostic' | 'nmt' | 'atlas';
  lessonId?: string;
  title: string;
  score: number;
  total: number;
  nmtScaleScore?: number;
  completedAt: string;
  eraBreakdown?: Record<number, { correct: number; total: number }>;
}

export interface LearningActivityItem {
  id: string;
  type: 'lesson' | 'quiz' | 'atlas' | 'mnemonic' | 'game';
  title: string;
  detail?: string;
  at: string;
}

export type SupportMoodCategory = 'all' | 'tired' | 'anxiety' | 'doubt' | 'confidence';

export interface SupportQuote {
  id: string;
  text: string;
  author: string;
  role: string;
  category: Exclude<SupportMoodCategory, 'all'>;
  reflection: string;
}

export interface BurnoutTip {
  id: string;
  title: string;
  summary: string;
  action: string;
}

export type CareerDimension =
  | 'analytical'
  | 'legal'
  | 'social'
  | 'creative'
  | 'organizational'
  | 'practical';

export type CareerCategory =
  | 'Право та держава'
  | 'Медіа й комунікації'
  | 'Наука й культура'
  | 'Люди та освіта'
  | 'Бізнес, аналітика й IT';

export interface ProfessionProfile {
  id: string;
  title: string;
  category: CareerCategory;
  shortTagline: string;
  description: string;
  responsibilities: string[];
  suitedFor: string[];
  nmtSubjects: string[];
  historyConnection: string;
  workplaces: string[];
  weights: Record<CareerDimension, number>;
}

export interface CareerQuestionOption {
  label: string;
  scores: Partial<Record<CareerDimension, number>>;
}

export interface CareerQuestion {
  id: string;
  prompt: string;
  options: CareerQuestionOption[];
}

export interface CareerTestResult {
  topDimension: CareerDimension;
  scores: Record<CareerDimension, number>;
  topProfessionIds: string[];
  completedAt: string;
}

export interface GameStats {
  bestTimelineScore: number;
  bestTimelineStreak: number;
  bestPairsScore: number;
  bestBlitzScore: number;
  gamesPlayed: number;
}

export type UniversityCity =
  | 'Київ'
  | 'Львів'
  | 'Харків'
  | 'Чернівці'
  | 'Одеса'
  | 'Дніпро';

export interface UniversityProgram {
  professionId: string;
  specialtyCode: string;
  specialtyName: string;
  budgetMin: number;
  contractMin: number;
  note: string;
}

export interface UniversityProfile {
  id: string;
  name: string;
  shortName: string;
  city: UniversityCity;
  tagline: string;
  description: string;
  highlights: string[];
  vstupUrl: string;
  programs: UniversityProgram[];
}

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
}

export interface UserProfileState {
  name: string;
  avatarId: string;
  goalScore: number;
  completedLessons: string[];
  lessonScores: Record<string, { best: number; total: number; attempts: number; lastUpdated: string }>;
  attempts: QuizAttemptSummary[];
  masteredMnemonics: string[];
  seenDiagnosticIds: string[];
  favoriteQuoteIds: string[];
  favoriteUniversityIds: string[];
  favoriteLibraryIds: string[];
  atlasCompletedIds: string[];
  atlasQuizBest?: { score: number; total: number; lastUpdated: string };
  studyDates: string[];
  activityLog: LearningActivityItem[];
  latestMood?: { moodId: string; date: string };
  careerResult?: CareerTestResult;
  gameStats?: GameStats;
  theme: 'light' | 'dark';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface AiChatContext {
  topicTitle?: string;
  date?: string;
  event?: string;
  mode?: 'question' | 'mnemonic';
}

export type AtlasMarkerKind = 'city' | 'battle' | 'treaty' | 'campaign' | 'uprising';

export interface AtlasTerritoryPolygon {
  id: string;
  name: string;
  description: string;
  points: string;
  fill: string;
  stroke: string;
  labelX: number;
  labelY: number;
}

export interface AtlasRouteArrow {
  id: string;
  label: string;
  path: string;
  color: string;
  dashed?: boolean;
}

export interface AtlasMarker {
  id: string;
  title: string;
  date: string;
  kind: AtlasMarkerKind;
  x: number;
  y: number;
  summary: string;
  nmtDetail: string;
}

export interface AtlasMapQuestion {
  id: string;
  prompt: string;
  highlightMarkerId?: string;
  highlightTerritoryId?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AtlasLocateTask {
  id: string;
  prompt: string;
  targetMarkerId: string;
  options?: string[];
  correctOptionIndex?: number;
  hint: string;
  explanation?: string;
}

export interface AtlasArchivalMap {
  id?: string;
  label?: string;
  imageUrl: string;
  title: string;
  dateLabel: string;
  authenticityLabel: PortraitAuthenticity;
  note: string;
  sourceUrl?: string;
}

export interface AtlasPeriodMap {
  id: string;
  eraId: number;
  periodLabel: string;
  title: string;
  dateLabel: string;
  source: string;
  overview: string;
  archivalMap: AtlasArchivalMap;
  archivalVariants?: AtlasArchivalMap[];
  linkedFigureNames: string[];
  legend: Array<{ color: string; label: string; shape?: 'area' | 'line' | 'marker' }>;
  territories: AtlasTerritoryPolygon[];
  routes: AtlasRouteArrow[];
  markers: AtlasMarker[];
  locateTasks: AtlasLocateTask[];
  quizQuestions: AtlasMapQuestion[];
}

export type LibraryCategoryId =
  | 'topics'
  | 'figures'
  | 'chronology'
  | 'terms'
  | 'events'
  | 'causes'
  | 'documents'
  | 'monuments'
  | 'maps'
  | 'tables'
  | 'portraits';

export interface LibraryEntry {
  id: string;
  category: LibraryCategoryId;
  eraId: number;
  title: string;
  subtitle: string;
  theory: string[];
  keyDates: Array<{ date: string; event: string }>;
  figures: string[];
  causes: string[];
  consequences: string[];
  summary: string;
  quick60s: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
  documentExcerpt?: {
    title: string;
    quote: string;
    attribution: string;
  };
  visual?: {
    type: 'portrait-image' | 'monument-photo' | 'map-image' | 'monument-plate' | 'map-preview';
    imageUrl?: string;
    plateCode?: string;
    caption: string;
    authenticityLabel?: PortraitAuthenticity;
    authenticityNote?: string;
  };
  checkQuestion: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  sources: Array<{ title: string; reference: string; url?: string }>;
  linkedLessonId?: string;
  topicNumbers?: number[];
}

export interface VisualMonumentCard {
  id: string;
  lessonIds: string[];
  eraId: number;
  kind: 'architecture' | 'culture' | 'map' | 'portrait';
  title: string;
  period: string;
  authorOrArchitect: string;
  location: string;
  memoryCues: string[];
  imageUrl: string;
  authenticityLabel: PortraitAuthenticity;
  authenticityNote: string;
  sourceLabel: string;
}
