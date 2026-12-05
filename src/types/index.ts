export type NavTab =
  | 'vocab'
  | 'grammar'
  | 'videos'
  | 'toeic-exam'
  | 'reading'
  | 'listening'
  | 'writing'
  | 'community'
  | 'my-vocab'
  | 'notes'
  | 'analytics';

export type VocabTag =
  | '#a1'
  | '#a2'
  | '#b1'
  | '#b2'
  | '#c1'
  | '#common'
  | '#communication'
  | '#oxford'
  | '#toeic'
  | '#ets'
  | '#idioms'
  | '#ielts'
  | '#thpt'
  | '#sat'
  | '#toefl'
  | '#topic';

export type DeckCategory = 'common' | 'oxford' | 'toeic' | 'academic';

export type WordPOS = 'n' | 'v' | 'adj' | 'adv' | 'phrase';

export type MasteryStatus = 'new' | 'forgotten' | 'vague' | 'mastered';

export type SrsRating = 'again' | 'hard' | 'good' | 'easy' | 'permanent';

export interface VocabExample {
  en: string;
  vi: string;
}

export interface WordFamilyItem {
  word: string;
  pos: string;
  meaning: string;
}

export interface CollocationItem {
  phrase: string;
  meaning: string;
}

export interface VocabWord {
  id: string;
  deckId: string;
  topicId?: string;
  word: string;
  pos: WordPOS;
  ipaUK: string;
  ipaUS: string;
  meaning: string;
  definitionEn: string;
  definitionVi: string;
  examples: VocabExample[];
  wordFamily: WordFamilyItem[];
  synonyms: string[];
  antonyms: string[];
  relationMeanings?: Record<string, string>;
  collocations: CollocationItem[];
  audioUrlUS?: string;
  audioUrlUK?: string;
}

export interface VocabTopic {
  id: string;
  name: string;
  icon: string;
  words: VocabWord[];
}

export interface VocabDeckMeta {
  id: string;
  title: string;
  subtitle: string;
  category: DeckCategory;
  levelLabel: string;
  tags: VocabTag[];
  coverTheme: string;
  accentGradient: string;
  badgeText: string;
  topicCount: number;
  wordCount: number;
}

export interface VocabDeck extends VocabDeckMeta {
  topics: VocabTopic[];
  words: VocabWord[];
}

export interface SearchIndexEntry {
  id: string;
  word: string;
  meaningVi: string;
  ipaUS: string;
  partOfSpeech: WordPOS;
  deckId: string;
}

export interface WordProgress {
  wordId: string;
  deckId?: string;
  status: MasteryStatus;
  saved: boolean;
  reviewCount: number;
  lastReviewedAt: number;
  nextReviewAt: number;
  srsLevel?: SrsRating;
  intervalDays?: number;
  permanentlyMastered?: boolean;
}

export interface VocabDeckResumeEntry {
  lastStudiedTopicId: string;
  lastTab?: string;
  updatedAt: number;
}

export type NoteTargetType = 'vocab' | 'reading' | 'listening';

export interface UserNote {
  id: string;
  targetType: NoteTargetType;
  targetId: string;
  title: string;
  subtitle: string;
  content: string;
  updatedAt: number;
}

// ================= READING TYPES =================
export type OptionKey = 'A' | 'B' | 'C' | 'D';

export interface ParaphrasePair {
  textInPassage: string;
  textInAnswer: string;
  meaningVi: string;
}

export interface StructureBreakdown {
  subject?: string;
  verb?: string;
  object?: string;
  modifiers?: string;
  fullStructure?: string;
}

export interface ContextBridge {
  beforeCue: string;
  afterCue: string;
  connectorOrRef: string;
  logicVi: string;
}

export interface CrossPassageLogic {
  clue1Label: string;
  clue1Text: string;
  clue2Label: string;
  clue2Text: string;
  clue3Label?: string;
  clue3Text?: string;
  deduction: string;
}

export interface ReadingExplanation {
  classification: {
    category: string;
    signal: string;
  };
  translation: {
    questionVi: string;
    optionsVi: Record<OptionKey, string>;
  };
  proof: {
    explanation: string;
    evidenceQuote?: string;
    evidencePassageIndex?: number;
    evidenceSentenceId?: string;
  };
  wrongOptionsAnalysis: Record<OptionKey, string>;
  keyTakeaways: {
    formula: string;
    commonTrap: string;
    paraphrases: ParaphrasePair[];
  };
  // Deep-learning optional fields (100% backward-compatible with existing data)
  structureBreakdown?: StructureBreakdown | string;
  applyRule?: string;
  contextBridge?: ContextBridge;
  crossPassageLogic?: CrossPassageLogic;
}

