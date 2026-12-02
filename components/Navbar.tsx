'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { invalidateClientCache } from '@/lib/client-cache';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  ArrowLeftIcon,
  BarChartIcon,
  CalendarIcon,
  CheckCircledIcon,
  ClipboardIcon,
  Cross2Icon,
  DashboardIcon,
  ExitIcon,
  ExternalLinkIcon,
  EyeOpenIcon,
  FileTextIcon,
  HamburgerMenuIcon,
  LayersIcon,
  MixIcon,
  PersonIcon,
  UploadIcon,
} from '@radix-ui/react-icons';
import { cn } from '@/lib/cn';
import type { SessionUser } from '@/lib/auth';
import { getKegiatanWorkflowSteps } from '@/lib/kegiatan-workflow';
import { ConfirmDialog } from '@/components/ui/alert-dialog';

interface NavbarProps {
  user: SessionUser | null;
  children?: React.ReactNode;
}

interface SidebarNavItem {
  label: string;
  href: string;
  icon: typeof DashboardIcon;
  exact?: boolean;
  externalTab?: boolean;
}

const STEP_ICON_MAP: Record<string, typeof DashboardIcon> = {
  '': DashboardIcon,
  '/input-data': UploadIcon,
  '/pembagian-tim': LayersIcon,
  '/pantau-wawancara': EyeOpenIcon,
  '/wawancara': ClipboardIcon,
  '/hasil-survei': BarChartIcon,
  '/perbandingan': MixIcon,
  '/ekspose': FileTextIcon,
  '/rekapitulasi-keberlanjutan': CheckCircledIcon,
};

function getKegiatanSubItems(
  kegiatanId: string,
  role: SessionUser['role']
): SidebarNavItem[] {
  return getKegiatanWorkflowSteps(kegiatanId, role).map((step) => ({
    label: step.shortLabel,
    href: step.href,
    exact: step.exact,
    icon: STEP_ICON_MAP[step.path] ?? ClipboardIcon,
  }));
}

