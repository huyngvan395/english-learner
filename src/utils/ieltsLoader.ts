import {
  IeltsCatalogItem,
  IeltsFullTest,
  IeltsListeningTest,
  IeltsReadingTest,
  IeltsUnifiedCatalogItem,
} from '../types';

let unifiedCatalogCache: IeltsUnifiedCatalogItem[] | null = null;
let catalogCache: IeltsCatalogItem[] | null = null;
const fullTestCache = new Map<string, IeltsFullTest>();
const readingTestCache = new Map<string, IeltsReadingTest>();
const listeningTestCache = new Map<string, IeltsListeningTest>();

/**
 * Load unified IELTS Full-Test catalog from public/data/ielts/catalog.json
 * (generated & validated by scripts/collect_ielts_tests.py).
 */
export async function loadIeltsUnifiedCatalog(
  forceRefresh = false
): Promise<IeltsUnifiedCatalogItem[]> {
  if (unifiedCatalogCache && !forceRefresh) return unifiedCatalogCache;
  const res = await fetch(`/data/ielts/catalog.json?t=${Date.now()}`, {
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Không thể tải public/data/ielts/catalog.json (HTTP ${res.status})`);
  }
  const data = (await res.json()) as IeltsUnifiedCatalogItem[];
  unifiedCatalogCache = Array.isArray(data) ? data : [];
  return unifiedCatalogCache;
}

/**
 * Load a unified Full Test JSON payload from public/data/ielts/tests/<testId>.json
 */
export async function loadIeltsFullTest(testId: string): Promise<IeltsFullTest> {
  const cached = fullTestCache.get(testId);
  if (cached) return cached;
  const res = await fetch(
    `/data/ielts/tests/${encodeURIComponent(testId)}.json?t=${Date.now()}`,
    { cache: 'no-store' }
  );
  if (!res.ok) {
    throw new Error(`Không tìm thấy đề thi IELTS "${testId}" (HTTP ${res.status})`);
  }
  const data = (await res.json()) as IeltsFullTest;
  fullTestCache.set(testId, data);
  return data;
}

/**
 * Convert a unified Full Test JSON into an IeltsReadingTest view model.
 */
function fullTestToReading(full: IeltsFullTest): IeltsReadingTest {
  const r = full.reading;
  if (!r) {
    throw new Error(`Đề "${full.id}" chưa có dữ liệu Reading.`);
  }
  return {
    id: full.id,
    title: `${full.title} (Reading)`,
    series: full.series,
    bookLabel: full.source,
    year: full.year,
    moduleType: full.module === 'General' ? 'General Training' : 'Academic',
    difficulty: full.difficulty,
    totalQuestions: r.totalQuestions || r.questionGroups.reduce((s, g) => s + g.questions.length, 0),
    durationMinutes: r.durationMinutes || 60,
    description: r.description || full.description || '',
    passages: r.passages || [],
    questionGroups: r.questionGroups || [],
  };
}

/**
 * Convert a unified Full Test JSON into an IeltsListeningTest view model,
 * normalizing `part.transcript` -> `part.script` seamlessly.
 */
function fullTestToListening(full: IeltsFullTest): IeltsListeningTest {
  const l = full.listening;
  if (!l) {
    throw new Error(`Đề "${full.id}" chưa có dữ liệu Listening.`);
  }
  return {
    id: full.id,
    title: `${full.title} (Listening)`,
    series: full.series,
    bookLabel: full.source,
    year: full.year,
    difficulty: full.difficulty,
    totalQuestions: l.totalQuestions || l.questionGroups.reduce((s, g) => s + g.questions.length, 0),
    durationMinutes: l.durationMinutes || 30,
    description: l.description || full.description || '',
    parts: (l.parts || []).map((part) => ({
      id: part.id,
      partNumber: part.partNumber,
      title: part.title,
      context: part.context,
      audioUrl: part.audioUrl,
      durationSec: part.durationSec || 210,
      script: part.script && part.script.length > 0 ? part.script : part.transcript || [],
    })),
    questionGroups: l.questionGroups || [],
  };
}

/**
 * Load combined skill-level IELTS catalog for Reading/Listening switcher dropdowns
 * and /ielts/tests filtering. Prioritizes unified public/data/ielts/catalog.json
 * and gracefully appends Writing + legacy/roadmap items if present.
 */
export async function loadIeltsCatalog(forceRefresh = false): Promise<IeltsCatalogItem[]> {
  if (catalogCache && !forceRefresh) return catalogCache;

  const items: IeltsCatalogItem[] = [];
  const seenSkillKeys = new Set<string>();

  // 1. Primary source: unified public/data/ielts/catalog.json
  try {
    const unified = await loadIeltsUnifiedCatalog(forceRefresh);
    for (const entry of unified) {
      const moduleType = entry.module === 'General' ? 'General Training' : 'Academic';
      if (entry.hasReading) {
        items.push({
          id: entry.id,
          title: `${entry.title} (${entry.module} Reading)`,
          series: entry.series,
          bookLabel: entry.source,
          year: entry.year,
          skill: 'reading',
          moduleType,
          difficulty: entry.difficulty,
          questionCount: entry.readingQuestionCount || 40,
          durationMinutes: 60,
          topics: entry.topics || [],
          status: entry.status,
          file: entry.file,
        });
        seenSkillKeys.add(`reading:${entry.id}`);
      }
      if (entry.hasListening) {
        items.push({
          id: entry.id,
          title: `${entry.title} (Listening)`,
          series: entry.series,
          bookLabel: entry.source,
          year: entry.year,
          skill: 'listening',
          moduleType,
          difficulty: entry.difficulty,
          questionCount: entry.listeningQuestionCount || 40,
          durationMinutes: 30,
          topics: entry.topics || [],
          status: entry.status,
          file: entry.file,
        });
        seenSkillKeys.add(`listening:${entry.id}`);
      }
    }
  } catch {
    // Fallback cleanly to legacy catalog if unified catalog.json is missing
  }

  // 2. Append IELTS Writing Bank & coming-soon roadmap entries from legacy ielts-catalog.json
  try {
    const res = await fetch(`/data/ielts/ielts-catalog.json?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const legacy = (await res.json()) as IeltsCatalogItem[];
      for (const leg of legacy) {
        const key = `${leg.skill}:${leg.id}`;
        // Skip old mini-sample duplicates if full unified tests are loaded, keep Writing + coming-soon
        if (leg.skill === 'writing' || leg.status === 'coming-soon' || items.length === 0) {
          if (!seenSkillKeys.has(key)) {
            items.push(leg);
            seenSkillKeys.add(key);
          }
        }
      }
    }
  } catch {
    // Ignore optional legacy catalog fetch errors
  }

  if (items.length === 0) {
    throw new Error('Không thể tải danh mục đề thi IELTS.');
  }

  catalogCache = items;
  return items;
}

