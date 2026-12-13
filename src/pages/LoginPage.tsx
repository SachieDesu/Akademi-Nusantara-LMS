import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  GraduationCap,
  Lock,
  Mail,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useLMS } from '../context/LMSContext';
import { COURSE_IMAGES } from '../data/seedData';
import { Role } from '../types/lms';

const DEMO_ROLES: {
  role: Role;
  title: string;
  actorName: string;
  email: string;
  password: string;
  summary: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    role: 'admin',
    title: 'Administrator',
    actorName: 'Budi Santoso, S.Kom.',
    email: 'admin@akademinusantara.ac.id',
    password: 'password123',
    summary: 'Kelola dosen, mahasiswa, mata kuliah, kelas & log aktivitas',
    icon: ShieldCheck,
  },
  {
    role: 'dosen',
    title: 'Dosen / Pengajar',
    actorName: 'Dr. Hendra Wijaya, M.Kom.',
    email: 'hendra.wijaya@akademinusantara.ac.id',
    password: 'password123',
    summary: 'Buat kelas, unggah materi & video, tugas, kuis & beri nilai',
    icon: GraduationCap,
  },
  {
    role: 'mahasiswa',
    title: 'Mahasiswa / Peserta',
    actorName: 'Andi Saputra (NIM 202401001)',
    email: 'andi.saputra@mhs.akademinusantara.ac.id',
    password: 'password123',
    summary: 'Gabung kelas via kode, tonton video, kumpul tugas & kuis',
    icon: Users,
  },
  {
    role: 'pimpinan',
    title: 'Pimpinan / Monitoring',
    actorName: 'Prof. Dr. Ir. Agus Setiawan',
    email: 'pimpinan@akademinusantara.ac.id',
    password: 'password123',
    summary: 'Pantau KPI akademik, grafik analitik & ekspor laporan CSV/Cetak',
    icon: BarChart3,
  },
];

export function LoginPage() {
  const { login, quickLogin } = useLMS();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Mohon masukkan email dan kata sandi Anda.');
      return;
    }
    const result = login(email, password);
    if (!result.ok && result.error) {
      setError(result.error);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 items-stretch bg-white">
      {/* Left Auth Column */}
      <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-between px-6 sm:px-12 lg:px-14 py-8 sm:py-10 overflow-y-auto">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              Akademi Nusantara
            </span>
          </div>

          <div className="mt-8 max-w-lg">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Masuk ke Portal Pembelajaran Terpadu
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Kelola perkuliahan, materi interaktif, penugasan, kuis otomatis, dan laporan mutu akademik dalam satu sistem yang saling terhubung.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 max-w-lg space-y-4">
            {error && (
              <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                Alamat Email Institusi
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@akademinusantara.ac.id"
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Masuk ke Portal</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Login */}
          <div className="mt-8 pt-7 border-t border-slate-200 max-w-lg">
            <div className="flex items-baseline justify-between gap-2 mb-3.5">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Quick Demo Login (1 Klik)
              </h2>
              <span className="text-xs text-slate-500 font-mono">Sandi default: password123</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DEMO_ROLES.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => quickLogin(item.role)}
                    className="group text-left p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-indigo-50/60 hover:border-indigo-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 group-hover:text-indigo-700">
                        <Icon className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>{item.title}</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-700 truncate">
                      {item.actorName}
                    </p>
                    <p className="mt-0.5 text-[11px] font-mono text-slate-500 truncate">
                      {item.email}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-500 leading-snug">
                      {item.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p className="mt-8 text-xs text-slate-400">
          Akademi Nusantara · Lembaga Kursus & Sertifikasi Mahasiswa · Data tersimpan otomatis secara lokal.
        </p>
      </div>

      {/* Right Editorial Visual Column */}
      <div className="hidden lg:block lg:col-span-6 xl:col-span-6 relative bg-slate-900 overflow-hidden">
        {!imgFailed ? (
          <img
            src={COURSE_IMAGES.loginHero}
            alt="Ruang belajar kolaboratif mahasiswa Akademi Nusantara"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-slate-950/15" />

        <div className="absolute inset-x-0 bottom-0 p-10 xl:p-12 text-white">
          <p className="text-xs font-medium text-indigo-200 tracking-wide">
            Lembaga Kursus Mahasiswa Terakreditasi · Semester Ganjil 2026/2027
          </p>
          <h2 className="mt-2 font-display text-2xl xl:text-3xl font-bold leading-tight [text-wrap:balance]">
            Ekosistem Belajar Sinkron antara Dosen, Mahasiswa, dan Penjaminan Mutu.
          </h2>
          <p className="mt-3 text-sm text-slate-200 max-w-xl leading-relaxed">
            Setiap materi yang diunggah dosen langsung tersedia di ruang kelas mahasiswa, setiap pengumpulan tugas dan hasil kuis otomatis tercatat pada dasbor pimpinan serta log aktivitas administrator.
          </p>

          <div className="mt-7 pt-6 border-t border-white/15 grid grid-cols-3 gap-6">
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-white">4 Peran</p>
              <p className="mt-0.5 text-xs text-slate-300">Kontrol akses terintegrasi</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-white">Auto-Grade</p>
              <p className="mt-0.5 text-xs text-slate-300">Kuis interaktif dengan timer</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-white">Real-Time</p>
              <p className="mt-0.5 text-xs text-slate-300">Sinkronisasi lintas aktor</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