export interface ReadingQuestionProgress {
  status: 'correct' | 'wrong';
  selectedAnswer: OptionKey;
  updatedAt: number;
}

export interface ReadingPart5BatchMeta {
  id: string;
  label: string;
  file: string;
  count: number;
}

export interface ReadingPart6BatchMeta {
  id: string;
  label: string;
  file: string;
  passageCount: number;
  questionCount: number;
}

export interface ReadingPart7BatchMeta {
  id: string;
  label: string;
  passageCountType: 'single' | 'double' | 'triple';
  file: string;
  setCount: number;
  questionCount: number;
}

export interface ReadingMeta {
  updatedAt: string;
  part5: {
    totalQuestions: number;
    topics: string[];
    batches: ReadingPart5BatchMeta[];
  };
  part6: {
    totalPassages: number;
    totalQuestions: number;
    batches: ReadingPart6BatchMeta[];
  };
  part7: {
    totalSets: number;
    totalQuestions: number;
    singleCount: number;
    doubleCount: number;
    tripleCount: number;
    batches: ReadingPart7BatchMeta[];
  };
}

export interface ReadingPart5Question {
  id: string;
  part: 5;
  topic: string;
  difficulty: 'Cơ bản' | 'Trung bình' | 'Nâng cao';
  sentence: string;
  options: Record<OptionKey, string>;
  correctAnswer: OptionKey;
  explanation: ReadingExplanation;
}

export interface BilingualSentence {
  id: string;
  en: string;
  vi: string;
}

export interface BilingualParagraph {
  id: string;
  sentences: BilingualSentence[];
}

export interface ReadingPart6Question {
  id: string;
  blankNumber: number;
  questionType: 'Ngữ pháp' | 'Từ vựng' | 'Từ nối' | 'Điền câu (Sentence Insertion)';
  options: Record<OptionKey, string>;
  correctAnswer: OptionKey;
  explanation: ReadingExplanation;
}

export interface ReadingPart6Passage {
  id: string;
  title: string;
  genre: 'Email' | 'Memo' | 'Notice' | 'Advertisement' | 'Article';
  headerMeta?: {
    from?: string;
    to?: string;
    date?: string;
    subject?: string;
  };
  paragraphs: BilingualParagraph[];
  questions: ReadingPart6Question[];
}

export interface ReadingPart7PassageDoc {
  id: string;
  tabLabel: string;
  genre:
    | 'Email'
    | 'Letter'
    | 'Text Message Chain'
    | 'Invoice / Form'
    | 'Article'
    | 'Job Posting'
    | 'Advertisement'
    | 'Web Page'
    | 'Notice'
    | 'Memo'
    | 'Schedule';
  title: string;
  headerMeta?: { label: string; value: string }[];
  chatMessages?: {
    id: string;
    sender: string;
    time: string;
    en: string;
    vi: string;
    align?: 'left' | 'right';
  }[];
  tableData?: {
    headers: string[];
    rows: { id: string; cells: string[]; viNote?: string }[];
  };
  imageUrl?: string;
  paragraphs: BilingualParagraph[];
}

export interface ReadingPart7Question {
  id: string;
  questionNumber: number;
  questionType:
    | 'Ý chính (Main Idea)'
    | 'Thông tin chi tiết (Detail)'
    | 'Loại trừ (NOT/TRUE)'
    | 'Suy luận (Inference)'
    | 'Từ đồng nghĩa (Vocab in Context)'
    | 'Điền câu [1][2][3][4]';
  prompt: string;
  options: Record<OptionKey, string>;
  correctAnswer: OptionKey;
  explanation: ReadingExplanation;
}

export interface ReadingPart7Set {
  id: string;
  title: string;
  passageCountType: 'single' | 'double' | 'triple';
  topic: string;
  passages: ReadingPart7PassageDoc[];
  questions: ReadingPart7Question[];
}

// ================= LISTENING TYPES =================
export interface TranscriptLine {
  id: string;
  speaker: string;
  voiceGender: 'male' | 'female';
  accent: 'en-US' | 'en-GB';
  en: string;
  vi: string;
  evidenceForQuestionIds?: string[];
  startMs?: number;
  endMs?: number;
}

export interface ListeningVocabItem {
  id: string;
  word: string;
  pos: WordPOS;
  ipaUK: string;
  ipaUS: string;
  meaning: string;
  exampleEn: string;
  exampleVi: string;
}

export interface ListeningParaphrase {
  audioPhrase: string;
  answerPhrase: string;
  meaningVi: string;
}

export interface ListeningSoundTrap {
  pair: string;
  noteVi?: string;
}

