'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRightIcon,
  CheckIcon,
  ExternalLinkIcon,
  EyeClosedIcon,
  EyeOpenIcon,
} from '@radix-ui/react-icons';
import { StatusBanner } from '@/components/ui/status-banner';
import { invalidateClientCache } from '@/lib/client-cache';
import { apiFetchJson, formatClientErrorMessage } from '@/lib/client-error';

const VALUE_HIGHLIGHTS = [
  'Kegiatan terkelola',
  'Kolaborasi tim',
  'Hasil terukur',
] as const;

export default function LoginPage() {
  const router = useRouter();
  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [touchedIdentifier, setTouchedIdentifier] = useState(false);
  const [touchedPassword, setTouchedPassword] = useState(false);
  const [identifierError, setIdentifierError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const validateIdentifier = (value: string): string | null =>
    value.trim().length === 0 ? 'Email akun, NIP, atau username wajib diisi.' : null;

  const validatePassword = (value: string): string | null =>
    value.length === 0 ? 'Kata sandi wajib diisi.' : null;

  const handleIdentifierChange = (value: string) => {
    setIdentifier(value);
    setTouchedIdentifier(true);
    if (identifierError && value.trim().length > 0) {
      setIdentifierError(null);
    }
    if (errorMsg) setErrorMsg(null);
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setTouchedPassword(true);
    if (passwordError && value.length > 0) {
      setPasswordError(null);
    }
    if (errorMsg) setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setTouchedIdentifier(true);
    setTouchedPassword(true);

    const idErr = validateIdentifier(identifier);
    const pwdErr = validatePassword(password);
    setIdentifierError(idErr);
    setPasswordError(pwdErr);

    if (idErr) {
      identifierRef.current?.focus();
      return;
    }
    if (pwdErr) {
      passwordRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const json = await apiFetchJson<{
        success: boolean;
        error?: string;
        user?: { mustChangePassword?: boolean };
      }>('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
        fallbackError: 'Email/NIP atau kata sandi salah. Periksa kembali, lalu coba lagi.',
      });

      if (!json.success) {
        setErrorMsg(
          json.error || 'Email/NIP atau kata sandi salah. Periksa kembali, lalu coba lagi.'
        );
        return;
      }

      invalidateClientCache();

      if (json.user?.mustChangePassword) {
        router.replace('/ganti-sandi');
      } else {
        router.replace('/kegiatan');
      }
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(
        formatClientErrorMessage(
          err,
          'Gagal memproses masuk ke sistem. Silakan coba lagi.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2">
      {/* Panel Kiri: Identitas Institusional & Narasi Program (Desktop Split) */}
      <div className="hidden border-r border-zinc-200 bg-[#F3F5F4] px-12 py-11 lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-12">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/bpsdm-logo.png"
            alt="Logo Pemerintah Provinsi Jawa Barat, Corporate University Jawa Barat, dan BPSDM Provinsi Jawa Barat"
            width={1434}
            height={387}
            fetchPriority="high"
            className="h-12 w-auto max-w-[290px] object-contain xl:h-14 xl:max-w-[330px]"
          />
        </div>

        <div className="my-auto py-12">
          <div className="mb-5 h-1 w-10 rounded-full bg-[#087443]" aria-hidden="true" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3F3F46]">
            EVALUASI PASCA PELATIHAN
          </p>
          <p className="mt-4 text-4xl font-extrabold leading-[1.08] tracking-tight text-zinc-950 xl:text-[2.75rem]">
            Dari pelatihan,
            <br />
            menjadi <span className="text-[#087443]">perubahan.</span>
          </p>
          <p className="mt-5 max-w-[430px] text-[15px] font-normal leading-relaxed text-[#3F3F46]">
            Konfirmasi capaian, temukan manfaat, dan wujudkan tindak lanjut pelatihan yang terukur.
          </p>

          <ul
            aria-label="Keunggulan pengelolaan evaluasi"
            className="mt-7 flex flex-wrap gap-2.5"
          >
            {VALUE_HIGHLIGHTS.map((item) => (
              <li
                key={item}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 shadow-[0_1px_2px_rgba(9,9,11,0.03)]"
              >
                <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[#087443]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium text-[#52525B]">
          <span className="inline-flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-[#087443]" />
            <span className="h-2 w-2 rounded-full bg-[#0284C7]" />
            <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
          </span>
          <span>BPSDM Provinsi Jawa Barat</span>
        </div>
      </div>

      {/* Panel Kanan: Formulir Masuk & Akses Portal Peserta */}
      <div className="flex min-h-screen flex-col justify-between bg-white">
        <div className="flex flex-1 flex-col justify-between px-5 py-6 sm:px-10 sm:py-8 lg:px-14 lg:py-10 xl:px-20">
          {/* Bar Atas: Logo kompak pada mobile + tautan portal publik peserta */}
          <div className="flex items-center justify-between gap-3">
            <div className="lg:hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/bpsdm-logo.png"
                alt="Logo Pemprov Jawa Barat, Corporate University Jawa Barat, dan BPSDM Provinsi Jawa Barat"
                width={1434}
                height={387}
                fetchPriority="high"
                className="h-8 w-auto max-w-[155px] object-contain sm:h-9"
              />
            </div>
            <Link
              href="/unggah-inovasi"
              className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition hover:border-[#087443] hover:bg-zinc-50 hover:text-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
            >
              <span>Unggah Inovasi Peserta</span>
              <ExternalLinkIcon className="h-3.5 w-3.5 text-[#087443]" aria-hidden="true" />
            </Link>
          </div>

          {/* Kontainer Formulir Masuk Terpusat */}
          <div className="mx-auto my-auto w-full max-w-[400px] py-8 sm:max-w-[420px]">
            <div className="mb-7">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#087443]">
                SELAMAT DATANG DI EKSPOSE
              </p>
              <h1
                id="login-heading"
                className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 sm:text-[1.75rem]"
              >
                Masuk ke ruang wawancara.
              </h1>
              <p className="mt-2 text-sm font-normal leading-relaxed text-[#52525B]">
                Gunakan akun admin atau akun tim untuk melanjutkan kegiatan evaluasi.
              </p>
            </div>

            {errorMsg && (
              <StatusBanner
                tone="error"
                message={errorMsg}
                onDismiss={() => setErrorMsg(null)}
                className="mb-5"
              />
            )}

            <form
              onSubmit={handleSubmit}
              noValidate
              aria-labelledby="login-heading"
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="login-identifier"
                  className="mb-1.5 block text-xs font-semibold text-zinc-900"
                >
                  Email akun atau NIP / username
                </label>
                <input
                  ref={identifierRef}
                  id="login-identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  spellCheck={false}
                  autoCorrect="off"
                  autoCapitalize="none"
                  enterKeyHint="next"
                  required
                  aria-invalid={Boolean(identifierError)}
                  aria-describedby={identifierError ? 'login-identifier-error' : undefined}
                  value={identifier}
                  onChange={(e) => handleIdentifierChange(e.target.value)}
                  onBlur={() => {
                    if (touchedIdentifier || identifier.length > 0) {
                      setIdentifierError(validateIdentifier(identifier));
                    }
                  }}
                  placeholder="nama@instansi.go.id atau NIP / username"
                  className="min-h-[46px] w-full rounded-xl border border-[#8A8A93] bg-white px-3.5 py-2.5 text-[16px] text-zinc-950 placeholder:text-[#71717A] transition-colors hover:border-zinc-700 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                />
                {identifierError && (
                  <p id="login-identifier-error" className="mt-1.5 text-xs font-medium text-red-700">
                    {identifierError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-semibold text-zinc-900"
                >
                  Kata sandi
                </label>
                <div className="relative">
                  <input
                    ref={passwordRef}
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    enterKeyHint="done"
                    required
                    aria-invalid={Boolean(passwordError)}
                    aria-describedby={passwordError ? 'login-password-error' : undefined}
                    value={password}
                    onChange={(e) => handlePasswordChange(e.target.value)}
                    onBlur={() => {
                      if (touchedPassword || password.length > 0) {
                        setPasswordError(validatePassword(password));
                      }
                    }}
                    placeholder="Masukkan kata sandi"
                    className="min-h-[46px] w-full rounded-xl border border-[#8A8A93] bg-white py-2.5 pl-3.5 pr-12 text-[16px] text-zinc-950 placeholder:text-[#71717A] transition-colors hover:border-zinc-700 focus:border-[#087443] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    aria-pressed={showPassword}
                    className="absolute right-0.5 top-1/2 inline-flex h-[44px] w-[44px] -translate-y-1/2 items-center justify-center rounded-lg text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#087443]"
                  >
                    {showPassword ? (
                      <EyeClosedIcon className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <EyeOpenIcon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {passwordError && (
                  <p id="login-password-error" className="mt-1.5 text-xs font-medium text-red-700">
                    {passwordError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group mt-1 inline-flex min-h-[46px] w-full items-center justify-between rounded-xl bg-[#087443] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#065E36] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087443] disabled:opacity-60"
              >
                <span aria-hidden="true" className="w-4" />
                <span>{loading ? 'Memeriksa data masuk...' : 'Masuk ke aplikasi'}</span>
                <ArrowRightIcon
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            </form>

            <div className="mt-5 rounded-xl border border-zinc-200 border-l-[3px] border-l-[#087443] bg-zinc-50 px-4 py-3 text-xs leading-relaxed text-[#3F3F46]">
              Lupa kata sandi? Hubungi admin kegiatan untuk mereset akun tim Anda.
            </div>

            <div className="mt-7 border-t border-zinc-200 pt-4 text-xs leading-relaxed">
              <p className="text-[#52525B]">Ekspose · Evaluasi Pasca Pelatihan</p>
              <p className="font-semibold text-[#087443]">BPSDM Provinsi Jawa Barat</p>
            </div>
          </div>

          <div aria-hidden="true" className="hidden lg:block" />
        </div>

        {/* Ringkasan Identitas Program di Bawah Formulir pada Mobile/Tablet */}
        <div className="border-t border-zinc-200 bg-[#F3F5F4] px-5 py-6 sm:px-10 lg:hidden">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#3F3F46]">
            EVALUASI PASCA PELATIHAN
          </p>
          <p className="mt-2 text-2xl font-extrabold leading-tight tracking-tight text-zinc-950">
            Dari pelatihan, menjadi <span className="text-[#087443]">perubahan.</span>
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#3F3F46]">
            Konfirmasi capaian, temukan manfaat, dan wujudkan tindak lanjut pelatihan yang terukur.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {VALUE_HIGHLIGHTS.map((item) => (
              <li
                key={item}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800"
              >
                <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[#087443]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center gap-2.5 text-xs font-medium text-[#52525B]">
            <span className="inline-flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-[#087443]" />
              <span className="h-2 w-2 rounded-full bg-[#0284C7]" />
              <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
            </span>
            <span>BPSDM Provinsi Jawa Barat</span>
          </div>
        </div>
      </div>
    </div>
  );
}