/**
 * Load IELTS Reading test: tries unified /data/ielts/tests/<testId>.json first,
 * then falls back to legacy /data/ielts/reading/<testId>.json.
 */
export async function loadIeltsReadingTest(testId: string): Promise<IeltsReadingTest> {
  const cached = readingTestCache.get(testId);
  if (cached) return cached;

  try {
    const full = await loadIeltsFullTest(testId);
    if (full.reading) {
      const converted = fullTestToReading(full);
      readingTestCache.set(testId, converted);
      return converted;
    }
  } catch {
    // Fallback to legacy reading/<testId>.json
  }

  const res = await fetch(
    `/data/ielts/reading/${encodeURIComponent(testId)}.json?t=${Date.now()}`,
    { cache: 'no-store' }
  );
  if (!res.ok) {
    throw new Error(`Không tìm thấy đề IELTS Reading "${testId}" (HTTP ${res.status})`);
  }
  const data = (await res.json()) as IeltsReadingTest;
  readingTestCache.set(testId, data);
  return data;
}

/**
 * Load IELTS Listening test: tries unified /data/ielts/tests/<testId>.json first,
 * then falls back to legacy /data/ielts/listening/<testId>.json.
 */
export async function loadIeltsListeningTest(testId: string): Promise<IeltsListeningTest> {
  const cached = listeningTestCache.get(testId);
  if (cached) return cached;

  try {
    const full = await loadIeltsFullTest(testId);
    if (full.listening) {
      const converted = fullTestToListening(full);
      listeningTestCache.set(testId, converted);
      return converted;
    }
  } catch {
    // Fallback to legacy listening/<testId>.json
  }

  const res = await fetch(
    `/data/ielts/listening/${encodeURIComponent(testId)}.json?t=${Date.now()}`,
    { cache: 'no-store' }
  );
  if (!res.ok) {
    throw new Error(`Không tìm thấy đề IELTS Listening "${testId}" (HTTP ${res.status})`);
  }
  const data = (await res.json()) as IeltsListeningTest;
  listeningTestCache.set(testId, data);
  return data;
}
