'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleBackslashIcon,
  ClockIcon,
  Cross2Icon,
  DownloadIcon,
  EnterFullScreenIcon,
  ExclamationTriangleIcon,
  ExitFullScreenIcon,
  FileTextIcon,
  Pencil1Icon,
  ReaderIcon,
  ReloadIcon,
  TableIcon,
} from '@radix-ui/react-icons';
import {
  buildKonfirmasiNarasi,
  buildRingkasanKonteksFallback,
  EKSPOSE_CATEGORIES,
  EKSPOSE_GRAFIK_SLIDES,
  extractKesimpulanContent,
  parseBoldSegments,
  type AiDataReadiness,
  type EksposeGrafikKey,
} from '@/lib/ekspose-config';
import { tentukanRentang, tentukanRentangItemSurvei } from '@/lib/hitung';
import { EKSPOSE_SLIDE_KRITERIA_MAP } from '@/lib/wawancara-kriteria';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip as ChartJsTooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { PrinterIcon } from '@/components/ui/icons';
import { Progress } from '@/components/ui/progress';
import { StatusBanner } from '@/components/ui/status-banner';
import { CardsGridSkeleton } from '@/components/ui/page-skeletons';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import IncompleteEksposeModal, {
  type IncompletePesertaItem,
  type PendingFinalAction,
} from '@/components/kegiatan/IncompleteEksposeModal';
import EksposeDataTable from '@/components/kegiatan/EksposeDataTable';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  fetchJsonWithCache,
  getClientCache,
  invalidateClientCache,
} from '@/lib/client-cache';
import {
  apiFetchJson,
  CLIENT_NETWORK_ERROR_MESSAGE,
  formatClientErrorMessage,
  isBrowserOffline,
  parseApiErrorFromResponse,
} from '@/lib/client-error';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, ChartJsTooltip, Legend);

// Plugin Chart.js untuk menampilkan angka peserta tepat di samping kanan ujung batang horizontal
const horizontalBarLabelPlugin = {
  id: 'horizontalBarLabelPlugin',
  afterDatasetsDraw(chart: any) {
    const { ctx } = chart;
    ctx.save();
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    chart.data.datasets.forEach((dataset: any, datasetIndex: number) => {
      const meta = chart.getDatasetMeta(datasetIndex);
      meta.data.forEach((bar: any, index: number) => {
        const value = dataset.data[index];
        if (typeof value === 'number') {
          ctx.fillStyle = '#1e293b';
          ctx.fillText(value.toString(), bar.x + 8, bar.y);
        }
      });
    });
    ctx.restore();
  },
};

function renderFormattedText(text: string) {
  const parts = parseBoldSegments(text);
  if (parts.length === 0) return null;
  return (
    <>
      {parts.map((part, i) =>
        part.bold ? (
          <strong key={i} className="font-semibold text-slate-900">
            {part.text}
          </strong>
        ) : (
          <span key={i}>{part.text}</span>
        )
      )}
    </>
  );
}

interface KriteriaKonfirmasiItem {
  kriteria: string;
  judul: string;
  totalPeserta: number;
  ya: number;
  tidak: number;
  belumKonfirmasi: number;
}

function KonfirmasiWawancaraNotes({
  slideKey,
  konfirmasiMap,
  variant = 'blue',
}: {
  slideKey: keyof typeof EKSPOSE_SLIDE_KRITERIA_MAP;
  konfirmasiMap?: Record<string, KriteriaKonfirmasiItem> | null;
  variant?: 'blue' | 'peach';
}) {
  const sentences = buildKonfirmasiNarasi(konfirmasiMap, slideKey);
  if (sentences.length === 0) return null;

  const wrapperClass =
    variant === 'peach'
      ? 'mt-4 rounded-md border border-[#E5B88B] bg-white/80 p-3'
      : 'mt-4 rounded-md border border-[#B2C2DE] bg-white/85 p-3';

  return (
    <div className={wrapperClass}>
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <p className="text-[11px] font-semibold text-slate-900">
          Catatan Konfirmasi Wawancara (Data Aktual)
        </p>
      </div>
      <div className="mt-1.5 space-y-1.5 text-[11px] leading-relaxed text-slate-800">
        {sentences.map((kalimat, idx) => (
          <p key={idx}>{kalimat}</p>
        ))}
      </div>
    </div>
  );
}

interface AiQueueJob {
  id: string;
  batchId: string | null;
  grafikKey: string;
  status: string;
  attempts: number;
  maxAttempts: number;
  modelUsed: string | null;
  lastError: string | null;
  nextRunAt: string;
}

const SLIDE_QUEUE_LABELS: Record<string, string> = {
  grafik1: 'Slide 1 (Grafik 1)',
  grafik2: 'Slide 2 (Grafik 2)',
  grafik3: 'Slide 3 (Grafik 3)',
  grafik4: 'Slide 4 (Grafik 4)',
  grafik5: 'Slide 5 (Grafik 5)',
  kesimpulan: 'Slide 6 (Kesimpulan & Rekomendasi)',
};

const splitPoin4Lines = (poin4: string): [string, string] => {
  const lines = String(poin4 || '').split('\n');
  return [lines[0] ?? '', lines.slice(1).join('\n')];
};

const joinPoin4Lines = (rek2: string, rek3: string): string => {
  const clean2 = rek2.replace(/\r?\n/g, ' ');
  const clean3 = rek3.replace(/\r?\n/g, ' ');
  return clean3.trim().length > 0 ? `${clean2}\n${clean3}` : clean2;
};

