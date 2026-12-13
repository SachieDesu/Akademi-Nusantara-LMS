import { useEffect, useState } from 'react';
import { SidebarLayout } from './components/ui/SidebarLayout';
import { ToastContainer } from './components/ui/ToastContainer';
import { LMSProvider, useLMS } from './context/LMSContext';
import { LoginPage } from './pages/LoginPage';
import { AdminActivityPage } from './pages/admin/AdminActivityPage';
import { AdminClassesPage } from './pages/admin/AdminClassesPage';
import { AdminCoursesPage } from './pages/admin/AdminCoursesPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { DosenClassDetailPage } from './pages/dosen/DosenClassDetailPage';
import { DosenClassesPage } from './pages/dosen/DosenClassesPage';
import { DosenDashboard } from './pages/dosen/DosenDashboard';
import { DosenGradingPage } from './pages/dosen/DosenGradingPage';
import { MahasiswaClassesPage } from './pages/mahasiswa/MahasiswaClassesPage';
import { MahasiswaClassroomPage } from './pages/mahasiswa/MahasiswaClassroomPage';
import { MahasiswaDashboard } from './pages/mahasiswa/MahasiswaDashboard';
import { MahasiswaGradesPage } from './pages/mahasiswa/MahasiswaGradesPage';
import { PimpinanDashboard } from './pages/pimpinan/PimpinanDashboard';

function LMSWorkspace() {
  const { state, currentUser } = useLMS();
  const [activeNav, setActiveNav] = useState<string>('dashboard');
  const [selectedDosenClassId, setSelectedDosenClassId] = useState<string | null>(null);
  const [gradingInitialClassId, setGradingInitialClassId] = useState<string | undefined>(undefined);
  const [selectedStudentClassId, setSelectedStudentClassId] = useState<string | null>(null);
  const [studentClassTab, setStudentClassTab] = useState<'materi' | 'tugas' | 'kuis'>('materi');

  useEffect(() => {
    setActiveNav('dashboard');
    setSelectedDosenClassId(null);
    setGradingInitialClassId(undefined);
    setSelectedStudentClassId(null);
    setStudentClassTab('materi');
  }, [currentUser?.id]);

  if (!currentUser) {
    return <LoginPage />;
  }

  const handleSelectNav = (id: string) => {
    setActiveNav(id);
    if (id !== 'classes') {
      setSelectedDosenClassId(null);
      setSelectedStudentClassId(null);
    } else {
      setSelectedDosenClassId(null);
      setSelectedStudentClassId(null);
    }
    if (id !== 'grading') {
      setGradingInitialClassId(undefined);
    }
  };

  // Pending grading count for Dosen sidebar badge
  const pendingGradingCount =
    currentUser.role === 'dosen'
      ? state.submissions.filter((sub) => {
          const cls = state.classes.find((c) => c.id === sub.classId);
          return cls?.dosenId === currentUser.id && typeof sub.score !== 'number';
        }).length
      : 0;

  const getBreadcrumb = (): string => {
    if (currentUser.role === 'admin') {
      const map: Record<string, string> = {
        dashboard: 'Ringkasan Sistem',
        dosen: 'Manajemen Dosen',
        mahasiswa: 'Manajemen Mahasiswa',
        courses: 'Mata Kuliah',
        classes: 'Manajemen Kelas',
        activity: 'Monitoring Aktivitas',
      };
      return map[activeNav] || 'Dashboard';
    }
    if (currentUser.role === 'dosen') {
      if (activeNav === 'classes' && selectedDosenClassId) {
        const cls = state.classes.find((c) => c.id === selectedDosenClassId);
        return cls ? `Ruang Kelas · ${cls.code}` : 'Detail Kelas';
      }
      const map: Record<string, string> = {
        dashboard: 'Ringkasan Pengajaran',
        classes: 'Kelas & Materi',
        grading: 'Penilaian Tugas',
      };
      return map[activeNav] || 'Dashboard';
    }
    if (currentUser.role === 'mahasiswa') {
      if (activeNav === 'classes' && selectedStudentClassId) {
        const cls = state.classes.find((c) => c.id === selectedStudentClassId);
        return cls ? `Ruang Belajar · ${cls.code}` : 'Ruang Belajar';
      }
      const map: Record<string, string> = {
        dashboard: 'Ringkasan Belajar',
        classes: 'Kelas Saya',
        grades: 'Rekap Nilai',
      };
      return map[activeNav] || 'Dashboard';
    }
    return 'Laporan Pembelajaran';
  };

  const renderContent = () => {
    if (currentUser.role === 'admin') {
      switch (activeNav) {
        case 'dosen':
          return <AdminUsersPage key="dosen" targetRole="dosen" />;
        case 'mahasiswa':
          return <AdminUsersPage key="mahasiswa" targetRole="mahasiswa" />;
        case 'courses':
          return <AdminCoursesPage />;
        case 'classes':
          return <AdminClassesPage />;
        case 'activity':
          return <AdminActivityPage />;
        default:
          return <AdminDashboard onNavigate={handleSelectNav} />;
      }
    }

    if (currentUser.role === 'dosen') {
      if (activeNav === 'classes') {
        if (selectedDosenClassId) {
          return (
            <DosenClassDetailPage
              classId={selectedDosenClassId}
              onBack={() => setSelectedDosenClassId(null)}
              onGoToGrading={(cid) => {
                setGradingInitialClassId(cid);
                setActiveNav('grading');
              }}
            />
          );
        }
        return (
          <DosenClassesPage
            onOpenClass={(cid) => {
              setSelectedDosenClassId(cid);
            }}
          />
        );
      }
      if (activeNav === 'grading') {
        return (
          <DosenGradingPage
            key={gradingInitialClassId || 'all'}
            initialClassId={gradingInitialClassId}
          />
        );
      }
      return (
        <DosenDashboard
          onNavigate={handleSelectNav}
          onOpenClass={(cid) => {
            setSelectedDosenClassId(cid);
            setActiveNav('classes');
          }}
        />
      );
    }

    if (currentUser.role === 'mahasiswa') {
      if (activeNav === 'classes') {
        if (selectedStudentClassId) {
          return (
            <MahasiswaClassroomPage
              key={`${selectedStudentClassId}-${studentClassTab}`}
              classId={selectedStudentClassId}
              initialTab={studentClassTab}
              onBack={() => setSelectedStudentClassId(null)}
            />
          );
        }
        return (
          <MahasiswaClassesPage
            onOpenClass={(cid, tab = 'materi') => {
              setSelectedStudentClassId(cid);
              setStudentClassTab(tab);
            }}
          />
        );
      }
      if (activeNav === 'grades') {
        return <MahasiswaGradesPage />;
      }
      return (
        <MahasiswaDashboard
          onNavigate={handleSelectNav}
          onOpenClass={(cid, tab = 'materi') => {
            setSelectedStudentClassId(cid);
            setStudentClassTab(tab);
            setActiveNav('classes');
          }}
        />
      );
    }

    return <PimpinanDashboard />;
  };

  return (
    <SidebarLayout
      activeNav={activeNav}
      onSelectNav={handleSelectNav}
      breadcrumb={getBreadcrumb()}
      pendingGradingCount={pendingGradingCount}
    >
      {renderContent()}
    </SidebarLayout>
  );
}

export default function App() {
  return (
    <LMSProvider>
      <LMSWorkspace />
      <ToastContainer />
    </LMSProvider>
  );
}