export interface ListeningExplanation {
  trapType: string;
  trapAnalysis: string;
  paraphrases: ListeningParaphrase[];
  optionAnalysis: Record<string, string>;
  keyVocab: ListeningVocabItem[];
  // Deep-learning optional fields (100% backward-compatible with existing data)
  soundTrap?: string | ListeningSoundTrap;
  listeningKey?: string;
}

export interface ListeningQuestionProgress {
  status: 'correct' | 'wrong';
  selectedAnswer: string;
  updatedAt: number;
}

export interface ListeningSimpleBatchMeta {
  id: string;
  label: string;
  file: string;
  count: number;
}

export interface ListeningSetBatchMeta {
  id: string;
  label: string;
  file: string;
  setCount: number;
  questionCount: number;
}

export interface ListeningMeta {
  updatedAt: string;
  part1: {
    totalQuestions: number;
    batches: ListeningSimpleBatchMeta[];
  };
  part2: {
    totalQuestions: number;
    batches: ListeningSimpleBatchMeta[];
  };
  part3: {
    totalSets: number;
    totalQuestions: number;
    batches: ListeningSetBatchMeta[];
  };
  part4: {
    totalSets: number;
    totalQuestions: number;
    batches: ListeningSetBatchMeta[];
  };
}

export interface ListeningPart1Question {
  id: string;
  part: 1;
  sceneType: 'single-person' | 'multiple-people' | 'scene-objects';
  title: string;
  illustrationKey: 'office-laptop' | 'meeting-whiteboard' | 'cafe-patio' | 'warehouse-shelves';
  imageUrl?: string;
  audioUrl?: string;
  audioStart?: number;
  audioEnd?: number;
  transcript: TranscriptLine[];
  options: Record<OptionKey, { en: string; vi: string }>;
  correctAnswer: OptionKey;
  explanation: ListeningExplanation;
}

export type Part2OptionKey = 'A' | 'B' | 'C';

export interface ListeningPart2Question {
  id: string;
  part: 2;
  questionType:
    | 'Wh-question'
    | 'Yes/No'
    | 'Câu hỏi lựa chọn (Or)'
    | 'Câu hỏi đuôi (Tag)'
    | 'Câu trần thuật (Statement)'
    | 'Đề nghị / Yêu cầu'
    | 'Trả lời gián tiếp (Indirect)';
  title: string;
  audioUrl?: string;
  audioStart?: number;
  audioEnd?: number;
  questionLine: TranscriptLine;
  options: Record<Part2OptionKey, { en: string; vi: string; speaker: string; voiceGender: 'male' | 'female'; accent: 'en-US' | 'en-GB'; startMs?: number; endMs?: number }>;
  correctAnswer: Part2OptionKey;
  explanation: ListeningExplanation;
}

export interface ListeningGraphicTable {
  title: string;
  subtitle?: string;
  headers: string[];
  rows: string[][];
  footnote?: string;
}

export interface ListeningSubQuestion {
  id: string;
  questionNumber: number;
  questionType: 'Thông tin chi tiết' | 'Ý chính / Chủ đề' | 'Hành động tiếp theo' | 'Câu hỏi bảng biểu (Graphic)' | 'Hàm ý người nói (Implied Meaning)';
  evidenceLineIndex?: number;
  prompt: string;
  promptVi: string;
  options: Record<OptionKey, { en: string; vi: string }>;
  correctAnswer: OptionKey;
  explanation: ListeningExplanation;
}

export interface ListeningPart3Set {
  id: string;
  part: 3;
  title: string;
  scenario: string;
  speakerCount: 2 | 3;
  hasGraphic?: boolean;
  graphic?: ListeningGraphicTable;
  graphicImageUrl?: string;
  audioUrl?: string;
  audioStart?: number;
  audioEnd?: number;
  transcript: TranscriptLine[];
  questions: ListeningSubQuestion[];
  keyVocab: ListeningVocabItem[];
}

export interface ListeningPart4Set {
  id: string;
  part: 4;
  title: string;
  talkType: 'Tin nhắn thoại (Phone Message)' | 'Thông báo (Announcement)' | 'Giới thiệu (Introduction)' | 'Quảng cáo (Advertisement)' | 'Hướng dẫn tham quan (Tour)' | 'Phát biểu cuộc họp (Meeting)';
  hasGraphic?: boolean;
  graphic?: ListeningGraphicTable;
  graphicImageUrl?: string;
  audioUrl?: string;
  audioStart?: number;
  audioEnd?: number;
  transcript: TranscriptLine[];
  questions: ListeningSubQuestion[];
  keyVocab: ListeningVocabItem[];
}