export default function KegiatanEksposeClient({
  kegiatanId,
  viewerRole = 'SUPER_ADMIN',
}: {
  kegiatanId: string;
  viewerRole?: 'SUPER_ADMIN' | 'EVALUATOR';
}) {
  const isEvaluator = viewerRole === 'EVALUATOR';
  const q = `kegiatanId=${encodeURIComponent(kegiatanId)}`;
  const eksposeUrl = `/api/ekspose?${q}`;
  const pembahasanUrl = `/api/ai/pembahasan?${q}`;
  const queueUrl = `/api/ai/queue?${q}`;

  const cachedEkspose = getClientCache<any>(eksposeUrl);
  const cachedPembahasan = getClientCache<any>(pembahasanUrl);
  const cachedQueue = getClientCache<any>(queueUrl);

  const [data, setData] = useState<any>(cachedEkspose?.data ?? null);
  const [pembahasanMap, setPembahasanMap] = useState<Record<string, any>>(
    cachedPembahasan?.data?.data ?? {}
  );
  const [loading, setLoading] = useState(
    isEvaluator
      ? !cachedEkspose?.data
      : !cachedEkspose?.data || !cachedPembahasan?.data?.success
  );
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [activeJobs, setActiveJobs] = useState<AiQueueJob[]>([]);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [cancellingQueue, setCancellingQueue] = useState(false);
  const [confirmRegenerateAllOpen, setConfirmRegenerateAllOpen] = useState(false);
  const [confirmCancelQueueOpen, setConfirmCancelQueueOpen] = useState(false);
  const [pendingFinalAction, setPendingFinalAction] = useState<PendingFinalAction | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [downloadingPptx, setDownloadingPptx] = useState(false);
  const [downloadingPdfEkspose, setDownloadingPdfEkspose] = useState(false);
  const [activeMode, setActiveMode] = useState<'data' | 'slide'>('data');
  const [hoveredSlideCell, setHoveredSlideCell] = useState<{
    slideKey: EksposeGrafikKey;
    categoryIdx: number;
    series?: 'A' | 'B';
  } | null>(null);
  const [slideDrilldown, setSlideDrilldown] = useState<{
    slideKey: EksposeGrafikKey;
    series: 'A' | 'B';
    categoryIdx: number;
  } | null>(null);
  const [presentationSlideIdx, setPresentationSlideIdx] = useState<number | null>(null);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const dataTabRef = useRef<HTMLButtonElement | null>(null);
  const slideTabRef = useRef<HTMLButtonElement | null>(null);
  const fullscreenBtnRef = useRef<HTMLButtonElement | null>(null);
  const presentationStageRef = useRef<HTMLDivElement | null>(null);
  const prevSlideBtnRef = useRef<HTMLButtonElement | null>(null);
  const nextSlideBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!slideDrilldown) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSlideDrilldown(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slideDrilldown]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const workerRunningRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    const syncModeFromUrl = () => {
      if (typeof window === 'undefined') return;
      const hash = window.location.hash.replace(/^#/, '');
      const params = new URLSearchParams(window.location.search);
      const isSlideHash =
        hash === 'kesimpulan' || /^grafik[1-5]$/.test(hash);
      if (isSlideHash || params.get('mode') === 'slide') {
        setActiveMode('slide');
        if (isSlideHash) {
          requestAnimationFrame(() => {
            document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
        }
      }
    };

    syncModeFromUrl();
    window.addEventListener('hashchange', syncModeFromUrl);
    return () => window.removeEventListener('hashchange', syncModeFromUrl);
  }, []);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = activeMode === 'data' ? 'slide' : 'data';
      setActiveMode(next);
      (next === 'data' ? dataTabRef : slideTabRef).current?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveMode('data');
      dataTabRef.current?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveMode('slide');
      slideTabRef.current?.focus();
    }
  };

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    poin1: '',
    poin2: '',
    poin3: '',
    poin4: '',
  });

  const availableGrafikSlides = EKSPOSE_GRAFIK_SLIDES.filter((meta) =>
    Boolean(data?.rekap?.[meta.key])
  );
  const presentationTotalSlides = availableGrafikSlides.length + 1;

  const openFullScreenPreview = () => {
    const pesertaCount = data?.ringkasan?.totalPeserta ?? 0;
    if (pesertaCount === 0 || editingKey !== null) return;
    setSlideDrilldown(null);
    setPresentationSlideIdx(0);

    requestAnimationFrame(() => {
      const el = presentationStageRef.current;
      if (el && typeof el.requestFullscreen === 'function' && !document.fullscreenElement) {
        void el.requestFullscreen().catch(() => {
          // Fallback otomatis ke viewport overlay penuh
        });
      }
    });
  };

  const closeFullScreenPreview = () => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    setPresentationSlideIdx(null);
    requestAnimationFrame(() => {
      fullscreenBtnRef.current?.focus();
    });
  };

  const toggleNativeFullscreen = () => {
    const el = presentationStageRef.current;
    if (!el || typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else if (typeof el.requestFullscreen === 'function') {
      void el.requestFullscreen().catch(() => {});
    }
  };

  const goToPresentationSlide = (nextIdx: number, focusEdgeSource?: 'prev' | 'next') => {
    const maxIdx = Math.max(0, presentationTotalSlides - 1);
    const clamped = Math.max(0, Math.min(maxIdx, nextIdx));
    setPresentationSlideIdx(clamped);

    if (focusEdgeSource === 'prev' && clamped === 0) {
      requestAnimationFrame(() => nextSlideBtnRef.current?.focus());
    } else if (focusEdgeSource === 'next' && clamped === maxIdx) {
      requestAnimationFrame(() => prevSlideBtnRef.current?.focus());
    }
  };

  useEffect(() => {
    if (presentationSlideIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        closeFullScreenPreview();
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goToPresentationSlide(presentationSlideIdx + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goToPresentationSlide(presentationSlideIdx - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToPresentationSlide(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToPresentationSlide(Math.max(0, presentationTotalSlides - 1));
      } else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleNativeFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presentationSlideIdx, presentationTotalSlides]);

  const scheduleNextWorkerTick = (delayMs: number) => {
    if (!mountedRef.current) return;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    timerRef.current = setTimeout(() => {
      void runWorkerLoop();
    }, Math.max(0, delayMs));
  };

  const runWorkerLoop = async () => {
    if (workerRunningRef.current || !mountedRef.current) return;
    workerRunningRef.current = true;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    try {
      const json = await apiFetchJson<any>('/api/ai/queue/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kegiatanId }),
        fallbackError: 'Gagal memproses antrean AI. Coba muat ulang halaman.',
      });
      if (!mountedRef.current) return;

      if (!json.success) {
        setQueueError(json.error || 'Gagal memproses antrean AI. Coba muat ulang halaman.');
        if (Array.isArray(json.activeJobs)) {
          setActiveJobs(json.activeJobs);
        }
        return;
      }

      setQueueError(null);
      if (json.savedPembahasan?.grafikKey) {
        invalidateClientCache(pembahasanUrl);
        setPembahasanMap((prev) => ({
          ...prev,
          [json.savedPembahasan.grafikKey]: json.savedPembahasan,
        }));
        if (json.usedTemplateFallback || json.savedPembahasan.sumber === 'template') {
          const slideLabel =
            SLIDE_QUEUE_LABELS[json.savedPembahasan.grafikKey] ||
            json.savedPembahasan.grafikKey;
          const reason = json.fallbackReason ? ` (${json.fallbackReason})` : '';
          setFallbackNotice(
            `${slideLabel} menggunakan templat resmi cadangan agar angka tetap akurat${reason}. Anda dapat mencoba buat ulang atau menyunting manual.`
          );
        }
      }

      if (Array.isArray(json.activeJobs)) {
        invalidateClientCache(queueUrl);
        setActiveJobs(json.activeJobs);
      }

      const hasMore = (json.remainingCount ?? 0) > 0 || (json.processingCount ?? 0) > 0;
      workerRunningRef.current = false;
      if (hasMore) {
        scheduleNextWorkerTick(json.nextWaitMs ?? 1200);
      }
      return;
    } catch (err) {
      console.error('Queue worker error:', err);
      if (mountedRef.current) {
        setQueueError(
          formatClientErrorMessage(
            err,
            'Gagal memproses antrean AI. Coba muat ulang halaman.'
          )
        );
      }
    } finally {
      workerRunningRef.current = false;
    }
  };

  const fetchData = async (options?: { force?: boolean; silent?: boolean }) => {
    try {
      if (!options?.silent) setLoading(true);
      setFetchError(null);

      if (isEvaluator) {
        const { data: jsonEkspose } = await fetchJsonWithCache<any>(eksposeUrl, {
          force: options?.force,
        });
        if (!jsonEkspose.success) {
          if (!options?.silent) {
            setFetchError(
              jsonEkspose.error || 'Gagal memuat data ekspose tim. Coba muat ulang halaman.'
            );
          }
          return;
        }
        setData(jsonEkspose);
        return;
      }

      const [{ data: jsonEkspose }, { data: jsonPembahasan }, { data: jsonQueue }] =
        await Promise.all([
          fetchJsonWithCache<any>(eksposeUrl, { force: options?.force }),
          fetchJsonWithCache<any>(pembahasanUrl, { force: options?.force }),
          fetchJsonWithCache<any>(queueUrl, { force: true }),
        ]);

      if (!jsonEkspose.success) {
        if (!options?.silent) {
          setFetchError(
            jsonEkspose.error || 'Gagal memuat data slide ekspose. Coba muat ulang halaman.'
          );
        }
        return;
      }

      setData(jsonEkspose);
      if (jsonPembahasan.success) setPembahasanMap(jsonPembahasan.data);
      if (jsonQueue.success) {
        const jobs: AiQueueJob[] = Array.isArray(jsonQueue.activeJobs)
          ? jsonQueue.activeJobs
          : [];
        setActiveJobs(jobs);
        if ((jsonQueue.queuedCount ?? 0) > 0 || (jsonQueue.processingCount ?? 0) > 0) {
          scheduleNextWorkerTick(jsonQueue.nextWaitMs ?? 300);
        }
      }
    } catch (err: any) {
      console.error('Error fetching ekspose data:', err);
      if (!options?.silent) {
        setFetchError(
          formatClientErrorMessage(
            err,
            'Gagal memuat data slide ekspose. Coba muat ulang halaman.'
          )
        );
      }
    } finally {
      if (!options?.silent) setLoading(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    const hasCached = isEvaluator
      ? Boolean(cachedEkspose?.data?.success)
      : Boolean(cachedEkspose?.data?.success && cachedPembahasan?.data?.success);
    if (hasCached) {
      void fetchData({ force: true, silent: true });
    } else {
      void fetchData();
    }
    return () => {
      mountedRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kegiatanId]);

  const handleRegenerate = async (grafikKey: string) => {
    try {
      if (editingKey === grafikKey || grafikKey === 'all') {
        setEditingKey(null);
      }
      setQueueError(null);
      setFallbackNotice(null);
      setActionError(null);

      const json = await apiFetchJson<any>('/api/ai/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kegiatanId, grafikKey }),
        fallbackError: 'Gagal memasukkan slide ke antrean AI. Silakan coba lagi.',
      });
      if (!json.success) {
        setActionError(json.error || 'Gagal memasukkan slide ke antrean AI. Silakan coba lagi.');
        return;
      }

      if (Array.isArray(json.activeJobs)) {
        setActiveJobs(json.activeJobs);
      }

      if ((json.queuedCount ?? 0) > 0 || (json.processingCount ?? 0) > 0) {
        if (!workerRunningRef.current) {
          scheduleNextWorkerTick(0);
        }
      }
    } catch (err) {
      console.error(err);
      setActionError(
        formatClientErrorMessage(err, 'Gagal memasukkan slide ke antrean AI. Silakan coba lagi.')
      );
    }
  };

  const handleCancelQueue = async () => {
    try {
      setCancellingQueue(true);
      setActionError(null);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const json = await apiFetchJson<any>(
        `/api/ai/queue?kegiatanId=${encodeURIComponent(kegiatanId)}`,
        {
          method: 'DELETE',
          fallbackError: 'Gagal membatalkan antrean AI. Coba muat ulang halaman.',
        }
      );
      if (json.success && Array.isArray(json.activeJobs)) {
        setActiveJobs(json.activeJobs);
      }
    } catch (err) {
      console.error(err);
      setActionError(
        formatClientErrorMessage(err, 'Gagal membatalkan antrean AI. Coba muat ulang halaman.')
      );
    } finally {
      setCancellingQueue(false);
    }
  };

  const getSlideQueueInfo = (key: string) => {
    const idx = activeJobs.findIndex((j) => j.grafikKey === key);
    if (idx === -1) {
      return {
        isActive: false,
        isProcessing: false,
        isQueued: false,
        queuePos: 0,
        isRetrying: false,
        job: null as AiQueueJob | null,
      };
    }
    const job = activeJobs[idx];
    return {
      isActive: true,
      isProcessing: job.status === 'processing',
      isQueued: job.status === 'queued',
      queuePos: idx + 1,
      isRetrying: job.status === 'queued' && job.attempts > 0,
      job,
    };
  };

  const handleStartEdit = (key: string, item: any) => {
    setActionError(null);
    setEditingKey(key);
    setEditForm({
      poin1: item?.poin1 || '',
      poin2: item?.poin2 || '',
      poin3: item?.poin3 || '',
      poin4: item?.poin4 || '',
    });
  };

  const handleSaveEdit = async (key: string) => {
    try {
      setSavingKey(key);
      setActionError(null);
      const json = await apiFetchJson<any>('/api/ai/pembahasan', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kegiatanId,
          grafikKey: key,
          versiRekap: pembahasanMap[key]?.versiRekap,
          ...editForm,
        }),
        fallbackError: 'Gagal menyimpan perubahan pembahasan. Silakan coba lagi.',
      });
      if (json.success) {
        invalidateClientCache(pembahasanUrl);
        setPembahasanMap((prev) => ({
          ...prev,
          [key]: json.data,
        }));
        setEditingKey(null);
      } else {
        setActionError(json.error || 'Gagal menyimpan perubahan pembahasan. Silakan coba lagi.');
      }
    } catch (err) {
      console.error(err);
      setActionError(
        formatClientErrorMessage(err, 'Gagal menyimpan perubahan pembahasan. Silakan coba lagi.')
      );
    } finally {
      setSavingKey(null);
    }
  };

  const perluTinjau = Object.values(pembahasanMap).filter(item => item?.perluTinjau);
  const handlePrint = () => {
    if (perluTinjau.length || editingKey) {
      setActionError('Tinjau dan simpan pembahasan sebelum mencetak slide.');
      return;
    }
    window.print();
  };

  const handleExportCSV = () => {
    if (!data?.rekap) return;
    const rekap = data.rekap;
    const kategori = ['76-100', '51-75', '26-50', '1-25', '0'];

    let csvContent =
      'Slide,Judul Slide,Instrumen / Kategori,' +
      kategori.map((k) => `Rentang ${k}`).join(',') +
      ',Total (peserta valid)\n';

    Object.keys(rekap).forEach((k) => {
      const g = rekap[k];
      const reversedA = [...g.dataA].reverse();
      const reversedB = [...g.dataB].reverse();
      csvContent += `"${g.slide}","${g.judul}","${g.labelB}",` + reversedB.join(',') + `,${g.totalB}\n`;
      csvContent += `"${g.slide}","${g.judul}","${g.labelA}",` + reversedA.join(',') + `,${g.totalA}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Rekap_Slide_Ekspose_Resmi_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportPptx = async () => {
    if (editingKey !== null) {
      setActionError('Simpan atau batalkan perubahan pembahasan sebelum mengunduh file PowerPoint (PPTX).');
      return;
    }
    if (isBrowserOffline()) {
      setActionError(CLIENT_NETWORK_ERROR_MESSAGE);
      return;
    }
    setActionError(null);
    setDownloadingPptx(true);
    try {
      const res = await fetch(
        `/api/ekspose/pptx?kegiatanId=${encodeURIComponent(kegiatanId)}`,
        { cache: 'no-store' }
      );
      if (!res.ok) {
        const parsed = await parseApiErrorFromResponse(
          res,
          'Gagal membuat file PowerPoint (PPTX). Silakan coba lagi.'
        );
        setActionError(parsed.message);
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = /filename="([^"]+)"/i.exec(disposition);
      const safeTitle = String(data?.kegiatan?.nama || 'Ekspose_Evaluasi')
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      const filename =
        match?.[1] || `${safeTitle}_${new Date().toISOString().slice(0, 10)}.pptx`;

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      setActionError(
        formatClientErrorMessage(
          err,
          'Gagal mengunduh file PowerPoint (PPTX). Silakan coba lagi.'
        )
      );
    } finally {
      setDownloadingPptx(false);
    }
  };

  if (loading) {
    return <CardsGridSkeleton cards={4} />;
  }

  if (fetchError) {
    return (
      <div className="mx-auto max-w-6xl py-10">
        <StatusBanner
          tone="error"
          title="Gagal memuat slide ekspose"
          message={fetchError}
          onRetry={fetchData}
        />
      </div>
    );
  }

  const rekap = data?.rekap;
  const presentationCategories = [...EKSPOSE_CATEGORIES];

  const getPesertaForSlideBucket = (
    slideKey: EksposeGrafikKey,
    series: 'A' | 'B',
    rentangLabel: string
  ) => {
    const pesertaList: any[] = data?.peserta || [];
    const results: Array<{
      id: string;
      nama: string;
      subLabel: string;
      nilaiDisplay: string;
    }> = [];

    for (const p of pesertaList) {
      let bucket = 'KOSONG';
      let nilaiDisplay = '-';

      if (slideKey === 'grafik1') {
        const raw = series === 'A' ? p.w_menengah : p.w_panjang;
        bucket = tentukanRentang(raw);
        nilaiDisplay = typeof raw === 'number' ? raw.toFixed(0) : '-';
      } else if (slideKey === 'grafik2') {
        if (series === 'A') {
          bucket = tentukanRentangItemSurvei(p.s_panjang);
          nilaiDisplay =
            typeof p.s_panjang === 'number'
              ? `${p.s_panjang} (${(p.s_panjang * 25).toFixed(0)})`
              : '-';
        } else {
          bucket = tentukanRentang(p.w_panjang);
          nilaiDisplay = typeof p.w_panjang === 'number' ? p.w_panjang.toFixed(0) : '-';
        }
      } else if (slideKey === 'grafik3') {
        if (series === 'A') {
          bucket = tentukanRentangItemSurvei(p.s_tujuan);
          nilaiDisplay =
            typeof p.s_tujuan === 'number'
              ? `${p.s_tujuan} (${(p.s_tujuan * 25).toFixed(0)})`
              : '-';
        } else {
          bucket = tentukanRentang(p.w_tujuan);
          nilaiDisplay = typeof p.w_tujuan === 'number' ? p.w_tujuan.toFixed(0) : '-';
        }
      } else if (slideKey === 'grafik4') {
        if (series === 'A') {
          bucket = tentukanRentangItemSurvei(p.s_manfaat);
          nilaiDisplay =
            typeof p.s_manfaat === 'number'
              ? `${p.s_manfaat} (${(p.s_manfaat * 25).toFixed(0)})`
              : '-';
        } else {
          bucket = tentukanRentang(p.w_manfaat);
          nilaiDisplay = typeof p.w_manfaat === 'number' ? p.w_manfaat.toFixed(0) : '-';
        }
      } else {
        if (series === 'A') {
          bucket = p.rangeSurvei || tentukanRentang(p.L);
          nilaiDisplay = typeof p.L === 'number' ? p.L.toFixed(2) : '-';
        } else {
          bucket = p.rangeWawancara || tentukanRentang(p.M);
          nilaiDisplay = typeof p.M === 'number' ? p.M.toFixed(2) : '-';
        }
      }

      if (bucket === rentangLabel) {
        // Opsi 2A: jangan menampilkan NIP peserta pada area Slide Ekspose
        results.push({
          id: p.id,
          nama: p.nama,
          subLabel: p.timNama || p.instansi || 'Peserta evaluasi',
          nilaiDisplay,
        });
      }
    }
    return results;
  };

  const getHorizontalChartOptions = (
    slideKey: EksposeGrafikKey,
    maxVal: number,
    totalOrange: number,
    totalBlue: number,
    allowSlideClick = true
  ): any => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    return {
      indexAxis: 'y' as const,
      responsive: true,
      maintainAspectRatio: false,
      animation: prefersReduced || hoveredSlideCell ? { duration: 0 } : { duration: 380 },
      onHover: allowSlideClick
        ? (_event: any, elements: any[], chart: any) => {
            if (chart?.canvas) {
              chart.canvas.style.cursor = elements.length > 0 ? 'pointer' : 'default';
            }
            if (elements.length > 0) {
              const el = elements[0];
              const series: 'A' | 'B' = el.datasetIndex === 0 ? 'B' : 'A';
              setHoveredSlideCell((curr) =>
                curr?.slideKey === slideKey &&
                curr.categoryIdx === el.index &&
                curr.series === series
                  ? curr
                  : { slideKey, categoryIdx: el.index, series }
              );
            } else {
              setHoveredSlideCell((curr) => (curr?.slideKey === slideKey ? null : curr));
            }
          }
        : undefined,
      onClick: allowSlideClick
        ? (_event: any, elements: any[]) => {
            if (elements.length === 0) return;
            const el = elements[0];
            const series: 'A' | 'B' = el.datasetIndex === 0 ? 'B' : 'A';
            setSlideDrilldown((curr) =>
              curr?.slideKey === slideKey &&
              curr.series === series &&
              curr.categoryIdx === el.index
                ? null
                : { slideKey, series, categoryIdx: el.index }
            );
          }
        : undefined,
      layout: {
        padding: {
          right: 36,
          top: 8,
          bottom: 8,
        },
      },
      plugins: {
        legend: {
          position: 'bottom' as const,
          align: 'center' as const,
          labels: {
            font: { size: 12, weight: 'bold' },
            boxWidth: 15,
            boxHeight: 15,
            padding: 18,
            color: '#334155',
          },
        },
        tooltip: {
          callbacks: {
            label: (ctx: any) => {
              const count = Number(ctx.parsed?.x ?? 0);
              const denom = ctx.datasetIndex === 0 ? totalOrange : totalBlue;
              const pct = denom > 0 ? ((count / denom) * 100).toFixed(1) : '0.0';
              return `${ctx.dataset.label}: ${count} peserta (${pct}%)`;
            },
            afterLabel: (ctx: any) => {
              const otherDataset = ctx.chart?.data?.datasets?.[ctx.datasetIndex === 0 ? 1 : 0];
              if (!otherDataset) return '';
              const currentVal = Number(ctx.parsed?.x ?? 0);
              const otherVal = Number(otherDataset.data?.[ctx.dataIndex] ?? 0);
              const diff = currentVal - otherVal;
              const diffStr = diff > 0 ? `+${diff}` : String(diff);
              return allowSlideClick
                ? `Selisih vs ${otherDataset.label}: ${diffStr} peserta · Klik untuk daftar`
                : `Selisih vs ${otherDataset.label}: ${diffStr} peserta`;
            },
          },
        },
      },
      scales: {
        x: {
          display: false,
          beginAtZero: true,
          max: Math.max(maxVal + 3, 22),
        },
        y: {
          grid: { display: false },
          border: { display: true, color: '#94a3b8', width: 1.5 },
          ticks: {
            font: { weight: 'bold', size: 13 },
            color: '#1e293b',
            padding: 8,
          },
        },
      },
    };
  };

  const slideList = EKSPOSE_GRAFIK_SLIDES.map((meta) => ({
    ...meta,
    g: rekap?.[meta.key],
  }));

  const totalPeserta = data?.ringkasan?.totalPeserta ?? 0;

  const kesimpulanItem = pembahasanMap['kesimpulan'] || {
    poin1: '',
    poin2: '',
    poin3: '',
    poin4: '',
  };

  const {
    pembahasanList: kesimpulanPembahasanList,
    rekomendasiList,
  } = extractKesimpulanContent(kesimpulanItem);

  const kesimpulanQueue = getSlideQueueInfo('kesimpulan');
  const isKesimpulanLoading = kesimpulanQueue.isActive;
  const activeProcessingJob = activeJobs.find((j) => j.status === 'processing');
  const queuedCount = activeJobs.filter((j) => j.status === 'queued').length;
  const currentStatusJob = activeProcessingJob || activeJobs[0];
  const isAllQueued = activeJobs.length >= 6;
  const progressPct = Math.max(
    10,
    Math.round(((6 - Math.min(6, activeJobs.length)) / 6) * 100)
  );

  const kegiatanNama = data?.kegiatan?.nama || 'Evaluasi Pasca Pelatihan';
  const selisihImportCount = Number(data?.ringkasan?.selisihImportCount || 0);
  const aiReadiness: AiDataReadiness | null = data?.aiReadiness ?? null;
  const isAiBlocked = aiReadiness?.status === 'blocked';

  const incompleteList: IncompletePesertaItem[] = Array.isArray(data?.ringkasan?.daftarBelumLengkap)
    ? data.ringkasan.daftarBelumLengkap
    : Array.isArray(data?.ringkasan?.daftarKosong)
      ? data.ringkasan.daftarKosong.map((p: any) => ({
          id: String(p.id || p.nama),
          nama: String(p.nama || 'Peserta'),
          instansi: p.instansi ?? null,
          timNama: p.timNama ?? null,
          wawancaraKosong: true,
          keteranganKosong: 'Nilai wawancara kosong',
        }))
      : [];
  const hasIncompletePeserta = incompleteList.length > 0;
  const validSurveiCount = Number(
    data?.ringkasan?.totalValidSurvei ?? aiReadiness?.validSurvei ?? 0
  );
  const validWawancaraCount = Number(
    data?.ringkasan?.totalValidWawancara ?? aiReadiness?.validWawancara ?? 0
  );

  const requestRegenerateAll = () => {
    if (isAiBlocked) return;
    if (hasIncompletePeserta) {
      setPendingFinalAction({ kind: 'ai_all' });
      return;
    }
    setConfirmRegenerateAllOpen(true);
  };

  const requestRegenerate = (key: string) => {
    if (isAiBlocked) return;
    if (hasIncompletePeserta) {
      setPendingFinalAction({
        kind: 'ai_slide',
        slideKey: key,
        slideLabel: SLIDE_QUEUE_LABELS[key] || key,
      });
      return;
    }
    void handleRegenerate(key);
  };

  const requestExportCSV = () => {
    if (!data?.rekap) return;
    if (hasIncompletePeserta) {
      setPendingFinalAction({ kind: 'csv' });
      return;
    }
    handleExportCSV();
  };

  const requestPrint = () => {
    if (hasIncompletePeserta) {
      setPendingFinalAction({ kind: 'pdf' });
      return;
    }
    handlePrint();
  };

  const handleDownloadPdfEkspose = async () => {
    if (isBrowserOffline()) {
      setActionError(CLIENT_NETWORK_ERROR_MESSAGE);
      return;
    }
    try {
      setDownloadingPdfEkspose(true);
      setActionError(null);
      const res = await fetch(
        `/api/ekspose/pdf?kegiatanId=${encodeURIComponent(kegiatanId)}`,
        { cache: 'no-store' }
      );
      if (!res.ok) {
        throw await parseApiErrorFromResponse(res);
      }
      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = /filename="([^"]+)"/i.exec(disposition);
      const filename = match?.[1] || `Ekspose-Kegiatan-${kegiatanId}.pdf`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err: unknown) {
      setActionError(
        formatClientErrorMessage(
          err,
          'Gagal mengunduh laporan PDF Ekspose. Silakan coba lagi.'
        )
      );
    } finally {
      setDownloadingPdfEkspose(false);
    }
  };

  const requestPrintFromDataTab = () => {
    setActiveMode('slide');
    if (hasIncompletePeserta) {
      setPendingFinalAction({ kind: 'pdf' });
      return;
    }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        handlePrint();
      });
    });
  };

  const requestExportPptx = () => {
    if (editingKey !== null) {
      setActionError(
        'Simpan atau batalkan perubahan pembahasan sebelum mengunduh file PowerPoint (PPTX).'
      );
      return;
    }
    if (isBrowserOffline()) {
      setActionError(CLIENT_NETWORK_ERROR_MESSAGE);
      return;
    }
    if (hasIncompletePeserta) {
      if (presentationSlideIdx !== null) {
        void closeFullScreenPreview();
      }
      setPendingFinalAction({ kind: 'pptx' });
      return;
    }
    void handleExportPptx();
  };

  const handleConfirmFinalAction = (confirmed: PendingFinalAction) => {
    setPendingFinalAction(null);
    switch (confirmed.kind) {
      case 'pptx':
        void handleExportPptx();
        break;
      case 'pdf':
        requestAnimationFrame(() => {
          handlePrint();
        });
        break;
      case 'csv':
        handleExportCSV();
        break;
      case 'ai_all':
        void handleRegenerate('all');
        break;
      case 'ai_slide':
        void handleRegenerate(confirmed.slideKey);
        break;
    }
  };

  if (isEvaluator) {
    return (
      <div className="mx-auto max-w-7xl pb-16">
        <EksposeDataTable
          kegiatanId={kegiatanId}
          kegiatanNama={kegiatanNama}
          peserta={Array.isArray(data?.peserta) ? data.peserta : []}
          isEvaluatorMode
        />
      </div>
    );
  }

  const renderGrafikSlideCard = (
    slide: (typeof slideList)[number],
    isPresentation = false
  ) => {
    const g = slide.g;
    if (!g) return null;

    const pItem = pembahasanMap[slide.key];
    const isEditing = !isPresentation && editingKey === slide.key;
    const slideQueue = getSlideQueueInfo(slide.key);
    const isItemLoading = slideQueue.isActive;
    const isItemSaving = savingKey === slide.key;

    const maxVal = Math.max(...(g.dataA || []), ...(g.dataB || []), 10);
    const reversedA = [...g.dataA].reverse();
    const reversedB = [...g.dataB].reverse();

    const activeSlideHover =
      !isPresentation && hoveredSlideCell?.slideKey === slide.key ? hoveredSlideCell : null;
    const activeSlideDrill =
      !isPresentation && slideDrilldown?.slideKey === slide.key ? slideDrilldown : null;

    const orangeBorders = presentationCategories.map((_, cIdx) => {
      const isTarget =
        (activeSlideHover?.categoryIdx === cIdx && activeSlideHover.series === 'B') ||
        (activeSlideDrill?.categoryIdx === cIdx && activeSlideDrill.series === 'B');
      return isTarget ? 2 : 0;
    });
    const blueBorders = presentationCategories.map((_, cIdx) => {
      const isTarget =
        (activeSlideHover?.categoryIdx === cIdx && activeSlideHover.series === 'A') ||
        (activeSlideDrill?.categoryIdx === cIdx && activeSlideDrill.series === 'A');
      return isTarget ? 2 : 0;
    });

    const chartData = {
      labels: presentationCategories,
      datasets: [
        {
          label: slide.labelOrange,
          data: reversedB,
          backgroundColor: '#ED7D31',
          borderColor: '#0F172A',
          borderWidth: orangeBorders,
          barPercentage: 0.75,
          categoryPercentage: 0.8,
          borderRadius: 0,
        },
        {
          label: slide.labelBlue,
          data: reversedA,
          backgroundColor: '#4472C4',
          borderColor: '#0F172A',
          borderWidth: blueBorders,
          barPercentage: 0.75,
          categoryPercentage: 0.8,
          borderRadius: 0,
        },
      ],
    };

    const drilldownList = activeSlideDrill
      ? getPesertaForSlideBucket(
          slide.key,
          activeSlideDrill.series,
          presentationCategories[activeSlideDrill.categoryIdx]
        )
      : [];

    return (
      <section
        key={isPresentation ? `preview-${slide.key}` : slide.key}
        id={isPresentation ? undefined : slide.key}
        className={
          isPresentation
            ? 'slide-card presentation-slide-enter relative flex w-full max-w-[1160px] flex-col justify-between gap-4 overflow-hidden rounded-lg border border-slate-300 bg-white p-5 text-zinc-950 shadow-2xl sm:p-7 lg:aspect-[16/9] lg:max-w-[min(1160px,calc((100dvh-136px)*1.7778))] lg:p-9'
            : 'slide-card relative space-y-6 overflow-hidden rounded-xl border border-slate-300 bg-white p-6 shadow-sm sm:p-8 md:p-10'
        }
        style={isPresentation ? undefined : { minHeight: '520px' }}
      >
        {/* Header Slide Resmi */}
        <div
          className={`relative flex flex-col gap-3 border-b border-slate-200 sm:flex-row sm:items-center sm:justify-between ${
            isPresentation ? 'pb-3' : 'pb-4'
          }`}
        >
          <div className="flex items-center justify-between sm:contents">
            {!isPresentation ? (
              <div className="sm:order-1 sm:w-20">
                <span className="no-print rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700">
                  {slide.slideNumber}
                </span>
              </div>
            ) : (
              <div aria-hidden="true" className="hidden sm:order-1 sm:block sm:w-24" />
            )}

            <div className="flex items-center justify-end sm:order-3 sm:w-24">
              <img
                src="/logo-jabar.png"
                alt="Logo Pemerintah Provinsi Jawa Barat"
                width={160}
                height={40}
                className="h-9 w-auto object-contain sm:h-10"
              />
            </div>
          </div>

          <div className="flex-1 text-left sm:order-2 sm:px-4 sm:text-center">
            <h2
              className={`font-semibold leading-snug tracking-tight text-slate-900 ${
                isPresentation ? 'text-base sm:text-xl lg:text-[22px]' : 'text-lg sm:text-2xl'
              }`}
            >
              {slide.slideTitle}
            </h2>
          </div>
        </div>

        {/* Isi Slide: 2 Kolom */}
        <div
          className={`grid grid-cols-1 items-stretch lg:grid-cols-12 ${
            isPresentation ? 'min-h-0 flex-1 gap-6' : 'gap-8 pt-2'
          }`}
        >
          <div className="flex min-h-0 flex-col justify-between lg:col-span-7">
            <div className="mb-2">
              <p className="text-sm font-medium text-slate-700">{slide.subtitle}</p>
            </div>

            <div
              onMouseLeave={
                isPresentation
                  ? undefined
                  : () =>
                      setHoveredSlideCell((curr) =>
                        curr?.slideKey === slide.key ? null : curr
                      )
              }
              className={
                isPresentation
                  ? 'relative min-h-[260px] w-full flex-1 sm:min-h-[320px] lg:min-h-0'
                  : 'relative h-[290px] w-full sm:h-[310px]'
              }
            >
              <Bar
                key={isPresentation ? `bar-preview-${slide.key}` : `bar-${slide.key}`}
                data={chartData}
                options={getHorizontalChartOptions(
                  slide.key,
                  maxVal,
                  g.totalB ?? 0,
                  g.totalA ?? 0,
                  !isPresentation
                )}
                plugins={[horizontalBarLabelPlugin]}
              />
            </div>

            {/* Tabel Rekapitulasi Angka Per Rentang (Khusus tampilan web admin) */}
            {!isPresentation && (
              <>
                <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50/50">
                  <table className="w-full border-collapse text-[11px]">
                    <caption className="sr-only">
                      Rekapitulasi jumlah peserta per rentang nilai untuk {slide.slideTitle}
                    </caption>
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-100 font-medium text-slate-800">
                        <th scope="col" className="px-2.5 py-1.5 text-left">Sumber (Nilai 0–100)</th>
                        {presentationCategories.map((kat, cIdx) => {
                          const isColHovered = activeSlideHover?.categoryIdx === cIdx;
                          const isColDrilled = activeSlideDrill?.categoryIdx === cIdx;
                          return (
                            <th
                              key={kat}
                              scope="col"
                              className={`px-2 py-1.5 text-center font-mono transition-colors ${
                                isColDrilled
                                  ? 'bg-emerald-100 font-bold text-[#0E5A43]'
                                  : isColHovered
                                    ? 'bg-sky-100 text-slate-950'
                                    : ''
                              }`}
                            >
                              {kat}
                            </th>
                          );
                        })}
                        <th scope="col" className="bg-slate-200/70 px-2.5 py-1.5 text-center font-mono text-slate-900">
                          Total (peserta)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      <tr>
                        <td className="px-2.5 py-1.5 font-medium text-slate-800">
                          <div className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 shrink-0 bg-[#ED7D31]" />
                            <span>{g.labelB}</span>
                          </div>
                        </td>
                        {reversedB.map((val, cIdx) => {
                          const kat = presentationCategories[cIdx];
                          const isHovered =
                            activeSlideHover?.categoryIdx === cIdx &&
                            activeSlideHover.series === 'B';
                          const isDrilled =
                            activeSlideDrill?.categoryIdx === cIdx &&
                            activeSlideDrill.series === 'B';
                          return (
                            <td
                              key={cIdx}
                              className={`p-0 text-center font-mono tabular-nums transition-colors ${
                                isDrilled
                                  ? 'bg-orange-100 font-bold text-slate-950'
                                  : isHovered
                                    ? 'bg-orange-50 font-semibold text-slate-950'
                                    : 'text-slate-800'
                              }`}
                            >
                              <button
                                type="button"
                                aria-pressed={isDrilled}
                                aria-label={`${g.labelB} rentang ${kat}: ${val} peserta. Klik untuk melihat peserta.`}
                                onMouseEnter={() =>
                                  setHoveredSlideCell({
                                    slideKey: slide.key,
                                    categoryIdx: cIdx,
                                    series: 'B',
                                  })
                                }
                                onMouseLeave={() =>
                                  setHoveredSlideCell((curr) =>
                                    curr?.slideKey === slide.key ? null : curr
                                  )
                                }
                                onFocus={() =>
                                  setHoveredSlideCell({
                                    slideKey: slide.key,
                                    categoryIdx: cIdx,
                                    series: 'B',
                                  })
                                }
                                onBlur={() =>
                                  setHoveredSlideCell((curr) =>
                                    curr?.slideKey === slide.key ? null : curr
                                  )
                                }
                                onClick={() =>
                                  setSlideDrilldown((curr) =>
                                    curr?.slideKey === slide.key &&
                                    curr.series === 'B' &&
                                    curr.categoryIdx === cIdx
                                      ? null
                                      : { slideKey: slide.key, series: 'B', categoryIdx: cIdx }
                                  )
                                }
                                className="h-full w-full px-2 py-1.5 text-center transition hover:bg-orange-100/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#087443]"
                              >
                                {val}
                              </button>
                            </td>
                          );
                        })}
                        <td className="bg-slate-50 px-2.5 py-1.5 text-center font-mono font-semibold text-slate-900 tabular-nums">
                          {g.totalB}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-2.5 py-1.5 font-medium text-slate-800">
                          <div className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 shrink-0 bg-[#4472C4]" />
                            <span>{g.labelA}</span>
                          </div>
                        </td>
                        {reversedA.map((val, cIdx) => {
                          const kat = presentationCategories[cIdx];
                          const isHovered =
                            activeSlideHover?.categoryIdx === cIdx &&
                            activeSlideHover.series === 'A';
                          const isDrilled =
                            activeSlideDrill?.categoryIdx === cIdx &&
                            activeSlideDrill.series === 'A';
                          return (
                            <td
                              key={cIdx}
                              className={`p-0 text-center font-mono tabular-nums transition-colors ${
                                isDrilled
                                  ? 'bg-sky-100 font-bold text-slate-950'
                                  : isHovered
                                    ? 'bg-sky-50 font-semibold text-slate-950'
                                    : 'text-slate-800'
                              }`}
                            >
                              <button
                                type="button"
                                aria-pressed={isDrilled}
                                aria-label={`${g.labelA} rentang ${kat}: ${val} peserta. Klik untuk melihat peserta.`}
                                onMouseEnter={() =>
                                  setHoveredSlideCell({
                                    slideKey: slide.key,
                                    categoryIdx: cIdx,
                                    series: 'A',
                                  })
                                }
                                onMouseLeave={() =>
                                  setHoveredSlideCell((curr) =>
                                    curr?.slideKey === slide.key ? null : curr
                                  )
                                }
                                onFocus={() =>
                                  setHoveredSlideCell({
                                    slideKey: slide.key,
                                    categoryIdx: cIdx,
                                    series: 'A',
                                  })
                                }
                                onBlur={() =>
                                  setHoveredSlideCell((curr) =>
                                    curr?.slideKey === slide.key ? null : curr
                                  )
                                }
                                onClick={() =>
                                  setSlideDrilldown((curr) =>
                                    curr?.slideKey === slide.key &&
                                    curr.series === 'A' &&
                                    curr.categoryIdx === cIdx
                                      ? null
                                      : { slideKey: slide.key, series: 'A', categoryIdx: cIdx }
                                  )
                                }
                                className="h-full w-full px-2 py-1.5 text-center transition hover:bg-sky-100/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#087443]"
                              >
                                {val}
                              </button>
                            </td>
                          );
                        })}
                        <td className="bg-slate-50 px-2.5 py-1.5 text-center font-mono font-semibold text-slate-900 tabular-nums">
                          {g.totalA}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Panel Ringkas Drilldown Peserta per Rentang (Opsi 2A & no-print) */}
                {activeSlideDrill && (
                  <div
                    role="region"
                    aria-label={`Daftar peserta rentang ${presentationCategories[activeSlideDrill.categoryIdx]}`}
                    className="no-print panel-reveal mt-3 rounded-lg border border-slate-300 bg-white p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 shrink-0 ${
                            activeSlideDrill.series === 'B' ? 'bg-[#ED7D31]' : 'bg-[#4472C4]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-slate-900">
                          {activeSlideDrill.series === 'B' ? g.labelB : g.labelA} · Rentang{' '}
                          <span className="font-mono">
                            {presentationCategories[activeSlideDrill.categoryIdx]}
                          </span>
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-slate-700">
                          {drilldownList.length} peserta
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSlideDrilldown(null)}
                        aria-label="Tutup daftar peserta rentang"
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      >
                        <Cross2Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {drilldownList.length === 0 ? (
                      <p className="py-2 text-[11px] text-slate-600">
                        Tidak ada peserta pada rentang nilai ini.
                      </p>
                    ) : (
                      <ul className="mt-2 grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                        {drilldownList.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-2 rounded border border-slate-200 bg-slate-50/70 px-2.5 py-1.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">
                                {item.nama}
                              </p>
                              <p className="truncate text-[10.5px] text-slate-600">
                                {item.subLabel}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="font-mono text-[11px] font-bold text-[#087443] tabular-nums">
                                {item.nilaiDisplay}
                              </span>
                              <Link
                                href={`/kegiatan/${kegiatanId}/wawancara/${item.id}`}
                                prefetch={false}
                                aria-label={`Buka wawancara ${item.nama}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-300 bg-white text-slate-700 hover:border-[#087443] hover:text-[#087443]"
                              >
                                <ArrowRightIcon className="h-3 w-3" aria-hidden="true" />
                              </Link>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Kotak Pembahasan Biru Muda Resmi (#D9E1F2) */}
          <div className="flex min-h-0 flex-col lg:col-span-5">
            <div className="flex min-h-0 flex-1 flex-col justify-between rounded-lg border border-[#C5D1E8] bg-[#D9E1F2] p-5 sm:p-6">
              <div className={isPresentation ? 'min-h-0 overflow-y-auto pr-1' : undefined}>
                <div className="relative mb-3 flex items-center justify-between border-b border-slate-500/30 pb-2">
                  <div className="w-full text-center">
                    <h3 className="text-sm font-semibold tracking-wide text-slate-900 underline decoration-1 underline-offset-4 sm:text-base">
                      Pembahasan
                    </h3>
                  </div>

                  {!isPresentation && (
                    <div className="no-print absolute right-0 top-0 flex items-center gap-1.5">
                      {!isEditing ? (
                        <>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                onClick={() => requestRegenerate(slide.key)}
                                disabled={isAiBlocked || isItemLoading || isItemSaving}
                                aria-label={`Buat ulang pembahasan ${slide.slideNumber} dengan AI`}
                                className="inline-flex h-[44px] w-[44px] items-center justify-center rounded border border-zinc-500 bg-white/95 text-zinc-900 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 sm:h-7 sm:w-7"
                              >
                                {slideQueue.isProcessing ? (
                                  <ReloadIcon
                                    className="h-3.5 w-3.5 animate-spin text-zinc-950"
                                    aria-hidden="true"
                                  />
                                ) : slideQueue.isQueued ? (
                                  <ClockIcon
                                    className="h-3.5 w-3.5 text-zinc-800"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <ReloadIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>
                              {slideQueue.isProcessing
                                ? 'AI sedang membuat pembahasan'
                                : slideQueue.isQueued
                                ? `Menunggu antrean (urutan ke-${slideQueue.queuePos})`
                                : 'Buat ulang pembahasan dengan AI'}
                            </TooltipContent>
                          </Tooltip>

                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                onClick={() => handleStartEdit(slide.key, pItem)}
                                disabled={isItemLoading || isItemSaving}
                                aria-label={`Sunting teks pembahasan ${slide.slideNumber}`}
                                className="inline-flex h-[44px] w-[44px] items-center justify-center rounded border border-zinc-500 bg-white/95 text-zinc-900 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 sm:h-7 sm:w-7"
                              >
                                <Pencil1Icon className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent>Ubah teks pembahasan secara manual</TooltipContent>
                          </Tooltip>
                        </>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingKey(null)}
                            disabled={isItemSaving}
                            className="rounded border border-zinc-500 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-900 disabled:opacity-50"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(slide.key)}
                            disabled={isItemSaving}
                            className="inline-flex items-center gap-1 rounded bg-[#087443] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#065E36] disabled:opacity-60"
                          >
                            {isItemSaving ? (
                              <ReloadIcon className="h-3 w-3 animate-spin" aria-hidden="true" />
                            ) : (
                              <CheckIcon className="h-3 w-3" aria-hidden="true" />
                            )}
                            {isItemSaving ? 'Menyimpan...' : 'Simpan'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {!isEditing ? (
                  isItemLoading ? (
                    <div className="space-y-3 py-2" aria-busy="true">
                      <div className="flex items-center gap-2 text-xs font-medium text-zinc-900">
                        {slideQueue.isProcessing ? (
                          <ReloadIcon
                            className="h-3.5 w-3.5 shrink-0 animate-spin text-[#087443]"
                            aria-hidden="true"
                          />
                        ) : (
                          <ClockIcon
                            className="h-3.5 w-3.5 shrink-0 text-amber-700"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {slideQueue.isProcessing
                            ? 'AI sedang membaca data slide ini...'
                            : slideQueue.isRetrying
                            ? `AI sedang sibuk, mencoba lagi (${slideQueue.job?.attempts}/${slideQueue.job?.maxAttempts})...`
                            : `Menunggu giliran (ke-${slideQueue.queuePos})...`}
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        <div className="h-3 w-11/12 rounded bg-zinc-900/15" />
                        <div className="h-3 w-full rounded bg-zinc-900/15" />
                        <div className="h-3 w-5/6 rounded bg-zinc-900/15" />
                        <div className="mt-3 h-3 w-10/12 rounded bg-zinc-900/15" />
                        <div className="h-3 w-3/4 rounded bg-zinc-900/15" />
                      </div>
                    </div>
                  ) : pItem?.poin1 || pItem?.poin2 || pItem?.poin3 || pItem?.poin4 ? (
                    <div className="space-y-3 text-xs leading-relaxed text-slate-900 sm:text-[13px]">
                      <ul className="list-disc space-y-2.5 pl-4">
                        {pItem?.poin1 && <li>{renderFormattedText(pItem.poin1)}</li>}
                        {pItem?.poin2 && <li>{renderFormattedText(pItem.poin2)}</li>}
                        {pItem?.poin3 && <li>{renderFormattedText(pItem.poin3)}</li>}
                        {pItem?.poin4 && <li>{renderFormattedText(pItem.poin4)}</li>}
                      </ul>
                    </div>
                  ) : isPresentation ? (
                    <p className="py-6 text-center text-xs font-normal italic text-slate-700">
                      Pembahasan untuk slide ini belum tersedia.
                    </p>
                  ) : (
                    <div className="no-print space-y-2.5 py-6 text-center">
                      <p className="text-xs font-normal text-slate-800">
                        Pembahasan untuk slide ini belum dibuat.
                      </p>
                      <button
                        type="button"
                        onClick={() => requestRegenerate(slide.key)}
                        disabled={isAiBlocked || isItemLoading}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#087443] bg-[#087443] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#065E36] disabled:opacity-50"
                      >
                        <ReaderIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        Buat Pembahasan dengan AI
                      </button>
                    </div>
                  )
                ) : (
                  <div className="space-y-2.5 text-xs">
                    {(['poin1', 'poin2', 'poin3', 'poin4'] as const).map((fieldKey, fIdx) => {
                      const fieldId = `${slide.key}-${fieldKey}`;
                      return (
                        <div key={fieldKey}>
                          <label
                            htmlFor={fieldId}
                            className="mb-0.5 block text-[11px] font-medium text-slate-800"
                          >
                            Poin {fIdx + 1}:
                          </label>
                          <textarea
                            id={fieldId}
                            rows={2}
                            value={editForm[fieldKey]}
                            onChange={(e) =>
                              setEditForm({ ...editForm, [fieldKey]: e.target.value })
                            }
                            className="w-full rounded border border-zinc-300 bg-white p-2 text-xs text-zinc-950 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                <KonfirmasiWawancaraNotes
                  slideKey={slide.key}
                  konfirmasiMap={data?.konfirmasiWawancara}
                  variant="blue"
                />
              </div>

              {!isPresentation && (
                <div className="mt-4 flex items-center justify-between border-t border-slate-500/25 pt-2 text-[10px] font-normal text-slate-700">
                  <span>
                    Sumber:{' '}
                    {pItem?.sumber === 'ai'
                      ? 'AI (Gemini)'
                      : pItem?.sumber === 'manual'
                      ? 'Diubah manual'
                      : 'Templat bawaan slide'}
                  </span>
                  <span className="font-medium text-zinc-900">BPSDM Jabar</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  };

  const renderKesimpulanSlideCard = (isPresentation = false) => {
    const isEditingKesimpulan = !isPresentation && editingKey === 'kesimpulan';

    return (
      <section
        id={isPresentation ? undefined : 'kesimpulan'}
        className={
          isPresentation
            ? 'slide-card presentation-slide-enter relative flex w-full max-w-[1160px] flex-col justify-between gap-4 overflow-hidden rounded-lg border border-slate-300 bg-white p-5 text-zinc-950 shadow-2xl sm:p-7 lg:aspect-[16/9] lg:max-w-[min(1160px,calc((100dvh-136px)*1.7778))] lg:p-9'
            : 'slide-card relative space-y-6 overflow-hidden rounded-xl border border-slate-300 bg-white p-6 shadow-sm sm:p-8 md:p-10'
        }
        style={isPresentation ? undefined : { minHeight: '520px' }}
      >
        <div
          className={`relative flex flex-col gap-3 border-b border-slate-200 sm:flex-row sm:items-center sm:justify-between ${
            isPresentation ? 'pb-3' : 'pb-4'
          }`}
        >
          <div className="flex items-center justify-between sm:contents">
            {!isPresentation ? (
              <div className="sm:order-1 sm:w-20">
                <span className="no-print rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700">
                  Slide 6
                </span>
              </div>
            ) : (
              <div aria-hidden="true" className="hidden sm:order-1 sm:block sm:w-24" />
            )}

            <div className="flex items-center justify-end sm:order-3 sm:w-24">
              <img
                src="/logo-jabar.png"
                alt="Logo Pemerintah Provinsi Jawa Barat"
                width={160}
                height={40}
                className="h-9 w-auto object-contain sm:h-10"
              />
            </div>
          </div>

          <div className="flex-1 text-left sm:order-2 sm:px-4 sm:text-center">
            <h2
              className={`font-semibold leading-snug tracking-tight text-slate-900 ${
                isPresentation ? 'text-base sm:text-xl lg:text-[22px]' : 'text-lg sm:text-2xl'
              }`}
            >
              Kesimpulan dan Rekomendasi
            </h2>
          </div>
        </div>

        <div
          className={`grid grid-cols-1 items-stretch md:grid-cols-2 ${
            isPresentation ? 'min-h-0 flex-1 gap-5' : 'gap-6 pt-2'
          }`}
        >
          {/* Kotak Peach (#FCE4D6) - Pembahasan */}
          <div className="flex min-h-0 flex-col justify-between rounded-lg border border-[#F4CCA4] bg-[#FCE4D6] p-6">
            <div className={isPresentation ? 'min-h-0 overflow-y-auto pr-1' : undefined}>
              <div className="mb-4 text-center">
                <h3 className="text-base font-semibold tracking-wide text-slate-900 underline decoration-1 underline-offset-4">
                  Pembahasan
                </h3>
              </div>

              {!isEditingKesimpulan ? (
                isKesimpulanLoading ? (
                  <div className="space-y-3 py-2" aria-busy="true">
                    <div className="flex items-center gap-2 text-xs font-medium text-zinc-900">
                      {kesimpulanQueue.isProcessing ? (
                        <ReloadIcon
                          className="h-3.5 w-3.5 shrink-0 animate-spin text-zinc-950"
                          aria-hidden="true"
                        />
                      ) : (
                        <ClockIcon
                          className="h-3.5 w-3.5 shrink-0 text-zinc-800"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {kesimpulanQueue.isProcessing
                          ? 'AI sedang menyusun kesimpulan...'
                          : kesimpulanQueue.isRetrying
                          ? `AI sedang sibuk, mencoba lagi (${kesimpulanQueue.job?.attempts}/${kesimpulanQueue.job?.maxAttempts})...`
                          : `Menunggu giliran (ke-${kesimpulanQueue.queuePos}) untuk menyusun kesimpulan...`}
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      <div className="h-3 w-11/12 rounded bg-zinc-900/15" />
                      <div className="h-3 w-full rounded bg-zinc-900/15" />
                      <div className="h-3 w-4/5 rounded bg-zinc-900/15" />
                      <div className="mt-3 h-3 w-10/12 rounded bg-zinc-900/15" />
                      <div className="h-3 w-3/4 rounded bg-zinc-900/15" />
                    </div>
                  </div>
                ) : kesimpulanPembahasanList.length > 0 ? (
                  <ul className="list-disc space-y-4 pl-5 text-xs leading-relaxed text-slate-900 sm:text-[13px]">
                    {kesimpulanPembahasanList.map((poin, idx) => (
                      <li key={idx}>{renderFormattedText(poin)}</li>
                    ))}
                  </ul>
                ) : (
                  <div
                    className={`${isPresentation ? '' : 'no-print '}py-6 text-center text-xs font-normal text-slate-800`}
                  >
                    Pembahasan kesimpulan belum dibuat.
                    {!isPresentation && (
                      <>
                        {' '}
                        Pilih <span className="font-semibold">Buat dengan AI</span> untuk menyusunnya dari data.
                      </>
                    )}
                  </div>
                )
              ) : (
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="kesimpulan-poin1"
                      className="mb-1 block text-[11px] font-medium text-slate-800"
                    >
                      Paragraf 1 (Pembahasan Capaian):
                    </label>
                    <textarea
                      id="kesimpulan-poin1"
                      rows={6}
                      value={editForm.poin1}
                      onChange={(e) => setEditForm({ ...editForm, poin1: e.target.value })}
                      className="w-full rounded border border-zinc-300 bg-white p-2 text-xs text-zinc-950 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="kesimpulan-poin2"
                      className="mb-1 block text-[11px] font-medium text-slate-800"
                    >
                      Paragraf 2 (Dampak Mutasi/Perpindahan Jabatan):
                    </label>
                    <textarea
                      id="kesimpulan-poin2"
                      rows={3}
                      value={editForm.poin2}
                      onChange={(e) => setEditForm({ ...editForm, poin2: e.target.value })}
                      className="w-full rounded border border-zinc-300 bg-white p-2 text-xs text-zinc-950 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                    />
                  </div>
                </div>
              )}

              <KonfirmasiWawancaraNotes
                slideKey="kesimpulan"
                konfirmasiMap={data?.konfirmasiWawancara}
                variant="peach"
              />
            </div>

            {!isPresentation && (
              <div className="mt-4 border-t border-slate-500/25 pt-2 text-right text-[10px] font-normal text-slate-700">
                Evaluasi Pasca Pelatihan · {kegiatanNama}
              </div>
            )}
          </div>

          {/* Kotak Hijau Muda (#E2EFDA) - Rekomendasi */}
          <div className="flex min-h-0 flex-col justify-between rounded-lg border border-[#C5E0B4] bg-[#E2EFDA] p-6">
            <div className={isPresentation ? 'min-h-0 overflow-y-auto pr-1' : undefined}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="text-left sm:flex-1 sm:text-center">
                  <h3 className="text-base font-semibold tracking-wide text-slate-900 underline decoration-1 underline-offset-4">
                    Rekomendasi
                  </h3>
                </div>

                {!isPresentation && (
                  <div className="no-print shrink-0">
                    {!isEditingKesimpulan ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => requestRegenerate('kesimpulan')}
                          disabled={isAiBlocked || isKesimpulanLoading || savingKey === 'kesimpulan'}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded border border-zinc-500 bg-white/90 px-2.5 py-1.5 text-[11px] font-medium text-zinc-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[32px]"
                        >
                          {kesimpulanQueue.isProcessing ? (
                            <ReloadIcon
                              className="h-3 w-3 animate-spin text-zinc-950"
                              aria-hidden="true"
                            />
                          ) : kesimpulanQueue.isQueued ? (
                            <ClockIcon className="h-3 w-3 text-zinc-800" aria-hidden="true" />
                          ) : (
                            <ReaderIcon
                              className="h-3 w-3 text-zinc-950"
                              aria-hidden="true"
                            />
                          )}
                          <span>
                            {kesimpulanQueue.isProcessing
                              ? 'Membuat...'
                              : kesimpulanQueue.isQueued
                              ? `Antrean ke-${kesimpulanQueue.queuePos}`
                              : 'Buat dengan AI'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEdit('kesimpulan', kesimpulanItem)}
                          disabled={isKesimpulanLoading || savingKey === 'kesimpulan'}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded border border-zinc-500 bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-zinc-900 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[32px]"
                        >
                          <Pencil1Icon className="h-3 w-3" aria-hidden="true" />
                          Ubah
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingKey(null)}
                          disabled={savingKey === 'kesimpulan'}
                          className="rounded border border-zinc-500 bg-white px-2.5 py-1 text-xs font-medium text-zinc-900 disabled:opacity-50"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit('kesimpulan')}
                          disabled={savingKey === 'kesimpulan'}
                          className="inline-flex items-center gap-1 rounded bg-[#087443] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#065E36] disabled:opacity-60"
                        >
                          {savingKey === 'kesimpulan' ? (
                            <ReloadIcon className="h-3 w-3 animate-spin" aria-hidden="true" />
                          ) : (
                            <CheckIcon className="h-3 w-3" aria-hidden="true" />
                          )}
                          {savingKey === 'kesimpulan' ? 'Menyimpan...' : 'Simpan'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {!isEditingKesimpulan ? (
                isKesimpulanLoading ? (
                  <div className="space-y-3 py-2" aria-busy="true">
                    <div className="flex items-center gap-2 text-xs font-medium text-zinc-900">
                      {kesimpulanQueue.isProcessing ? (
                        <ReloadIcon
                          className="h-3.5 w-3.5 shrink-0 animate-spin text-[#087443]"
                          aria-hidden="true"
                        />
                      ) : (
                        <ClockIcon
                          className="h-3.5 w-3.5 shrink-0 text-amber-700"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {kesimpulanQueue.isProcessing
                          ? 'AI sedang menyusun rekomendasi...'
                          : kesimpulanQueue.isRetrying
                          ? `AI sedang sibuk, mencoba lagi (${kesimpulanQueue.job?.attempts}/${kesimpulanQueue.job?.maxAttempts})...`
                          : `Menunggu giliran (ke-${kesimpulanQueue.queuePos}) untuk menyusun rekomendasi...`}
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      <div className="h-3 w-11/12 rounded bg-zinc-900/15" />
                      <div className="h-3 w-full rounded bg-zinc-900/15" />
                      <div className="h-3 w-5/6 rounded bg-zinc-900/15" />
                      <div className="mt-3 h-3 w-10/12 rounded bg-zinc-900/15" />
                      <div className="h-3 w-4/5 rounded bg-zinc-900/15" />
                    </div>
                  </div>
                ) : rekomendasiList.length > 0 ? (
                  <ol className="list-decimal space-y-4 pl-5 text-xs leading-relaxed text-slate-900 sm:text-[13px]">
                    {rekomendasiList.map((rek, idx) => (
                      <li key={idx}>{renderFormattedText(rek)}</li>
                    ))}
                  </ol>
                ) : isPresentation ? (
                  <p className="py-6 text-center text-xs font-normal italic text-slate-700">
                    Rekomendasi belum dibuat.
                  </p>
                ) : (
                  <div className="no-print space-y-3 py-6 text-center">
                    <p className="text-xs font-normal leading-relaxed text-slate-800">
                      Rekomendasi belum dibuat. Buat dengan AI supaya disusun dari data peserta.
                    </p>
                    <button
                      type="button"
                      onClick={() => requestRegenerate('kesimpulan')}
                      disabled={isAiBlocked || isKesimpulanLoading}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#087443] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] disabled:opacity-50"
                    >
                      <ReaderIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      Buat Rekomendasi dengan AI
                    </button>
                  </div>
                )
              ) : (
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="kesimpulan-poin3"
                      className="mb-1 block text-[11px] font-medium text-slate-800"
                    >
                      Rekomendasi 1:
                    </label>
                    <textarea
                      id="kesimpulan-poin3"
                      rows={3}
                      value={editForm.poin3}
                      onChange={(e) => setEditForm({ ...editForm, poin3: e.target.value })}
                      className="w-full rounded border border-zinc-300 bg-white p-2 text-xs text-zinc-950 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                    />
                  </div>
                  {(() => {
                    const [rek2Value, rek3Value] = splitPoin4Lines(editForm.poin4);
                    return (
                      <>
                        <div>
                          <label
                            htmlFor="kesimpulan-rek2"
                            className="mb-1 block text-[11px] font-medium text-slate-800"
                          >
                            Rekomendasi 2:
                          </label>
                          <textarea
                            id="kesimpulan-rek2"
                            rows={2}
                            value={rek2Value}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                poin4: joinPoin4Lines(e.target.value, rek3Value),
                              })
                            }
                            placeholder="Tulis rekomendasi kedua..."
                            className="w-full rounded border border-zinc-300 bg-white p-2 text-xs text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="kesimpulan-rek3"
                            className="mb-1 block text-[11px] font-medium text-slate-800"
                          >
                            Rekomendasi 3:
                          </label>
                          <textarea
                            id="kesimpulan-rek3"
                            rows={2}
                            value={rek3Value}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                poin4: joinPoin4Lines(rek2Value, e.target.value),
                              })
                            }
                            placeholder="Tulis rekomendasi ketiga..."
                            className="w-full rounded border border-zinc-300 bg-white p-2 text-xs text-zinc-950 placeholder:text-zinc-500 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                          />
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* Ringkasan Dasar Rekomendasi (Khusus halaman admin) */}
            {!isPresentation &&
              data?.polaSelisih &&
              (() => {
                const aiKonteksText =
                  typeof kesimpulanItem?.ringkasanKonteks === 'string' &&
                  kesimpulanItem.ringkasanKonteks.trim().length > 0
                    ? kesimpulanItem.ringkasanKonteks.trim()
                    : null;
                const displayKonteks =
                  aiKonteksText ||
                  buildRingkasanKonteksFallback({
                    rataSurveiL: data.polaSelisih.rataSurveiPasangan ?? null,
                    rataWawancaraM: data.polaSelisih.rataWawancaraPasangan ?? null,
                    surveiJauhLebihTinggi: data.polaSelisih.surveiJauhLebihTinggi ?? 0,
                    skorWawancaraRendah: data.polaSelisih.skorWawancaraRendah ?? 0,
                    totalPeserta,
                    totalBerpasangan: data.polaSelisih.totalBerpasangan,
                    jumlahSimulasi: data.evidenceSummary?.jumlahSimulasi,
                    sudahUnggahEvidence: data.evidenceSummary?.sudahUnggah,
                    kendalaTemaCount: data.analisisTerbukaTersedia?.kendalaTemaCount,
                    wawancaraTemaCount: data.analisisTerbukaTersedia?.wawancaraTemaCount,
                  });
                const hasThemes = Boolean(
                  data?.analisisTerbukaTersedia &&
                    (data.analisisTerbukaTersedia.kendalaTemaCount > 0 ||
                      data.analisisTerbukaTersedia.wawancaraTemaCount > 0)
                );
                return (
                  <div className="no-print mt-4 rounded-md border border-[#A9D08E] bg-white/80 p-3 text-[11px] text-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <p className="font-semibold text-slate-900">
                        Ringkasan Dasar Rekomendasi (Anonim · Tanpa Nama/NIP)
                      </p>
                      {aiKonteksText && (
                        <span className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-[9px] font-medium text-slate-700">
                          Ringkasan AI · Sesuai Data
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 leading-relaxed text-slate-800">{displayKonteks}</p>
                    {!hasThemes && (
                      <p className="mt-1.5 text-[11px] text-slate-700">
                        Tema jawaban terbuka belum dianalisis.{' '}
                        <Link
                          href={`/kegiatan/${kegiatanId}/hasil-survei`}
                          className="font-medium text-slate-950 underline underline-offset-2"
                        >
                          Jalankan di Hasil Survei
                        </Link>{' '}
                        agar rekomendasi lebih spesifik.
                      </p>
                    )}
                  </div>
                );
              })()}

            {!isPresentation && (
              <div className="mt-4 flex items-center justify-between border-t border-slate-500/25 pt-2 text-[10px] font-normal text-slate-700">
                <span>
                  Sumber:{' '}
                  {kesimpulanItem?.sumber === 'ai'
                    ? 'AI (Gemini)'
                    : kesimpulanItem?.sumber === 'manual'
                    ? 'Diubah manual'
                    : 'Templat bawaan slide'}
                </span>
                <span>
                  {data?.kegiatan?.penyelenggara || 'BPSDM Provinsi Jawa Barat'} ·{' '}
                  {new Date().getFullYear()}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  };

  const presentationItems = [
    ...availableGrafikSlides.map((meta, i) => ({
      kind: 'grafik' as const,
      meta,
      slideLabel: `Slide ${i + 1}`,
      title: meta.slideTitle,
    })),
    {
      kind: 'kesimpulan' as const,
      slideLabel: `Slide ${availableGrafikSlides.length + 1}`,
      title: 'Kesimpulan dan Rekomendasi',
    },
  ];
  const activePresentationIndex =
    presentationSlideIdx !== null
      ? Math.max(0, Math.min(presentationItems.length - 1, presentationSlideIdx))
      : null;
  const activePresentationMeta =
    activePresentationIndex !== null ? presentationItems[activePresentationIndex] : null;

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-16 print:m-0 print:max-w-none print:p-0">
      {/* Mode Tab Switch: Ekspose Data vs Paparan Slide */}
      <div className="no-print border-b border-zinc-200">
        <div
          role="tablist"
          aria-label="Mode tampilan ekspose"
          className="flex flex-nowrap items-center gap-1 overflow-x-auto"
        >
          <button
            ref={dataTabRef}
            id="tab-ekspose-data"
            type="button"
            role="tab"
            tabIndex={activeMode === 'data' ? 0 : -1}
            aria-selected={activeMode === 'data'}
            onClick={() => setActiveMode('data')}
            onKeyDown={handleTabKeyDown}
            className="relative inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2.5 text-xs font-semibold text-zinc-600 transition hover:text-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#087443] aria-selected:text-[#087443] aria-selected:after:absolute aria-selected:after:inset-x-0 aria-selected:after:bottom-0 aria-selected:after:border-b-[3px] aria-selected:after:border-[#087443] aria-selected:after:content-['']"
          >
            <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ekspose Data</span>
            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#0E5A43] tabular-nums">
              {totalPeserta}
            </span>
          </button>

          <button
            ref={slideTabRef}
            id="tab-paparan-slide"
            type="button"
            role="tab"
            tabIndex={activeMode === 'slide' ? 0 : -1}
            aria-selected={activeMode === 'slide'}
            onClick={() => setActiveMode('slide')}
            onKeyDown={handleTabKeyDown}
            className="relative inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2.5 text-xs font-semibold text-zinc-600 transition hover:text-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#087443] aria-selected:text-[#087443] aria-selected:after:absolute aria-selected:after:inset-x-0 aria-selected:after:bottom-0 aria-selected:after:border-b-[3px] aria-selected:after:border-[#087443] aria-selected:after:content-['']"
          >
            <ReaderIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Paparan Slide (5 Grafik &amp; Kesimpulan)</span>
          </button>
        </div>
      </div>

      {activeMode === 'data' && perluTinjau.length > 0 && (
        <StatusBanner tone="warning" title="Ekspor laporan menunggu peninjauan"
          message="Buka Paparan Slide untuk meninjau pembahasan yang belum sesuai dengan rekap terbaru." />
      )}
      {activeMode === 'data' ? (
        <div role="tabpanel" aria-labelledby="tab-ekspose-data" className="no-print space-y-4">
          {actionError && (
            <StatusBanner
              tone="error"
              message={actionError}
              onDismiss={() => setActionError(null)}
            />
          )}
          <EksposeDataTable
            kegiatanId={kegiatanId}
            kegiatanNama={kegiatanNama}
            peserta={Array.isArray(data?.peserta) ? data.peserta : []}
            onOpenPaparanSlide={() => setActiveMode('slide')}
            onPrintPaparan={requestPrintFromDataTab}
            onDownloadPdfKeseluruhan={handleDownloadPdfEkspose}
            downloadingPdfKeseluruhan={downloadingPdfEkspose}
          />
        </div>
      ) : (
        <div role="tabpanel" aria-labelledby="tab-paparan-slide" className="space-y-6">
          {/* Top Application Bar (Hidden on Print) */}
          <header className="no-print rounded-2xl border border-zinc-200 bg-white p-5">
            <p className="text-xs font-normal text-zinc-600">
              Format slide PowerPoint (PPTX) · Badan Pengembangan Sumber Daya Manusia (BPSDM) Provinsi Jawa Barat
            </p>
            <h2 className="mt-1 text-2xl font-semibold leading-tight tracking-tight text-zinc-950">
              Ekspose (Presentasi Hasil) {kegiatanNama}
            </h2>
            <p className="mt-1 text-xs font-normal text-zinc-600">
              6 slide lengkap: 5 grafik batang horizontal dengan kotak pembahasan, ditutup slide kesimpulan dan rekomendasi (Nomor Induk Pegawai/NIP tidak ditampilkan).
            </p>
          </header>

      {perluTinjau.length > 0 && (
        <StatusBanner tone="warning" title="Pembahasan perlu ditinjau sebelum ekspor"
          message={`Rekap berubah atau versi lama belum tercatat. Slide ${perluTinjau.map(i => SLIDE_QUEUE_LABELS[i.grafikKey] || i.grafikKey).join(', ')} menampilkan templat terbaru. Periksa dan simpan melalui tombol sunting atau buat ulang pembahasan. Menyimpan akan mengganti teks lama.`} />
      )}
      {perluTinjau.filter(item => item.teksSebelumnya).map(item => (
        <details key={item.grafikKey} className="no-print rounded-xl border p-3 text-sm text-zinc-700">
          <summary className="cursor-pointer">Bandingkan dengan teks lama · {SLIDE_QUEUE_LABELS[item.grafikKey] || item.grafikKey}</summary>
          <p className="mt-2 whitespace-pre-line">{item.teksSebelumnya}</p>
        </details>
      ))}
      {!!data?.evidenceSummary?.jumlahSimulasi && (
        <StatusBanner tone="warning" title="Mengandung data simulasi"
          message={`Dokumen simulasi ${data.evidenceSummary.jumlahSimulasi}, tanpa penanda simulasi ${data.evidenceSummary.sudahUnggah}, tanpa dokumen ${data.evidenceSummary.belumUnggah}. Periksa sumber data sebelum menggunakan hasil ini.`} />
      )}
      {selisihImportCount > 0 && (
        <StatusBanner
          tone="info"
          title="Acuan impor wawancara"
          message={`Terdapat ${selisihImportCount} selisih nilai antarfile Excel yang tercatat pada panel peringatan. Acuan impor wawancara adalah Form Penilaian. Grafik mengikuti nilai yang tersimpan setelah penyuntingan.`}
          className="no-print"
        />
      )}

      {totalPeserta > 0 && isAiBlocked && aiReadiness && (
        <StatusBanner
          tone="warning"
          title="Data belum lengkap"
          message={aiReadiness.message}
          className="no-print"
        />
      )}

      {totalPeserta > 0 && !isAiBlocked && hasIncompletePeserta && (
        <div className="no-print flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ExclamationTriangleIcon
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div className="space-y-0.5 text-xs">
              <p className="font-semibold text-zinc-950">
                Ada <span className="font-mono tabular-nums">{incompleteList.length}</span> peserta
                dengan nilai kosong (
                <span className="font-mono tabular-nums">
                  {Math.max(0, totalPeserta - incompleteList.length)}/{totalPeserta}
                </span>{' '}
                lengkap)
              </p>
              <p className="leading-relaxed text-zinc-700">
                Peserta yang masih kosong:{' '}
                <strong className="font-medium text-zinc-950">
                  {incompleteList
                    .slice(0, 3)
                    .map((p) => (p.timNama ? `${p.nama} (${p.timNama})` : p.nama))
                    .join(', ')}
                  {incompleteList.length > 3 ? ` dan ${incompleteList.length - 3} lainnya` : ''}
                </strong>
                . Anda tetap dapat meninjau pratinjau slide di bawah, dan sistem akan meminta
                konfirmasi saat Anda mengunduh atau membuat pembahasan akhir.
              </p>
            </div>
          </div>

          <Link
            href={`/kegiatan/${kegiatanId}/pantau-wawancara?status=ada_kosong`}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center self-start rounded-lg border border-zinc-500 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-100 sm:min-h-[38px] sm:self-auto"
          >
            Periksa di Pantau Wawancara
          </Link>
        </div>
      )}

      {actionError && (
        <StatusBanner
          tone="error"
          message={actionError}
          onDismiss={() => setActionError(null)}
          className="no-print"
        />
      )}

      {fallbackNotice && (
        <StatusBanner
          tone="info"
          title="Menggunakan Templat Cadangan Terverifikasi"
          message={fallbackNotice}
          onDismiss={() => setFallbackNotice(null)}
          className="no-print"
        />
      )}

      {(activeJobs.length > 0 || queueError) && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print flex flex-col justify-between gap-3.5 rounded-2xl border p-4 sm:flex-row sm:items-center ${
            queueError
              ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
              : 'border-emerald-200 bg-emerald-50 text-zinc-950'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {queueError ? (
              <ExclamationTriangleIcon className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
            ) : (
              <ReloadIcon className="h-4 w-4 shrink-0 animate-spin text-zinc-950" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium sm:text-sm">
                {queueError
                  ? queueError
                  : activeProcessingJob
                  ? `AI sedang membuat ${
                      SLIDE_QUEUE_LABELS[activeProcessingJob.grafikKey] ||
                      activeProcessingJob.grafikKey
                    }${queuedCount > 0 ? ` · ${queuedCount} slide menunggu` : ''}`
                  : currentStatusJob?.attempts && currentStatusJob.attempts > 0
                  ? `AI sedang sibuk, mencoba lagi ${
                      SLIDE_QUEUE_LABELS[currentStatusJob.grafikKey] ||
                      currentStatusJob.grafikKey
                    } (percobaan ${currentStatusJob.attempts}/${currentStatusJob.maxAttempts})...`
                  : `Menunggu giliran: ${
                      SLIDE_QUEUE_LABELS[currentStatusJob?.grafikKey || ''] ||
                      'slide berikutnya'
                    } (${activeJobs.length} slide)...`}
              </p>
              {activeJobs.length > 0 && (
                <div className="mt-2">
                  <Progress
                    value={progressPct}
                    className="h-1.5 bg-emerald-100"
                    indicatorClassName="bg-[#087443]"
                    aria-label="Progres pembuatan pembahasan AI"
                  />
                </div>
              )}
            </div>
          </div>

          {queuedCount > 0 && (
            <button
              type="button"
              onClick={() => setConfirmCancelQueueOpen(true)}
              disabled={cancellingQueue}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-zinc-500 bg-white px-3 py-1.5 text-xs font-medium text-zinc-950 transition hover:bg-zinc-100 disabled:opacity-50 sm:min-h-[34px]"
            >
              <CircleBackslashIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {cancellingQueue ? 'Membatalkan...' : `Batalkan Antrean (${queuedCount})`}
            </button>
          )}
        </div>
      )}

      {totalPeserta === 0 ? (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3 sm:items-center">
            <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-zinc-950 sm:mt-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-zinc-950">Belum Ada Data (0 Peserta)</p>
              <p className="mt-0.5 text-xs font-normal text-zinc-700">
                Slide ekspose dan pembahasan akan tampil setelah file Excel survei dan wawancara diimpor.
              </p>
            </div>
          </div>
          <Link
            href={`/kegiatan/${kegiatanId}/input-data`}
            className="inline-flex shrink-0 items-center justify-center self-start rounded-lg bg-[#087443] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] sm:self-auto"
          >
            Impor File Excel
          </Link>
        </div>
      ) : (
        <>
          {/* Bilah Aksi Pembahasan, Presentasi, & Ekspor Slide (Menggantikan Quicklinks Slide, Hidden on Print) */}
          <div
            role="region"
            aria-label="Aksi pembahasan, presentasi, dan ekspor slide"
            className="no-print flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-zinc-200 bg-white p-3"
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={requestRegenerateAll}
                disabled={isAiBlocked || isAllQueued || savingKey !== null || totalPeserta === 0}
                className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[38px] ${
                  activeJobs.length > 0
                    ? 'border-[#087443] bg-[#087443] text-white hover:bg-[#065E36]'
                    : 'border-emerald-200 bg-emerald-50 text-[#0E5A43] hover:bg-emerald-100'
                }`}
              >
                {activeJobs.length > 0 ? (
                  <ReloadIcon className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <ReaderIcon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {activeJobs.length > 0
                    ? `AI sedang bekerja (${activeJobs.length} slide)`
                    : 'Buat Semua dengan AI'}
                </span>
              </button>

              <button
                type="button"
                onClick={requestExportCSV}
                disabled={totalPeserta === 0}
                className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-500 bg-white px-3 py-2 text-xs font-medium text-zinc-950 transition hover:bg-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[38px]"
              >
                <DownloadIcon className="h-3.5 w-3.5 text-zinc-700" aria-hidden="true" />
                Unduh Rekap CSV
              </button>

              <button
                type="button"
                onClick={requestPrint}
                disabled={totalPeserta === 0}
                className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-500 bg-white px-3 py-2 text-xs font-medium text-zinc-950 transition hover:bg-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[38px]"
              >
                <PrinterIcon className="h-3.5 w-3.5 text-zinc-700" aria-hidden="true" />
                Cetak Slide (PDF)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                ref={fullscreenBtnRef}
                type="button"
                onClick={openFullScreenPreview}
                disabled={totalPeserta === 0 || editingKey !== null}
                className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-500 bg-white px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:border-[#087443] hover:bg-emerald-50 hover:text-[#0E5A43] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[38px]"
              >
                <EnterFullScreenIcon className="h-3.5 w-3.5 text-[#087443]" aria-hidden="true" />
                <span>Mode Full Screen</span>
              </button>

              <button
                type="button"
                onClick={requestExportPptx}
                disabled={totalPeserta === 0 || downloadingPptx}
                className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#087443] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#065E36] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[38px]"
              >
                {downloadingPptx ? (
                  <ReloadIcon className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <FileTextIcon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{downloadingPptx ? 'Menyiapkan file PPTX...' : 'Unduh PPTX'}</span>
              </button>
            </div>
          </div>

          {/* Rangkaian 6 Slide Presentasi Resmi */}
          <div className="ekspose-paper space-y-12 text-zinc-950 print:space-y-0">
            {slideList.map((slide) => renderGrafikSlideCard(slide, false))}

            {renderKesimpulanSlideCard(false)}
          </div>
        </>
      )}
        </div>
      )}

      {/* Mode Full Screen Preview PPT (16:9 Resmi Bebas NIP) */}
      {activePresentationIndex !== null && activePresentationMeta && (
        <div
          ref={presentationStageRef}
          role="dialog"
          aria-modal="true"
          aria-label="Mode Full Screen Preview PPT"
          className="no-print fixed inset-0 z-50 flex flex-col justify-between bg-zinc-950 text-white"
        >
          <p className="sr-only" role="status" aria-live="polite">
            {`${activePresentationMeta.slideLabel} dari ${presentationItems.length}: ${activePresentationMeta.title}`}
          </p>

          {/* Bar Atas Presenter */}
          <div className="flex items-center justify-between gap-2.5 border-b border-zinc-800 bg-zinc-950/95 px-3 py-2 text-xs sm:px-4 sm:py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 whitespace-nowrap rounded border border-emerald-500/40 bg-[#087443] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                Preview PPT <span className="hidden sm:inline">16:9</span>
              </span>
              <p className="truncate font-semibold text-white">{kegiatanNama}</p>
            </div>

            <button
              type="button"
              onClick={closeFullScreenPreview}
              aria-label="Keluar dari Mode Full Screen"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-[36px]"
            >
              <Cross2Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Keluar (Esc)</span>
            </button>
          </div>

          {/* Stage Utama 1 Slide Fokus (my-auto mencegah clipping bagian atas pada mobile overflow) */}
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Pratinjau Salindia Presentasi PPT"
            className="flex min-h-0 flex-1 overflow-y-auto p-3 sm:p-5 lg:p-6"
          >
            <div
              role="group"
              aria-roledescription="slide"
              aria-label={`${activePresentationMeta.slideLabel} dari ${presentationItems.length}: ${activePresentationMeta.title}`}
              className="my-auto flex w-full justify-center"
            >
              {activePresentationMeta.kind === 'grafik'
                ? renderGrafikSlideCard(
                    {
                      ...activePresentationMeta.meta,
                      g: rekap?.[activePresentationMeta.meta.key],
                    },
                    true
                  )
                : renderKesimpulanSlideCard(true)}
            </div>
          </div>

          {/* Dock Navigasi Bawah Presenter */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-zinc-800 bg-zinc-900/95 px-3 py-2 text-xs sm:px-4 sm:py-2.5">
            <div className="flex items-center gap-3">
              <span className="font-mono font-semibold text-white tabular-nums">
                {activePresentationMeta.slideLabel} dari {presentationItems.length}
              </span>
              <span className="hidden text-[11px] text-zinc-300 xl:inline">
                Panah kiri/kanan berpindah slide · Esc keluar
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <button
                ref={prevSlideBtnRef}
                type="button"
                disabled={activePresentationIndex === 0}
                onClick={() =>
                  goToPresentationSlide(activePresentationIndex - 1, 'prev')
                }
                aria-label="Slide sebelumnya"
                className="inline-flex min-h-[44px] min-w-[38px] items-center justify-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[36px] sm:px-3"
              >
                <ChevronLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sebelumnya</span>
              </button>

              <nav aria-label="Pilih salindia presentasi" className="flex items-center gap-1">
                {presentationItems.map((item, idx) => {
                  const isActive = idx === activePresentationIndex;
                  return (
                    <button
                      key={item.slideLabel}
                      type="button"
                      aria-label={`Ke ${item.slideLabel}: ${item.title}`}
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => goToPresentationSlide(idx)}
                      className={`inline-flex min-h-[44px] min-w-[36px] items-center justify-center rounded-lg font-mono text-xs transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-[36px] sm:min-w-[36px] ${
                        isActive
                          ? 'bg-[#087443] px-3 font-bold text-white ring-2 ring-white sm:px-3.5'
                          : 'border border-zinc-700 bg-zinc-800 px-2 font-medium text-zinc-200 hover:bg-zinc-700 sm:px-2.5'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </nav>

              <button
                ref={nextSlideBtnRef}
                type="button"
                disabled={activePresentationIndex === presentationItems.length - 1}
                onClick={() =>
                  goToPresentationSlide(activePresentationIndex + 1, 'next')
                }
                aria-label="Slide berikutnya"
                className="inline-flex min-h-[44px] min-w-[38px] items-center justify-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[36px] sm:px-3"
              >
                <span className="hidden sm:inline">Berikutnya</span>
                <ChevronRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-pressed={isNativeFullscreen}
                onClick={toggleNativeFullscreen}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-[36px]"
              >
                {isNativeFullscreen ? (
                  <ExitFullScreenIcon className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <EnterFullScreenIcon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden md:inline">
                  {isNativeFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
                </span>
              </button>

              <button
                type="button"
                onClick={requestExportPptx}
                disabled={downloadingPptx}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#087443] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065E36] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60 sm:min-h-[36px]"
              >
                <FileTextIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{downloadingPptx ? 'Menyiapkan...' : 'Unduh PPTX'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmRegenerateAllOpen}
        onOpenChange={setConfirmRegenerateAllOpen}
        title="Buat Ulang Semua Pembahasan dengan AI?"
        description="Seluruh pembahasan pada 6 slide ekspose (termasuk poin yang pernah diedit manual) akan dibuat ulang melalui antrean AI."
        confirmLabel="Ya, Buat Semua"
        tone="warning"
        onConfirm={() => {
          setConfirmRegenerateAllOpen(false);
          void handleRegenerate('all');
        }}
      />

      <IncompleteEksposeModal
        open={pendingFinalAction !== null}
        action={pendingFinalAction}
        kegiatanId={kegiatanId}
        totalPeserta={totalPeserta}
        validSurvei={validSurveiCount}
        validWawancara={validWawancaraCount}
        incompleteList={incompleteList}
        onCancel={() => setPendingFinalAction(null)}
        onConfirm={handleConfirmFinalAction}
      />

      <ConfirmDialog
        open={confirmCancelQueueOpen}
        onOpenChange={(open) => {
          if (!cancellingQueue) setConfirmCancelQueueOpen(open);
        }}
        title="Batalkan Antrean Pembuatan AI?"
        description="Sisa slide yang masih menunggu di antrean akan dibatalkan. Slide yang sudah selesai tetap tersimpan."
        confirmLabel="Ya, Batalkan Antrean"
        tone="danger"
        loading={cancellingQueue}
        onConfirm={() => {
          setConfirmCancelQueueOpen(false);
          void handleCancelQueue();
        }}
      />
    </div>
  );
}