function getUserInitials(nama: string): string {
  const parts = nama
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function resolveBreadcrumbLabel(
  pathname: string,
  role: SessionUser['role'],
  activeKegiatanId: string | null
): string {
  if (pathname === '/pengguna') return 'Kelola evaluator';
  if (pathname === '/kegiatan') return 'Daftar kegiatan';
  if (activeKegiatanId) {
    if (pathname.match(/^\/kegiatan\/[^/]+\/wawancara\/[^/]+/)) {
      return 'Form wawancara';
    }
    const steps = getKegiatanWorkflowSteps(activeKegiatanId, role);
    const matched = steps.find((s) =>
      s.exact
        ? pathname === s.href
        : pathname === s.href || pathname.startsWith(`${s.href}/`)
    );
    if (matched) return matched.shortLabel;
  }
  return 'Daftar kegiatan';
}

function LightHeaderBrand({ nonInteractive = false }: { nonInteractive?: boolean }) {
  const content = (
    <div className="flex min-w-0 items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/bpsdm-logo.png"
        alt="Logo Pemprov Jawa Barat, Corporate University Jawa Barat, dan BPSDM Provinsi Jawa Barat"
        width={1434}
        height={387}
        fetchPriority="high"
        className="h-9 w-auto shrink-0 object-contain"
      />
      <div className="hidden min-w-0 border-l border-zinc-200 pl-3 leading-tight sm:block">
        <span className="block truncate text-sm font-bold tracking-wide text-zinc-950">
          EKSPOSE
        </span>
        <span className="block truncate text-[11px] font-medium text-zinc-600">
          Evaluasi Pasca Pelatihan · BPSDM Jabar
        </span>
      </div>
    </div>
  );

  if (nonInteractive) {
    return <div className="py-1">{content}</div>;
  }

  return (
    <Link
      href="/"
      className="inline-flex min-w-0 items-center rounded-lg py-1 transition hover:opacity-85"
    >
      {content}
    </Link>
  );
}

function SidebarBrandBlock({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="shrink-0 px-5 pb-3 pt-4">
      <Link
        href="/kegiatan"
        onClick={onNavigate}
        className="block rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/bpsdm-logo.png"
          alt="Logo Pemerintah Provinsi Jawa Barat, Corporate University Jawa Barat, dan BPSDM Provinsi Jawa Barat"
          width={1434}
          height={387}
          fetchPriority="high"
          className="h-auto max-h-[44px] w-auto max-w-full object-contain"
        />
        <div className="mt-2.5">
          <p className="text-[19px] font-extrabold uppercase leading-none tracking-[0.16em] text-white">
            EKSPOSE
          </p>
          <p className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.11em] text-[#D1FAE5]">
            EVALUASI PASCA PELATIHAN
          </p>
        </div>
      </Link>
    </div>
  );
}

function SidebarNavSection({
  userRole,
  pathname,
  activeKegiatanId,
  kegiatanSubItems,
  onNavigate,
}: {
  userRole: SessionUser['role'];
  pathname: string;
  activeKegiatanId: string | null;
  kegiatanSubItems: SidebarNavItem[];
  onNavigate?: () => void;
}) {
  const isAdmin = userRole === 'SUPER_ADMIN';

  const isDaftarKegiatanActive =
    pathname === '/kegiatan' && activeKegiatanId === null;

  const secondaryItems: SidebarNavItem[] = isAdmin
    ? [
        { label: 'Kelola evaluator', href: '/pengguna', icon: PersonIcon },
        {
          label: 'Unggah inovasi (peserta)',
          href: '/unggah-inovasi',
          icon: ExternalLinkIcon,
          externalTab: true,
        },
      ]
    : [
        {
          label: 'Unggah inovasi (peserta)',
          href: '/unggah-inovasi',
          icon: ExternalLinkIcon,
          externalTab: true,
        },
      ];

  const renderSidebarLink = (item: SidebarNavItem, active: boolean) => {
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        target={item.externalTab ? '_blank' : undefined}
        rel={item.externalTab ? 'noopener noreferrer' : undefined}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] leading-snug focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:min-h-[34px] lg:py-1.5 lg:text-[12.5px]',
          active
            ? 'bg-white font-semibold text-[#0E5A43] shadow-sm'
            : 'font-medium text-white transition-[background-color] duration-150 hover:bg-white/10'
        )}
      >
        <Icon
          className={cn(
            'h-4 w-4 shrink-0',
            active ? 'text-[#0E5A43]' : 'text-[#D1FAE5]'
          )}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1">{item.label}</span>
      </Link>
    );
  };

  return (
    <nav
      aria-label="Navigasi ruang kerja"
      className="sidebar-scroll flex-1 space-y-1 overflow-y-auto overscroll-contain px-3.5 py-2.5"
    >
      <p className="px-3 pb-1.5 pt-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D1FAE5]">
        RUANG KERJA
      </p>

      {renderSidebarLink(
        {
          label: 'Daftar kegiatan',
          href: '/kegiatan',
          icon: CalendarIcon,
          exact: true,
        },
        isDaftarKegiatanActive
      )}

      {activeKegiatanId !== null &&
        kegiatanSubItems.map((sub) => {
          const isFormWawancaraNested =
            sub.href === `/kegiatan/${activeKegiatanId}/pantau-wawancara` &&
            pathname.startsWith(`/kegiatan/${activeKegiatanId}/wawancara`);
          const subActive =
            isFormWawancaraNested ||
            (sub.exact
              ? pathname === sub.href
              : pathname === sub.href || pathname.startsWith(`${sub.href}/`));
          return renderSidebarLink(sub, subActive);
        })}

      {secondaryItems.map((item) => {
        const active =
          !item.externalTab &&
          (pathname === item.href || pathname.startsWith(`${item.href}/`));
        return renderSidebarLink(item, active);
      })}
    </nav>
  );
}

function SidebarMottoFooter() {
  return (
    <div className="shrink-0 border-t border-white/15 px-5 py-3">
      <p className="text-[12.5px] font-bold text-white">
        Dari wawancara menjadi hasil.
      </p>
      <p className="mt-1 text-[11.5px] leading-relaxed text-[#ECFDF5]">
        Setiap kegiatan memiliki peserta, tim penilai, dan laporan sendiri.
      </p>
    </div>
  );
}