// ================= HISTORY & ANALYTICS =================
export interface AttemptRecord {
  id: string;
  timestamp: number;
  module: 'reading' | 'listening' | 'vocab';
  partLabel: string; // e.g., 'Part 5', 'Part 6', 'Part 7', 'Part 1', ...
  correctCount: number;
  totalCount: number;
  topics: { topic: string; correct: boolean }[];
}

export interface UserProfileStats {
  streak: number;
  xp: number;
  dailyGoal: number;
  todayWordsStudied: number;
  lastActiveDate: string; // YYYY-MM-DD
}

// ================= TOEIC EXAM & 7-PART DRILLS (LAZY-LOADED) =================
export type ToeicPartNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type ToeicExamFormat = 'new' | 'old';

export interface ToeicAudioRange {
  start: number;
  end: number;
}

export interface ToeicTestMeta {
  id: string;
  series: string;
  year: number;
  examFormat?: ToeicExamFormat;
  testNumber: number;
  title: string;
  subtitle: string;
  badge: string;
  status: 'ready' | 'planned';
  durationMinutes: number;
  miniDurationMinutes: number;
  questionCount: number;
  listeningCount: number;
  readingCount: number;
  partCounts: Record<ToeicPartNumber, number>;
}

export interface ToeicTestData {
  id: string;
  series: string;
  year: number;
  examFormat?: ToeicExamFormat;
  title: string;
  subtitle: string;
  durationMinutes: number;
  fullAudioUrl?: string;
  partAudioRanges?: Partial<Record<ToeicPartNumber, ToeicAudioRange>>;
  parts: {
    part1: ListeningPart1Question[];
    part2: ListeningPart2Question[];
    part3: ListeningPart3Set[];
    part4: ListeningPart4Set[];
    part5: ReadingPart5Question[];
    part6: ReadingPart6Passage[];
    part7: ReadingPart7Set[];
  };
}

export interface ToeicDrillMeta {
  id: string;
  part: ToeicPartNumber;
  title: string;
  subtitle: string;
  focusTag: string;
  difficulty: 'Cơ bản' | 'Trung bình' | 'Nâng cao' | 'Thực chiến ETS';
  questionCount: number;
  estimatedMinutes: number;
}

export interface ToeicDrillData {
  id: string;
  part: ToeicPartNumber;
  title: string;
  subtitle: string;
  focusTag: string;
  part1?: ListeningPart1Question[];
  part2?: ListeningPart2Question[];
  part3?: ListeningPart3Set[];
  part4?: ListeningPart4Set[];
  part5?: ReadingPart5Question[];
  part6?: ReadingPart6Passage[];
  part7?: ReadingPart7Set[];
}

export interface WrongQuestionRecord {
  id: string; // unique question id
  part: ToeicPartNumber;
  sourceTitle: string;
  topicLabel: string;
  userWrongAnswer: string;
  correctAnswer: string;
  wrongCount: number;
  lastWrongAt: number;
  // Self-contained payload for instant retry + full 5-layer / Interactive Transcript review
  payload:
    | { kind: 'part1'; item: ListeningPart1Question }
    | { kind: 'part2'; item: ListeningPart2Question }
    | { kind: 'part3'; set: ListeningPart3Set; questionId: string }
    | { kind: 'part4'; set: ListeningPart4Set; questionId: string }
    | { kind: 'part5'; item: ReadingPart5Question }
    | { kind: 'part6'; passage: ReadingPart6Passage; questionId: string }
    | { kind: 'part7'; set: ReadingPart7Set; questionId: string };
}

export interface ToeicExamHistoryItem {
  id: string;
  testId: string;
  testTitle: string;
  mode: 'full' | 'mini' | 'custom';
  selectedParts: ToeicPartNumber[];
  timestamp: number;
  elapsedSeconds: number;
  listeningCorrect: number;
  listeningTotal: number;
  readingCorrect: number;
  readingTotal: number;
  listeningScore: number | null;
  readingScore: number | null;
  totalScore: number | null;
  partBreakdown: { part: ToeicPartNumber; correct: number; total: number }[];
  /** Map of questionId -> selected option key (e.g. 'A' | 'B' | 'C' | 'D'). Optional for backward compatibility with older records. */
  answers?: Record<string, string>;
}

// ================= AI WRITING STUDIO TYPES =================
export type WritingMode = 'translation' | 'toeic-email' | 'opinion' | 'ielts' | 'custom';
export type WritingDifficulty = 'Cơ bản' | 'Trung bình' | 'Nâng cao';
export type GeminiModelId =
  | 'gemini-3.5-flash-lite'
  | 'gemini-3.1-flash-lite'
  | 'gemini-3.8-flash'
  | 'gemini-3.6-flash'
  | 'gemini-2.5-flash-lite'
  | 'gemma-4-26b-a4b-it'
  | (string & {});

