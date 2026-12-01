'use client';

import {
  CheckCircledIcon,
  Cross2Icon,
  ExclamationTriangleIcon,
  InfoCircledIcon,
  ReloadIcon,
} from '@radix-ui/react-icons';
import { cn } from '@/lib/cn';

type BannerTone = 'success' | 'error' | 'warning' | 'info';

interface StatusBannerProps {
  tone: BannerTone;
  title?: string;
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
  className?: string;
}

const TONE_STYLES: Record<BannerTone, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-[#0E5A43]',
  error: 'border-red-200 bg-red-50 text-red-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  info: 'border-sky-200 bg-sky-50 text-sky-900',
};

const ICON_STYLES: Record<BannerTone, string> = {
  success: 'text-[#087443]',
  error: 'text-red-700',
  warning: 'text-amber-700',
  info: 'text-[#0369A1]',
};

/**
 * Banner status aksesibel dengan palet institusional tenang dan ikon semantik.
 */
export function StatusBanner({
  tone,
  title,
  message,
  onRetry,
  onDismiss,
  className,
}: StatusBannerProps) {
  const Icon =
    tone === 'success'
      ? CheckCircledIcon
      : tone === 'error' || tone === 'warning'
      ? ExclamationTriangleIcon
      : InfoCircledIcon;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className={cn(
        'flex flex-col gap-3 rounded-xl border px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between',
        TONE_STYLES[tone],
        className
      )}
    >
      <div className="flex items-start gap-2.5 sm:items-center">
        <Icon className={cn('mt-0.5 h-4 w-4 shrink-0 sm:mt-0', ICON_STYLES[tone])} aria-hidden="true" />
        <div className="font-normal leading-relaxed">
          {title && <span className="mr-1.5 font-semibold">{title}:</span>}
          <span>{message}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition',
              tone === 'error'
                ? 'border-red-300 bg-white text-red-900 hover:bg-red-100'
                : 'border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50'
            )}
          >
            <ReloadIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Muat Ulang
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup pemberitahuan"
            className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-lg text-current transition hover:bg-black/5 sm:h-8 sm:w-8"
          >
            <Cross2Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
