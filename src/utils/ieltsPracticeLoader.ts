import { IeltsPracticeTopicDetail, IeltsPracticeTopicMeta } from '../types';

let practiceMetaCache: IeltsPracticeTopicMeta[] | null = null;
const practiceTopicCache = new Map<string, IeltsPracticeTopicDetail>();

export async function loadIeltsPracticeMeta(
  forceRefresh = false
): Promise<IeltsPracticeTopicMeta[]> {
  if (practiceMetaCache && !forceRefresh) return practiceMetaCache;
  const res = await fetch(`/data/ielts/practice/practice-meta.json?t=${Date.now()}`, {
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Không thể tải danh mục Luyện dạng bài IELTS (HTTP ${res.status})`);
  }
  const data = (await res.json()) as IeltsPracticeTopicMeta[];
  practiceMetaCache = data;
  return data;
}

export async function loadIeltsPracticeTopic(
  file: string
): Promise<IeltsPracticeTopicDetail> {
  const cached = practiceTopicCache.get(file);
  if (cached) return cached;
  const res = await fetch(
    `/data/ielts/practice/${encodeURIComponent(file)}?t=${Date.now()}`,
    { cache: 'no-store' }
  );
  if (!res.ok) {
    throw new Error(`Không thể tải chuyên đề luyện tập (${file}, HTTP ${res.status})`);
  }
  const data = (await res.json()) as IeltsPracticeTopicDetail;
  practiceTopicCache.set(file, data);
  return data;
}