export default function Navbar({ user, children }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const kegiatanDetailMatch = pathname.match(/^\/kegiatan\/([^/]+)/);
  const activeKegiatanId = kegiatanDetailMatch?.[1] ?? null;

  const isPublicUpload =
    pathname.startsWith('/unggah-inovasi') || pathname.startsWith('/pasca-pelatihan');
  const isLoginScreen = pathname === '/login';
  const isAuthScreen = isLoginScreen || pathname === '/ganti-sandi';

  useEffect(() => {
    if (!user || isAuthScreen) {
      setLogoutConfirmOpen(false);
      setMobileOpen(false);
      setLoggingOut(false);
    }
  }, [user, isAuthScreen]);

  useEffect(() => {
    setLogoutConfirmOpen(false);
    setMobileOpen(false);
  }, [user?.id]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      invalidateClientCache();
      // Reset modal & drawer sebelum redirect agar state dialog tidak terbawa ke sesi login berikutnya
      setLogoutConfirmOpen(false);
      setMobileOpen(false);
      setLoggingOut(false);
      router.replace('/login');
      router.refresh();
    }
  };

  if (isLoginScreen) {
    return (
      <main id="main-content" className="min-h-screen bg-white print:max-w-none print:p-0">
        {children}
      </main>
    );
  }

  if (isAuthScreen) {
    return (
      <div className="min-h-screen bg-white">
        <header className="no-print sticky top-0 z-30 border-b border-zinc-200 bg-white">
          <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-4 sm:px-6 lg:px-8">
            <LightHeaderBrand />
            {!user && (
              <Link
                href="/unggah-inovasi"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-400 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-900 transition hover:bg-zinc-50"
              >
                Unggah Inovasi Peserta
                <ExternalLinkIcon className="h-3.5 w-3.5 text-zinc-700" aria-hidden="true" />
              </Link>
            )}
          </div>
        </header>
        <main
          id="main-content"
          className="mx-auto w-full max-w-[1320px] bg-white px-4 py-6 sm:px-6 lg:px-8 print:max-w-none print:p-0"
        >
          {children}
        </main>
      </div>
    );
  }

  if (isPublicUpload || !user) {
    return (
      <div className="min-h-screen bg-white">
        <header className="no-print sticky top-0 z-30 border-b border-zinc-200 bg-white">
          <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-4 sm:px-6 lg:px-8">
            <LightHeaderBrand nonInteractive={isPublicUpload} />
            {isPublicUpload && user && (
              <Link
                href="/kegiatan"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-400 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-900 transition hover:bg-zinc-50"
              >
                <ArrowLeftIcon className="h-3.5 w-3.5 text-zinc-700" aria-hidden="true" />
                Kembali ke Aplikasi
              </Link>
            )}
          </div>
        </header>
        <main
          id="main-content"
          className="mx-auto w-full max-w-[1320px] bg-white px-4 py-6 sm:px-6 lg:px-8 print:max-w-none print:p-0"
        >
          {children}
        </main>
      </div>
    );
  }

  const kegiatanSubItems = activeKegiatanId
    ? getKegiatanSubItems(activeKegiatanId, user.role)
    : [];
  const breadcrumbCurrent = resolveBreadcrumbLabel(
    pathname,
    user.role,
    activeKegiatanId
  );
  const initials = getUserInitials(user.nama);
  const roleSubtitle =
    user.role === 'SUPER_ADMIN'
      ? 'Admin kegiatan'
      : `Evaluator · ${user.nip || '-'}`;

  return (
    <div className="min-h-screen bg-white lg:pl-[256px] print:pl-0">
      {/* Sidebar Utama Desktop (Hijau BPSDM, Selalu Terbuka Permanen) */}
      <aside
        aria-label="Sidebar navigasi utama"
        data-smooth-isolate="true"
        className="no-print fixed inset-y-0 left-0 z-40 hidden w-[256px] flex-col bg-[#126E55] text-white lg:flex"
      >
        <SidebarBrandBlock />
        <SidebarNavSection
          userRole={user.role}
          pathname={pathname}
          activeKegiatanId={activeKegiatanId}
          kegiatanSubItems={kegiatanSubItems}
        />
        <SidebarMottoFooter />
      </aside>

      {/* Kolom Konten Utama: Bilah Utilitas Atas + Konten */}
      <div className="flex min-h-screen min-w-0 flex-col bg-white">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
              <DialogPrimitive.Trigger asChild>
                <button
                  type="button"
                  aria-label="Buka menu navigasi"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-semibold text-zinc-900 transition hover:bg-zinc-50 lg:hidden"
                >
                  <HamburgerMenuIcon className="h-4 w-4" aria-hidden="true" />
                  <span>Menu</span>
                </button>
              </DialogPrimitive.Trigger>
              <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-zinc-950/45" />
                <DialogPrimitive.Content
                  aria-describedby={undefined}
                  className="fixed inset-y-0 left-0 z-50 flex w-[285px] max-w-[85vw] flex-col bg-[#126E55] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                >
                  <div className="flex items-start justify-between gap-2 px-5 pt-4">
                    <DialogPrimitive.Title className="sr-only">
                      Menu Navigasi Utama
                    </DialogPrimitive.Title>
                    <div className="min-w-0 flex-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/bpsdm-logo.png"
                        alt="Logo Pemprov Jawa Barat, Corporate University Jawa Barat, dan BPSDM Provinsi Jawa Barat"
                        width={1434}
                        height={387}
                        className="h-auto w-full max-w-[190px] object-contain"
                      />
                    </div>
                    <DialogPrimitive.Close asChild>
                      <button
                        type="button"
                        aria-label="Tutup menu navigasi"
                        className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-lg text-white transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                      >
                        <Cross2Icon className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </DialogPrimitive.Close>
                  </div>

                  <div className="px-5 pb-3 pt-2.5">
                    <p className="text-lg font-extrabold uppercase leading-none tracking-[0.16em] text-white">
                      EKSPOSE
                    </p>
                    <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.11em] text-[#D1FAE5]">
                      EVALUASI PASCA PELATIHAN
                    </p>
                  </div>

                  <SidebarNavSection
                    userRole={user.role}
                    pathname={pathname}
                    activeKegiatanId={activeKegiatanId}
                    kegiatanSubItems={kegiatanSubItems}
                    onNavigate={() => setMobileOpen(false)}
                  />

                  <SidebarMottoFooter />

                  <div className="border-t border-white/15 p-4">
                    <button
                      type="button"
                      onClick={() => setLogoutConfirmOpen(true)}
                      disabled={loggingOut}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                    >
                      <ExitIcon className="h-4 w-4" aria-hidden="true" />
                      <span>{loggingOut ? 'Keluar...' : 'Keluar Akun'}</span>
                    </button>
                  </div>
                </DialogPrimitive.Content>
              </DialogPrimitive.Portal>
            </DialogPrimitive.Root>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm">
              <Link
                href="/kegiatan"
                className="font-medium text-zinc-500 transition hover:text-zinc-900"
              >
                Ekspose
              </Link>
              <span className="text-zinc-400" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-zinc-950">
                {breadcrumbCurrent}
              </span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100 text-xs font-semibold text-zinc-800"
              >
                {initials}
              </span>
              <div className="hidden text-left leading-tight sm:block">
                <p className="max-w-[160px] truncate text-xs font-semibold text-zinc-950">
                  {user.nama}
                </p>
                <p className="max-w-[160px] truncate text-[11px] font-normal text-zinc-600">
                  {roleSubtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(true)}
              disabled={loggingOut}
              className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800 transition hover:bg-zinc-50 disabled:opacity-50"
            >
              {loggingOut ? 'Keluar...' : 'Keluar'}
            </button>
          </div>
        </header>

        <main
          id="main-content"
          className="min-w-0 flex-1 bg-white px-4 py-6 sm:px-6 lg:px-8 print:max-w-none print:p-0"
        >
          <div className="mx-auto w-full max-w-[1380px] print:max-w-none">
            {children}
          </div>
        </main>
      </div>

      <ConfirmDialog
        key={user.id}
        open={logoutConfirmOpen}
        onOpenChange={(open) => {
          if (!loggingOut) setLogoutConfirmOpen(open);
        }}
        title="Keluar dari Aplikasi?"
        description="Sesi masuk Anda akan diakhiri dan Anda harus login kembali untuk mengakses data evaluasi."
        confirmLabel="Ya, Keluar"
        tone="primary"
        loading={loggingOut}
        onConfirm={() => {
          void handleLogout();
        }}
      />
    </div>
  );
}