export interface WritingVocabHint {
  phrase: string;
  ipa?: string;
  pos?: string;
  meaningVi: string;
}

export interface WritingDataTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface WritingPromptItem {
  id: string;
  mode: Exclude<WritingMode, 'custom'>;
  ieltsTask?: 'task1' | 'task2';
  ieltsSubtype?: string;
  difficulty: WritingDifficulty;
  title: string;
  category: string;
  sourceLanguage: 'vi' | 'en';
  passage: string;
  dataTable?: WritingDataTable;
  outlineHints?: string[];
  emailMeta?: {
    from: string;
    to: string;
    subject: string;
    date?: string;
  };
  instructions: string;
  checklist: string[];
  vocabHints: WritingVocabHint[];
  recommendedWords: {
    min: number;
    max: number;
  };
  recommendedMinutes: number;
}

export interface WritingBatchMeta {
  id: string;
  mode: Exclude<WritingMode, 'custom'>;
  difficulty?: WritingDifficulty;
  label: string;
  file: string;
  count: number;
}

export interface WritingMeta {
  updatedAt: string;
  totalPrompts: number;
  countsByMode: {
    translation: number;
    'toeic-email': number;
    opinion: number;
    ielts?: number;
  };
  batches: WritingBatchMeta[];
}

export interface WritingInlineCorrection {
  original: string;
  corrected: string;
  errorType: string;
  explanationVi: string;
}

export interface WritingChecklistEvaluation {
  requirement: string;
  status: 'met' | 'partial' | 'missed';
  noteVi: string;
}

export interface WritingVocabTakeaway {
  word: string;
  pos: WordPOS;
  ipa: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
}

export interface WritingEvaluationResult {
  overallScore: number;
  scoringScale?: 'toeic-10' | 'ielts-9';
  ieltsTaskType?: 'task1' | 'task2';
  cefrLevel: 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  toeicWritingEstimate: number;
  verdictLabel: 'Chưa đạt' | 'Khá ổn' | 'Tốt' | 'Xuất sắc';
  summaryFeedbackVi: string;
  criteriaScores: {
    grammar: number;
    vocabulary: number;
    coherenceNaturalness: number;
    taskAccuracy: number;
  };
  inlineCorrections: WritingInlineCorrection[];
  checklistEvaluation: WritingChecklistEvaluation[];
  faithfulnessSummaryVi: string;
  smoothRevision: string;
  upgradedVersion: string;
  vocabTakeaways: WritingVocabTakeaway[];
  modelUsed?: GeminiModelId;
}

export interface WritingSubmissionRecord {
  id: string;
  promptId: string;
  promptTitle: string;
  mode: WritingMode;
  attemptNumber: number;
  userText: string;
  wordCount: number;
  modelUsed: GeminiModelId;
  evaluation: WritingEvaluationResult;
  timestamp: number;
}

// ================= VIDEO PRACTICE TYPES =================
export type VideoCefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
export type VideoPracticeMode = 'dictation' | 'shadowing' | 'quiz' | 'subtitles';

export interface VideoCatalogItem {
  id: string;
  youtubeId: string;
  titleEn: string;
  titleVi: string;
  channel: string;
  channelSlug: string;
  durationSec: number;
  level: VideoCefrLevel;
  topic: string;
  sentenceCount: number;
  wpm: number;
  thumbnail: string;
  featured: boolean;
  createdAt: string;
  isCustom?: boolean;
}

export interface VideoChannelMeta {
  slug: string;
  name: string;
  tier?: 'famous' | 'standard';
  accent?: string;
  accentCode?: string;
  levelRange?: string;
  targetCount?: number;
  videoCount: number;
  avgDurationSec: number;
  avgWpm?: number;
  dominantLevel: VideoCefrLevel;
  levels: VideoCefrLevel[];
  topics: string[];
  sampleThumbnail: string;
}

export interface VideoSentence {
  index: number;
  start: number;
  end: number;
  textEn: string;
  textVi: string;
  wordCount: number;
}

export interface VideoQuizItem {
  id: string;
  sentenceIndex: number;
  start: number;
  end: number;
  prompt: string;
  sentenceVi: string;
  answer: string;
  options: string[];
  meaningVi: string;
  cefr: string;
  ipa: string;
  pos: string;
}

export interface VideoDetailItem extends VideoCatalogItem {
  isManualCaption?: boolean;
  sentences: VideoSentence[];
  quizItems: VideoQuizItem[];
}

export interface VideoProgressRecord {
  videoId: string;
  completedSentences: number[];
  shadowedSentences?: number[];
  lastSentenceIndex: number;
  lastMode: VideoPracticeMode;
  quizBestScore?: number;
  quizTotal?: number;
  favorite?: boolean;
  lastStudiedAt: number;
}

