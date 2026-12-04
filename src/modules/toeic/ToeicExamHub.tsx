import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpenCheck,
  Check,
  FileCheck2,
  Headphones,
  Loader2,
  Play,
  Target,
  X,
} from 'lucide-react';
import {
  ToeicDrillData,
  ToeicDrillMeta,
  ToeicPartNumber,
  ToeicTestData,
  ToeicTestMeta,
} from '../../types';
import { useApp } from '../../context/AppContext';
import {
  loadToeicDrill,
  loadToeicDrillsMeta,
  loadToeicTest,
  loadToeicTestsMeta,
} from '../../utils/toeicLoader';
import {
  getToeicFormatLabel,
  getToeicPartRanges,
  resolveToeicExamFormat,
  TOEIC_PART_LABELS,
} from '../../utils/toeicScore';
import { ToeicExamLaunchConfig, ToeicTestRunner } from './ToeicTestRunner';
import { ToeicDrillRunner } from './ToeicDrillRunner';
import { WrongNotebookView } from './WrongNotebookView';

type HubTab = 'tests' | 'drills' | 'history';
type YearFilterKey =
  | 'all'
  | '2026'
  | '2025'
  | '2024'
  | '2023'
  | '2022'
  | '2021'
  | '2020'
  | '2019'
  | '2018'
  | '2017'
  | '2016'
  | 'other';

const ALL_PARTS: ToeicPartNumber[] = [1, 2, 3, 4, 5, 6, 7];
const YEAR_TABS: { key: YearFilterKey; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: '2026', label: 'ETS 2026' },
  { key: '2025', label: 'ETS 2025' },
  { key: '2024', label: 'ETS 2024' },
  { key: '2023', label: 'ETS 2023' },
  { key: '2022', label: 'ETS 2022' },
  { key: '2021', label: 'ETS 2021' },
  { key: '2020', label: 'ETS 2020' },
  { key: '2019', label: 'ETS 2019' },
  { key: '2018', label: 'ETS 2018' },
  { key: '2017', label: 'ETS 2017' },
  { key: '2016', label: 'ETS 2016' },
  { key: 'other', label: 'Bộ đề khác' },
];

function getTestYearBucket(t: ToeicTestMeta): Exclude<YearFilterKey, 'all'> {
  const s = `${t.series} ${t.title} ${t.id}`.toLowerCase();
  if (s.includes('englishclub') || s.includes('web practice')) return 'other';
  if (t.year >= 2016 && t.year <= 2026) {
    return String(t.year) as Exclude<YearFilterKey, 'all' | 'other'>;
  }
  return 'other';
}

export const ToeicExamHub: React.FC = () => {
  const { wrongQuestions, examHistory } = useApp();
  const { testId: routeTestId } = useParams<{ testId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const searchKey = searchParams.toString();

  const rawTab = searchParams.get('tab') as HubTab | null;
  const activeTab: HubTab =
    rawTab === 'drills' || rawTab === 'history' || rawTab === 'tests' ? rawTab : 'tests';
  const setActiveTab = (nextTab: HubTab) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextTab === 'tests') next.delete('tab');
        else next.set('tab', nextTab);
        next.delete('drill');
        return next;
      },
      { replace: true }
    );
  };

  const [selectedYear, setSelectedYear] = useState<YearFilterKey>('all');
  const [testsMeta, setTestsMeta] = useState<ToeicTestMeta[]>([]);
  const [drillsMeta, setDrillsMeta] = useState<ToeicDrillMeta[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const rawPartParam = Number(searchParams.get('part') || '1');
  const selectedDrillPart: ToeicPartNumber =
    rawPartParam >= 1 && rawPartParam <= 7 ? (rawPartParam as ToeicPartNumber) : 1;
  const setSelectedDrillPart = (part: ToeicPartNumber) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', 'drills');
        next.set('part', String(part));
        return next;
      },
      { replace: true }
    );
  };

  const routeDrillId = searchParams.get('drill');

  // Active exam or drill session
  const [activeTest, setActiveTest] = useState<{
    sessionKey: string;
    data: ToeicTestData;
    config: ToeicExamLaunchConfig;
  } | null>(null);
  const [activeDrill, setActiveDrill] = useState<ToeicDrillData | null>(null);
  const [loadingPayload, setLoadingPayload] = useState<string | null>(null);

  // Refs to prevent stale effect cleanups from ever locking `loadingPayload`
  const loadedTestSessionRef = useRef<string | null>(null);
  const loadedDrillIdRef = useRef<string | null>(null);

  // Test Launch Config Modal
  const [configModalTest, setConfigModalTest] = useState<ToeicTestMeta | null>(null);
  const [launchMode, setLaunchMode] = useState<'full' | 'mini' | 'custom'>('full');
  const [customParts, setCustomParts] = useState<ToeicPartNumber[]>([1, 2, 3, 4, 5, 6, 7]);
  const [customMinutes, setCustomMinutes] = useState<number>(30);

  // Deep-link / F5 / Navigation loader for /tests/:testId(?mode=...&parts=...&duration=...)
  // IMPORTANT: Do NOT include `activeTest` in deps — changing state inside `.then` would trigger cleanup
  // (`cancelled = true`) before `.finally` resets `loadingPayload`, causing the start button to lock up on re-entry.
  useEffect(() => {
    if (!routeTestId) {
      loadedTestSessionRef.current = null;
      setActiveTest(null);
      setLoadingPayload(null);
      setLoadError(null);
      return;
    }

    const sessionKey = `${routeTestId}?${searchKey}`;
    if (loadedTestSessionRef.current === sessionKey) {
      setLoadingPayload(null);
      return;
    }

    let cancelled = false;
    setLoadError(null);
    setLoadingPayload(routeTestId);

    const params = new URLSearchParams(searchKey);
    const modeParam = params.get('mode');
    const resolvedMode: 'full' | 'mini' | 'custom' =
      modeParam === 'mini' || modeParam === 'custom' ? modeParam : 'full';
    const partsParam = params.get('parts') || params.get('part');
    let parsedParts: ToeicPartNumber[] = ALL_PARTS;
    if (partsParam) {
      const nums = partsParam
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n): n is ToeicPartNumber => n >= 1 && n <= 7);
      if (nums.length > 0) {
        parsedParts = Array.from(new Set(nums)).sort((a, b) => a - b);
      }
    }
    const durParam = Number(params.get('duration') || '0');

    loadToeicTest(routeTestId)
      .then((data) => {
        if (cancelled) return;
        const durationMinutes =
          durParam > 0
            ? durParam
            : resolvedMode === 'mini'
            ? Math.max(15, Math.round((data.durationMinutes || 120) / 2))
            : data.durationMinutes || 120;
        const finalMode: 'full' | 'mini' | 'custom' =
          parsedParts.length < 7 && resolvedMode === 'full' ? 'custom' : resolvedMode;
        loadedTestSessionRef.current = sessionKey;
        setActiveTest({
          sessionKey,
          data,
          config: {
            mode: finalMode,
            selectedParts: parsedParts,
            durationMinutes,
          },
        });
        setLoadingPayload(null);
      })
      .catch((err) => {
        if (cancelled) return;
        loadedTestSessionRef.current = null;
        setActiveTest(null);
        setLoadError(err instanceof Error ? err.message : 'Không thể tải đề thi ETS này');
        setLoadingPayload(null);
      });

    return () => {
      cancelled = true;
    };
  }, [routeTestId, searchKey]);

  // Deep-link / F5 loader for /tests?tab=drills&drill=<drillId>
  useEffect(() => {
    if (!routeDrillId || routeTestId) {
      loadedDrillIdRef.current = null;
      setActiveDrill(null);
      if (!routeTestId) setLoadingPayload(null);
      return;
    }
    if (loadedDrillIdRef.current === routeDrillId) {
      setLoadingPayload(null);
      return;
    }

    let cancelled = false;
    setLoadError(null);
    setLoadingPayload(routeDrillId);
    loadToeicDrill(routeDrillId)
      .then((data) => {
        if (cancelled) return;
        loadedDrillIdRef.current = routeDrillId;
        setActiveDrill(data);
        setLoadingPayload(null);
      })
      .catch((err) => {
        if (cancelled) return;
        loadedDrillIdRef.current = null;
        setActiveDrill(null);
        setLoadError(err instanceof Error ? err.message : 'Không thể tải chuyên đề luyện tập');
        setLoadingPayload(null);
      });

    return () => {
      cancelled = true;
    };
  }, [routeDrillId, routeTestId]);

  // Close Config Modal cleanly on Esc & lock body scroll while open
  useEffect(() => {
    if (!configModalTest) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfigModalTest(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [configModalTest]);

  useEffect(() => {
    let mounted = true;
    Promise.all([loadToeicTestsMeta(), loadToeicDrillsMeta()])
      .then(([tm, dm]) => {
        if (!mounted) return;
        setTestsMeta(tm);
        setDrillsMeta(dm);
      })
      .catch((err) => {
        if (mounted) setLoadError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu TOEIC');
      })
      .finally(() => {
        if (mounted) setLoadingMeta(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const readyTests = useMemo(
    () => testsMeta.filter((t) => t.status === 'ready'),
    [testsMeta]
  );

  const yearCounts = useMemo(() => {
    const counts: Record<YearFilterKey, number> = {
      all: readyTests.length,
      '2026': 0,
      '2025': 0,
      '2024': 0,
      '2023': 0,
      '2022': 0,
      '2021': 0,
      '2020': 0,
      '2019': 0,
      '2018': 0,
      '2017': 0,
      '2016': 0,
      other: 0,
    };
    readyTests.forEach((t) => {
      const b = getTestYearBucket(t);
      counts[b] += 1;
    });
    return counts;
  }, [readyTests]);

  const testsByYearGroup = useMemo(() => {
    const filtered =
      selectedYear === 'all'
        ? readyTests
        : readyTests.filter((t) => getTestYearBucket(t) === selectedYear);

    const bucketOrder: Exclude<YearFilterKey, 'all'>[] = [
      '2026',
      '2025',
      '2024',
      '2023',
      '2022',
      '2021',
      '2020',
      '2019',
      '2018',
      '2017',
      '2016',
      otherKey(),
    ];
    const bucketLabels: Record<Exclude<YearFilterKey, 'all'>, string> = {
      '2026': 'ETS TOEIC 2026',
      '2025': 'ETS TOEIC 2025',
      '2024': 'ETS TOEIC 2024',
      '2023': 'ETS TOEIC 2023',
      '2022': 'ETS TOEIC 2022',
      '2021': 'ETS TOEIC 2021',
      '2020': 'ETS TOEIC 2020',
      '2019': 'ETS TOEIC 2019',
      '2018': 'ETS TOEIC 2018',
      '2017': 'ETS TOEIC 2017',
      '2016': 'ETS TOEIC 2016 (Format cũ)',
      other: 'Bộ đề luyện tập khác',
    };

    const grouped = new Map<Exclude<YearFilterKey, 'all'>, ToeicTestMeta[]>();
    filtered.forEach((t) => {
      const b = getTestYearBucket(t);
      const arr = grouped.get(b) || [];
      arr.push(t);
      grouped.set(b, arr);
    });

    const result: { key: string; label: string; items: ToeicTestMeta[] }[] = [];
    bucketOrder.forEach((b) => {
      const items = grouped.get(b);
      if (!items || items.length === 0) return;
      items.sort((a, bItem) => {
        if (a.testNumber !== bItem.testNumber) return a.testNumber - bItem.testNumber;
        return bItem.questionCount - a.questionCount || a.title.localeCompare(bItem.title);
      });
      result.push({ key: b, label: bucketLabels[b], items });
    });
    return result;
  }, [readyTests, selectedYear]);

  const drillsForActivePart = useMemo(
    () => drillsMeta.filter((d) => d.part === selectedDrillPart),
    [drillsMeta, selectedDrillPart]
  );

  const openTestModal = (meta: ToeicTestMeta) => {
    setLoadError(null);
    if (!routeTestId) setLoadingPayload(null);
    setConfigModalTest(meta);
    setLaunchMode('full');
    setCustomParts([1, 2, 3, 4, 5, 6, 7]);
    setCustomMinutes(meta.durationMinutes);
  };

  const handleStartTest = () => {
    if (!configModalTest) return;
    const chosenParts = [...(launchMode === 'custom' ? customParts : ALL_PARTS)].sort(
      (a, b) => a - b
    );
    if (chosenParts.length === 0) return;

    const duration =
      launchMode === 'full'
        ? configModalTest.durationMinutes
        : launchMode === 'mini'
        ? configModalTest.miniDurationMinutes
        : customMinutes;

    const targetId = configModalTest.id;
    loadedTestSessionRef.current = null;
    setConfigModalTest(null);

    const qs = new URLSearchParams();
    if (launchMode !== 'full') qs.set('mode', launchMode);
    if (launchMode === 'custom') qs.set('parts', chosenParts.join(','));
    if (duration !== configModalTest.durationMinutes) qs.set('duration', String(duration));
    const qstr = qs.toString();
    navigate(`/tests/${encodeURIComponent(targetId)}${qstr ? `?${qstr}` : ''}`);
  };

  const handleStartDrill = (meta: ToeicDrillMeta) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', 'drills');
      next.set('part', String(meta.part));
      next.set('drill', meta.id);
      return next;
    });
  };

  const handleRetakeFromHistory = (testId: string) => {
    const found = testsMeta.find((t) => t.id === testId && t.status === 'ready');
    if (found) {
      setActiveTab('tests');
      openTestModal(found);
    }
  };

  const currentSessionKey = routeTestId ? `${routeTestId}?${searchKey}` : '';

  // Loading state on deep link / F5 / navigation of /tests/:testId or /tests?drill=...
  if (
    (routeTestId && (!activeTest || activeTest.sessionKey !== currentSessionKey)) ||
    (routeDrillId && !routeTestId && (!activeDrill || activeDrill.id !== routeDrillId))
  ) {
    if (loadError) {
      return (
        <div className="mx-auto max-w-xl rounded-2xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-[#141923] p-8 text-center space-y-4">
          <AlertTriangle className="mx-auto h-9 w-9 text-rose-600 dark:text-rose-400" />
          <p className="text-base font-bold text-slate-900 dark:text-slate-100">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              loadedTestSessionRef.current = null;
              setLoadingPayload(null);
              setLoadError(null);
              navigate('/tests', { replace: true });
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white dark:text-white transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại kho đề thi TOEIC
          </button>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] p-12 flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600 dark:text-blue-400" />
        <p className="text-sm font-semibold">
          {routeTestId ? 'Đang tải đề thi TOEIC ETS...' : 'Đang tải chuyên đề luyện tập...'}
        </p>
      </div>
    );
  }

  // Active Exam Runner View
  if (routeTestId && activeTest && activeTest.sessionKey === currentSessionKey) {
    return (
      <ToeicTestRunner
        key={activeTest.sessionKey}
        test={activeTest.data}
        config={activeTest.config}
        onExit={() => {
          loadedTestSessionRef.current = null;
          setActiveTest(null);
          setLoadingPayload(null);
          setConfigModalTest(null);
          navigate('/tests');
        }}
      />
    );
  }

  // Active Drill Runner View
  if (routeDrillId && !routeTestId && activeDrill && activeDrill.id === routeDrillId) {
    return (
      <ToeicDrillRunner
        drill={activeDrill}
        onBack={() => {
          loadedDrillIdRef.current = null;
          setActiveDrill(null);
          setLoadingPayload(null);
          setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.delete('drill');
            return next;
          });
        }}
      />
    );
  }

  const readyTestsCount = readyTests.length;
  const totalDrillQuestions = drillsMeta.reduce((acc, d) => acc + d.questionCount, 0);
  const totalTestQuestions = readyTests.reduce((acc, t) => acc + t.questionCount, 0);

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      {/* Clean Editorial Header */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] px-5 py-6 sm:px-7 sm:py-7">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              Trung tâm luyện thi TOEIC chuẩn ETS 2016–2026
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Phòng thi thử 990 &amp; Luyện chuyên sâu 7 Part
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Thi thật Full Test với audio xuyên suốt, hoặc chọn từng Part để luyện riêng từng câu/nhóm câu. Chấm điểm quy đổi 990 kèm giải thích chi tiết theo yêu cầu.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] px-4 py-3">
              <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {readyTestsCount}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Đề ETS ({totalTestQuestions.toLocaleString()} câu)
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] px-4 py-3">
              <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {drillsMeta.length}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Chuyên đề ({totalDrillQuestions} câu)
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1117] px-4 py-3">
              <p className="text-xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                {wrongQuestions.length}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Câu cần ôn lại</p>
            </div>
          </div>
        </div>
      </section>

      {/* Clean 3-Tab Switcher */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-[#0F141D] p-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('tests')}
          className={`flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
            activeTab === 'tests'
              ? 'bg-white dark:bg-[#18202E] text-slate-900 dark:text-slate-100 shadow-sm border border-slate-200/80 dark:border-slate-700/80'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <FileCheck2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span>Bộ đề ETS ({readyTestsCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('drills')}
          className={`flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
            activeTab === 'drills'
              ? 'bg-white dark:bg-[#18202E] text-slate-900 dark:text-slate-100 shadow-sm border border-slate-200/80 dark:border-slate-700/80'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span>Luyện 7 Part ({drillsMeta.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
            activeTab === 'history'
              ? 'bg-white dark:bg-[#18202E] text-slate-900 dark:text-slate-100 shadow-sm border border-slate-200/80 dark:border-slate-700/80'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
          <span>Lịch sử &amp; Sổ tay ({wrongQuestions.length})</span>
        </button>
      </div>

      {loadError && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
          {loadError}
        </div>
      )}

      {loadingMeta ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] p-12 flex items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />
          <span className="text-sm font-medium">Đang tải kho đề ETS...</span>
        </div>
      ) : (
        <>
          {/* ================= TAB 1: ETS TESTS GRID ================= */}
          {activeTab === 'tests' && (
            <div className="space-y-6">
              {/* Year Filter Strip */}
              <div className="flex flex-wrap items-center gap-1.5">
                {YEAR_TABS.filter((yt) => yt.key === 'all' || yearCounts[yt.key] > 0).map((yt) => {
                  const cnt = yearCounts[yt.key];
                  const active = selectedYear === yt.key;
                  return (
                    <button
                      key={yt.key}
                      type="button"
                      onClick={() => setSelectedYear(yt.key)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                        active
                          ? 'bg-blue-600 text-white dark:text-white'
                          : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <span>{yt.label}</span>
                      <span className={active ? 'opacity-85' : 'text-slate-400 dark:text-slate-500'}>
                        {cnt}
                      </span>
                    </button>
                  );
                })}
              </div>

              {testsByYearGroup.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] p-10 text-center space-y-1.5">
                  <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Chưa có bộ đề cho mục này
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Hãy chọn bộ năm khác ở thanh lọc phía trên.
                  </p>
                </div>
              ) : (
                testsByYearGroup.map((group) => (
                  <section key={group.key} className="space-y-3.5">
                    <div className="flex items-baseline justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                        {group.label}
                      </h2>
                      <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                        {group.items.length} đề thi
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {group.items.map((t) => {
                        const fmt = resolveToeicExamFormat(t);
                        const bestAttempt = examHistory
                          .filter((h) => h.testId === t.id && h.totalScore !== null)
                          .sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0))[0];

                        return (
                          <article
                            key={t.id}
                            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] hover:border-slate-300 dark:hover:border-slate-700 p-5 flex flex-col justify-between gap-4 transition"
                          >
                            <div className="space-y-2">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                  {getToeicFormatLabel(fmt)}
                                </span>
                                {bestAttempt && (
                                  <span className="text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                                    Cao nhất {bestAttempt.totalScore}/990
                                  </span>
                                )}
                              </div>

                              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                                {t.title}
                              </h3>

                              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                                {t.subtitle}
                              </p>

                              <p className="pt-1 text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                                {t.questionCount} câu · {t.durationMinutes} phút · L {t.listeningCount} / R {t.readingCount}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => openTestModal(t)}
                              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-blue-600 hover:border-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:border-blue-600 dark:hover:text-white py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 transition active:scale-[0.99]"
                            >
                              <Play className="h-3.5 w-3.5 fill-current" />
                              <span>Vào phòng thi / Chọn Part</span>
                            </button>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                ))
              )}
            </div>
          )}

          {/* ================= TAB 2: 7-PART TOPIC DRILLS ================= */}
          {activeTab === 'drills' && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-1.5">
                {ALL_PARTS.map((p) => {
                  const count = drillsMeta.filter((d) => d.part === p).length;
                  const active = selectedDrillPart === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setSelectedDrillPart(p)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                        active
                          ? 'bg-blue-600 text-white dark:text-white'
                          : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      {p <= 4 ? (
                        <Headphones className="h-3.5 w-3.5" />
                      ) : (
                        <BookOpenCheck className="h-3.5 w-3.5" />
                      )}
                      <span>Part {p}</span>
                      <span className={active ? 'opacity-85' : 'text-slate-400 dark:text-slate-500'}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {TOEIC_PART_LABELS[selectedDrillPart].name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {TOEIC_PART_LABELS[selectedDrillPart].shortDesc} · {drillsForActivePart.length} chuyên đề
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {drillsForActivePart.map((d) => {
                  const isLoading = loadingPayload === d.id;
                  return (
                    <article
                      key={d.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] hover:border-slate-300 dark:hover:border-slate-700 p-5 flex flex-col justify-between gap-4 transition"
                    >
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {d.focusTag} · {d.difficulty}
                        </p>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                          {d.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {d.subtitle}
                        </p>
                        <p className="pt-1 text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                          {d.questionCount} câu · ~{d.estimatedMinutes} phút
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={Boolean(loadingPayload)}
                        onClick={() => handleStartDrill(d)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-blue-600 hover:border-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:border-blue-600 dark:hover:text-white py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 transition"
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Đang tải bài tập...
                          </>
                        ) : (
                          <span>Luyện chuyên đề ngay</span>
                        )}
                      </button>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= TAB 3: HISTORY & WRONG QUESTIONS NOTEBOOK ================= */}
          {activeTab === 'history' && (
            <WrongNotebookView onRetakeTest={handleRetakeFromHistory} />
          )}
        </>
      )}

      {/* ================= EXAM LAUNCH CONFIG MODAL ================= */}
      {configModalTest && (
        <div
          data-config-modal-backdrop="true"
          onClick={() => setConfigModalTest(null)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-0 sm:p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Cấu hình phòng thi — ${configModalTest.title}`}
            data-config-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-xl max-h-[90dvh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141923] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-4 shrink-0">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Cấu hình phòng thi · {getToeicFormatLabel(resolveToeicExamFormat(configModalTest))}
                </p>
                <h3 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                  {configModalTest.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfigModalTest(null)}
                aria-label="Đóng cấu hình phòng thi"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto space-y-5">
              {/* Mode Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    id: 'full' as const,
                    title: 'Thi thật (Full Test)',
                    desc: `${configModalTest.questionCount} câu · ${configModalTest.durationMinutes}p. 1 thanh Audio xuyên suốt 46 phút.`,
                  },
                  {
                    id: 'custom' as const,
                    title: 'Luyện tập (Chọn Part)',
                    desc: 'Chọn từng Part 1–7. Audio cắt riêng từng câu/nhóm câu.',
                  },
                  {
                    id: 'mini' as const,
                    title: 'Mini Test (50%)',
                    desc: `Rút gọn 50% (${configModalTest.miniDurationMinutes}p). Audio riêng từng câu/nhóm câu.`,
                  },
                ].map((m) => {
                  const selected = launchMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      data-launch-mode={m.id}
                      onClick={() => setLaunchMode(m.id)}
                      className={`rounded-xl border p-3.5 text-left transition ${
                        selected
                          ? 'border-blue-600 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/30 ring-1 ring-blue-600/20'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1117] hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {m.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {m.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Custom Part Selection */}
              {launchMode === 'custom' && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1117] p-4 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Chọn các Part muốn luyện
                    </p>
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setCustomParts([1, 2, 3, 4])}
                        className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Listening
                      </button>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <button
                        type="button"
                        onClick={() => setCustomParts([5, 6, 7])}
                        className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Reading
                      </button>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <button
                        type="button"
                        onClick={() => setCustomParts([])}
                        className="font-medium text-slate-500 dark:text-slate-400 hover:underline"
                      >
                        Bỏ chọn
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(() => {
                      const fmt = resolveToeicExamFormat(configModalTest);
                      const ranges = getToeicPartRanges(configModalTest.partCounts, fmt);
                      return ALL_PARTS.map((p) => {
                        const checked = customParts.includes(p);
                        const r = ranges[p];
                        return (
                          <button
                            key={p}
                            type="button"
                            data-custom-part={p}
                            onClick={() =>
                              setCustomParts((prev) =>
                                prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
                              )
                            }
                            className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold tabular-nums transition ${
                              checked
                                ? 'border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                            }`}
                          >
                            <div className="text-left">
                              <div>
                                Part {p} ({r.count})
                              </div>
                              {r.count > 0 && (
                                <div className="text-[11px] font-normal opacity-75">
                                  Q{r.start}–{r.end}
                                </div>
                              )}
                            </div>
                            {checked && <Check className="h-3.5 w-3.5 shrink-0" />}
                          </button>
                        );
                      });
                    })()}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <label
                      htmlFor="toeic-custom-minutes"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Thời gian làm bài
                    </label>
                    <select
                      id="toeic-custom-minutes"
                      value={customMinutes}
                      onChange={(e) => setCustomMinutes(Number(e.target.value))}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {[10, 15, 20, 30, 45, 60, 90, 120].map((m) => (
                        <option key={m} value={m}>
                          {m} phút
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0F141D] px-5 py-3.5 shrink-0">
              <button
                type="button"
                onClick={() => setConfigModalTest(null)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition"
              >
                Hủy
              </button>
              <button
                type="button"
                data-start-exam-btn="true"
                disabled={launchMode === 'custom' && customParts.length === 0}
                onClick={handleStartTest}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 px-5 py-2 text-xs sm:text-sm font-semibold text-white dark:text-white transition active:scale-[0.99]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Bắt đầu làm bài ngay</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function otherKey(): Exclude<YearFilterKey, 'all'> {
  return 'other';
}