// ================= GRAMMAR COMPREHENSIVE TYPES =================
export type GrammarTrack = 'core' | 'toeic' | 'ielts';
export type GrammarExamTag = 'CORE' | 'TOEIC' | 'IELTS';
export type GrammarLevel = 'basic' | 'intermediate' | 'advanced';
export type GrammarExerciseType = 'mcq' | 'fill-blank' | 'error-correction';

export interface GrammarCatalogItem {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  track: GrammarTrack;
  examTags: GrammarExamTag[];
  importanceLabel: string;
  level: GrammarLevel;
  levelLabel: string;
  ieltsBandLabel?: string;
  etsFrequency?: 'Rất cao' | 'Cao' | 'Trung bình';
  estimatedMinutes: number;
  exerciseCount: number;
  tags: string[];
}

export interface GrammarFormulaTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface GrammarQuickSignal {
  signal: string;
  rule: string;
  example: string;
}

export interface GrammarTrapItem {
  title: string;
  wrongExample: string;
  correctExample: string;
  explanationVi: string;
}

export interface GrammarExampleItem {
  en: string;
  vi: string;
  noteVi?: string;
}

export interface GrammarExercise {
  id: string;
  type: GrammarExerciseType;
  prompt: string;
  baseWord?: string;
  options?: { key: OptionKey; text: string }[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  correctionText?: string;
  explanation: {
    signalVi: string;
    formulaAndEliminationVi: string;
    translationVi: string;
  };
}

export interface GrammarTopicDetail extends GrammarCatalogItem {
  summaryVi: string;
  keyTakeaways: string[];
  formulaTables: GrammarFormulaTable[];
  quickSignals: GrammarQuickSignal[];
  etsTraps: GrammarTrapItem[];
  bilingualExamples: GrammarExampleItem[];
  exercises: GrammarExercise[];
}

export interface GrammarTopicProgress {
  topicId: string;
  theoryRead: boolean;
  attemptsCount: number;
  bestScore: number;
  lastScore: number;
  totalQuestions: number;
  bestAccuracy: number;
  lastAccuracy: number;
  status: 'not-started' | 'in-progress' | 'completed';
  completedAt?: number;
  updatedAt: number;
}

// ================= IELTS MODULE TYPES =================
export type IeltsSkill = 'reading' | 'listening' | 'writing' | 'speaking';
export type IeltsSeries = 'Cambridge' | 'Recent Actual';

export type IeltsQuestionType =
  | 'tfng'
  | 'ynng'
  | 'mcq-single'
  | 'mcq-multi'
  | 'matching-headings'
  | 'matching-info'
  | 'fill-blank';

export interface IeltsOption {
  key: string;
  label: string;
}

export interface IeltsQuestionExplanation {
  ruleOrType: string;
  answerReasonVi: string;
  evidenceQuote: string;
  evidenceId?: string;
  passageOrPartIndex: number; // 0-based index of passage (0..2) or listening part (0..3)
  distractorNoteVi?: string;
  paraphraseTable?: {
    inPassage: string;
    inQuestion: string;
    meaningVi: string;
  }[];
}

export interface IeltsQuestion {
  id: string;
  number: number;
  prompt: string;
  options?: IeltsOption[];
  correctAnswer: string | string[];
  acceptedAnswers?: string[];
  maxSelect?: number;
  explanation: IeltsQuestionExplanation;
}

export interface IeltsQuestionGroup {
  id: string;
  passageOrPartIndex: number;
  title: string;
  questionRange: string;
  type: IeltsQuestionType;
  instruction: string;
  wordLimit?: string;
  sharedOptions?: IeltsOption[];
  tableHeaders?: string[];
  tableRows?: string[][];
  questions: IeltsQuestion[];
}

export interface IeltsReadingSentence {
  id: string;
  text: string;
  vi?: string;
}

export interface IeltsReadingParagraph {
  id: string;
  label?: string; // e.g., 'A', 'B', 'C' for Matching Headings / Info
  sentences: IeltsReadingSentence[];
}

export interface IeltsReadingPassage {
  id: string;
  passageNumber: 1 | 2 | 3;
  title: string;
  subtitle?: string;
  topic: string;
  paragraphs: IeltsReadingParagraph[];
}

export interface IeltsReadingTest {
  id: string;
  title: string;
  series: IeltsSeries;
  bookLabel: string;
  year: number;
  moduleType: 'Academic' | 'General Training';
  difficulty: string;
  totalQuestions: number;
  durationMinutes: number;
  description: string;
  passages: IeltsReadingPassage[];
  questionGroups: IeltsQuestionGroup[];
}

export interface IeltsListeningLine {
  id: string;
  speaker: string;
  voiceGender: 'male' | 'female';
  accent: 'en-GB' | 'en-US';
  text: string;
  vi: string;
  isAnswerCue?: boolean;
  isDistractor?: boolean;
  questionNumbers?: number[];
}

export interface IeltsListeningPart {
  id: string;
  partNumber: 1 | 2 | 3 | 4;
  title: string;
  context: string;
  audioUrl?: string;
  durationSec: number;
  script: IeltsListeningLine[];
}

export interface IeltsListeningTest {
  id: string;
  title: string;
  series: IeltsSeries;
  bookLabel: string;
  year: number;
  difficulty: string;
  totalQuestions: number;
  durationMinutes: number;
  description: string;
  parts: IeltsListeningPart[];
  questionGroups: IeltsQuestionGroup[];
}

export interface IeltsCatalogItem {
  id: string;
  title: string;
  series: IeltsSeries;
  bookLabel: string;
  bookNumber?: number;
  year: number;
  skill: IeltsSkill;
  moduleType?: 'Academic' | 'General Training';
  difficulty: string;
  questionCount: number;
  durationMinutes: number;
  topics: string[];
  status: 'ready' | 'coming-soon';
  file?: string;
}

/**
 * Unified IELTS Full-Test Catalog entry stored in catalog.json
 */
export interface IeltsUnifiedCatalogItem {
  id: string;
  title: string;
  source: string; // e.g. "Cambridge 19", "Recent Actual 2025"
  series: IeltsSeries;
  year: number;
  testNumber: number;
  module: 'Academic' | 'General';
  hasReading: boolean;
  hasListening: boolean;
  hasWriting?: boolean;
  hasSpeaking?: boolean;
  readingQuestionCount?: number;
  listeningQuestionCount?: number;
  questionCount: number;
  difficulty: string;
  topics: string[];
  status: 'ready' | 'coming-soon';
  file?: string; // e.g. "tests/cambridge-19-test-1.json"
}

export interface IeltsWritingVisualData {
  type?: 'table' | 'chart-summary' | 'process' | 'map';
  caption: string;
  description?: string;
  headers?: string[];
  rows?: string[][];
}

export interface IeltsWritingTask {
  id?: string;
  title: string;
  subtype?: string;
  prompt: string;
  visualData?: IeltsWritingVisualData;
  wordTarget: number;
  timeMinutes: number;
  outline: string[];
  sampleVocab: {
    word: string;
    meaningVi: string;
    pos?: string;
    example?: string;
  }[];
  modelAnswer: string;
  checklist?: string[];
}

export interface IeltsSpeakingQuestion {
  id: string;
  question: string;
  followUpHintVi?: string;
  sampleAnswer?: string;
}

export interface IeltsSpeakingVocabItem {
  phrase: string;
  meaningVi: string;
  example?: string;
}

export interface IeltsSpeakingPart1 {
  topic: string;
  introEn?: string;
  durationMinutes?: number;
  questions: IeltsSpeakingQuestion[];
  band75Vocab: IeltsSpeakingVocabItem[];
}

export interface IeltsSpeakingCueCard {
  topic: string;
  prompt: string;
  bullets: string[];
  endingLine?: string;
  prepSeconds?: number;
  speakSeconds?: number;
  sampleNotes?: string[];
  band75Vocab: IeltsSpeakingVocabItem[];
  modelAnswer: string;
}

export interface IeltsSpeakingPart3 {
  topic: string;
  durationMinutes?: number;
  questions: IeltsSpeakingQuestion[];
  band75Vocab: IeltsSpeakingVocabItem[];
}

export interface IeltsSpeakingEvaluationIssue {
  original: string;
  corrected: string;
  category: 'Lặp từ' | 'Ngữ pháp' | 'Diễn đạt kém tự nhiên' | 'Mạch lạc / Liên kết' | 'Từ vựng';
  explanationVi: string;
}

export interface IeltsSpeakingNaturalExpression {
  phrase: string;
  type: 'Idiom' | 'Collocation' | 'Discourse Marker' | 'Phrasal Verb';
  meaningVi: string;
  exampleEn: string;
}

export interface IeltsSpeakingEvaluationResult {
  overallBand: number;
  cefrLevel: 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  verdictLabel: 'Chưa đạt' | 'Khá ổn' | 'Tốt' | 'Xuất sắc';
  summaryFeedbackVi: string;
  criteriaBands: {
    fluencyCoherence: number;
    lexicalResource: number;
    grammaticalRange: number;
    pronunciationNaturalness: number;
  };
  criteriaFeedbackVi: {
    fluencyCoherence: string;
    lexicalResource: string;
    grammaticalRange: string;
    pronunciationNaturalness: string;
  };
  issues: IeltsSpeakingEvaluationIssue[];
  naturalExpressions: IeltsSpeakingNaturalExpression[];
  upgradedResponse: string;
  modelUsed?: GeminiModelId;
}

/**
 * Unified 4-Skill IELTS Full-Test JSON payload (backward-compatible with Reading/Listening-only tests)
 */
export interface IeltsFullTest {
  id: string;
  title: string;
  source: string;
  series: IeltsSeries;
  year: number;
  testNumber: number;
  module: 'Academic' | 'General';
  difficulty: 'Band 5.5–6.5' | 'Band 6.5–7.5' | 'Band 7.5–8.5' | string;
  description?: string;
  topics?: string[];
  reading?: {
    totalQuestions: number;
    durationMinutes: number;
    description?: string;
    passages: IeltsReadingPassage[];
    questionGroups: IeltsQuestionGroup[];
  };
  listening?: {
    totalQuestions: number;
    durationMinutes: number;
    description?: string;
    parts: (Omit<IeltsListeningPart, 'script'> & {
      transcript?: IeltsListeningLine[];
      script?: IeltsListeningLine[];
    })[];
    questionGroups: IeltsQuestionGroup[];
  };
  writing?: {
    task1: IeltsWritingTask;
    task2: IeltsWritingTask;
  };
  speaking?: {
    part1: IeltsSpeakingPart1;
    part2: IeltsSpeakingCueCard;
    part3: IeltsSpeakingPart3;
  };
}

export interface IeltsAttemptRecord {
  id: string;
  testId: string;
  testTitle: string;
  skill: 'reading' | 'listening';
  mode: 'practice' | 'exam';
  correctCount: number;
  totalQuestions: number;
  scaledOutOf40: number;
  bandScore: number;
  elapsedSeconds: number;
  timestamp: number;
}

// ================= IELTS PRACTICE BY TOPIC (LAZY-LOADED) =================
export type IeltsPracticeQuestionType =
  | 'tfng'
  | 'ynng'
  | 'matching-headings'
  | 'matching-info'
  | 'matching-features'
  | 'fill-blank'
  | 'mcq-single'
  | 'matching-endings';

export interface IeltsPracticeParaphrase {
  inQuestion: string;
  inPassage: string;
  meaningVi: string;
}

export interface IeltsPracticeStrategy {
  summary5s: string;
  inOrder: boolean;
  orderNoteVi: string;
  steps: { title: string; detailVi: string }[];
  classicTraps: { title: string; detailVi: string }[];
  keySignals?: string[];
}

export interface IeltsPracticeQuestion {
  id: string;
  number: number;
  type: IeltsPracticeQuestionType;
  prompt: string;
  wordLimit?: string;
  options?: IeltsOption[];
  answer: string;
  acceptedAnswers?: string[];
  evidenceQuote: string;
  evidenceSentenceId?: string;
  paraphraseMap: IeltsPracticeParaphrase[];
  explanation: string;
  trapNoteVi?: string;
}

export interface IeltsPracticeReadingPassage {
  id: string;
  title: string;
  topic: string;
  instruction: string;
  wordLimit?: string;
  sharedOptions?: IeltsOption[];
  paragraphs: {
    id: string;
    label?: string;
    sentences: { id: string; en: string; vi: string }[];
  }[];
  questions: IeltsPracticeQuestion[];
}

export interface IeltsPracticeMapLayout {
  title: string;
  compassNote: string;
  landmarks: { label: string; position: string; isTarget?: boolean }[];
}

export interface IeltsPracticeListeningDrill {
  id: string;
  title: string;
  context: string;
  accentLabel: string;
  instruction: string;
  wordLimit?: string;
  sharedOptions?: IeltsOption[];
  mapLayout?: IeltsPracticeMapLayout;
  script: {
    id: string;
    speaker: string;
    voiceGender: 'male' | 'female';
    accent: 'en-GB' | 'en-US';
    text: string;
    vi: string;
    isAnswerCue?: boolean;
    isDistractor?: boolean;
    isSignpost?: boolean;
    questionNumbers?: number[];
  }[];
  questions: IeltsPracticeQuestion[];
}

export interface IeltsPracticeTopicMeta {
  id: string;
  skill: 'reading' | 'listening';
  order: number;
  title: string;
  shortTitle: string;
  badge: string;
  subtitle: string;
  file: string;
  drillCount: number;
  questionCount: number;
}

export interface IeltsPracticeTopicDetail extends IeltsPracticeTopicMeta {
  strategy: IeltsPracticeStrategy;
  passages?: IeltsPracticeReadingPassage[];
  drills?: IeltsPracticeListeningDrill[];
}
