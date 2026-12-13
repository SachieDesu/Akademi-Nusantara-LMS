import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { INITIAL_SEED_DATA } from '../data/seedData';
import {
  ActivityActionType,
  Assignment,
  Classroom,
  Course,
  LMSState,
  Material,
  Quiz,
  Role,
  ToastMessage,
  User,
} from '../types/lms';
import { generateClassCode, generateId } from '../utils/lmsHelpers';

const STORAGE_KEY = 'akademi_nusantara_lms_state_v1';
const SESSION_KEY = 'akademi_nusantara_lms_user_v1';

interface LMSContextValue {
  state: LMSState;
  currentUser: User | null;
  toasts: ToastMessage[];
  addToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  quickLogin: (role: Role) => void;
  logout: () => void;
  resetDemoData: () => void;

  // Admin: Users
  createUser: (data: Omit<User, 'id' | 'createdAt'>, enrolledClassIds?: string[]) => void;
  updateUser: (id: string, data: Partial<Omit<User, 'id' | 'createdAt'>>, enrolledClassIds?: string[]) => void;
  deleteUser: (id: string) => void;
  toggleUserStatus: (id: string) => void;

  // Admin: Courses
  createCourse: (data: Omit<Course, 'id' | 'createdAt'>) => void;
  updateCourse: (id: string, data: Partial<Omit<Course, 'id' | 'createdAt'>>) => void;
  deleteCourse: (id: string) => void;

  // Admin & Dosen: Classes
  createClass: (data: Omit<Classroom, 'id' | 'createdAt' | 'studentIds' | 'code'> & { code?: string }) => Classroom;
  updateClass: (id: string, data: Partial<Omit<Classroom, 'id' | 'createdAt'>>) => void;
  deleteClass: (id: string) => void;

  // Dosen: Materials
  createMaterial: (data: Omit<Material, 'id' | 'createdAt' | 'createdBy' | 'order'>) => void;
  updateMaterial: (id: string, data: Partial<Omit<Material, 'id' | 'createdAt' | 'createdBy'>>) => void;
  deleteMaterial: (id: string) => void;

  // Dosen: Assignments
  createAssignment: (data: Omit<Assignment, 'id' | 'createdAt' | 'createdBy'>) => void;
  updateAssignment: (id: string, data: Partial<Omit<Assignment, 'id' | 'createdAt' | 'createdBy'>>) => void;
  deleteAssignment: (id: string) => void;
  gradeSubmission: (submissionId: string, score: number, feedback: string) => void;

  // Dosen: Quizzes
  createQuiz: (data: Omit<Quiz, 'id' | 'createdAt' | 'createdBy'>) => void;
  updateQuiz: (id: string, data: Partial<Omit<Quiz, 'id' | 'createdAt' | 'createdBy'>>) => void;
  deleteQuiz: (id: string) => void;

  // Mahasiswa: Learning Actions
  joinClassByCode: (code: string) => { ok: boolean; message: string; classId?: string };
  joinClassById: (classId: string) => { ok: boolean; message: string };
  toggleMaterialComplete: (materialId: string, classId: string) => void;
  submitAssignment: (data: {
    assignmentId: string;
    classId: string;
    textAnswer: string;
    fileName?: string;
    fileSize?: string;
  }) => void;
  submitQuizAttempt: (data: {
    quizId: string;
    classId: string;
    answers: number[];
    durationSeconds: number;
  }) => { score: number; correctCount: number; totalQuestions: number };
}

const LMSContext = createContext<LMSContextValue | null>(null);

function loadInitialState(): LMSState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SEED_DATA;
    const parsed = JSON.parse(raw) as LMSState;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.classes)) {
      return INITIAL_SEED_DATA;
    }
    return parsed;
  } catch {
    return INITIAL_SEED_DATA;
  }
}

export function LMSProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LMSState>(loadInitialState);
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const currentUser = state.users.find((u) => u.id === currentUserId) || null;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    try {
      if (currentUserId) {
        localStorage.setItem(SESSION_KEY, currentUserId);
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore
    }
  }, [currentUserId]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const appendLog = useCallback(
    (
      prev: LMSState,
      actor: User | null,
      actionType: ActivityActionType,
      description: string,
      targetName?: string
    ): LMSState['activityLogs'] => {
      if (!actor) return prev.activityLogs;
      const entry = {
        id: generateId('log'),
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        actionType,
        description,
        targetName,
        timestamp: new Date().toISOString(),
      };
      return [entry, ...prev.activityLogs].slice(0, 150);
    },
    []
  );

  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      const user = state.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user) {
        return { ok: false, error: 'Email tidak ditemukan dalam sistem.' };
      }
      if (user.password !== password) {
        return { ok: false, error: 'Kata sandi tidak sesuai.' };
      }
      if (user.status !== 'aktif') {
        return { ok: false, error: 'Akun Anda berstatus nonaktif. Hubungi Administrator.' };
      }
      setCurrentUserId(user.id);
      setState((prev) => ({
        ...prev,
        activityLogs: appendLog(prev, user, 'login', 'Masuk ke portal Akademi Nusantara', 'Autentikasi'),
      }));
      addToast(`Selamat datang, ${user.name}`, 'success');
      return { ok: true };
    },
    [state.users, appendLog, addToast]
  );

  const quickLogin = useCallback(
    (role: Role) => {
      const user =
        state.users.find((u) => u.role === role && u.status === 'aktif') ||
        state.users.find((u) => u.role === role);
      if (!user) {
        addToast('Akun demo untuk peran tersebut tidak tersedia.', 'error');
        return;
      }
      setCurrentUserId(user.id);
      setState((prev) => ({
        ...prev,
        activityLogs: appendLog(prev, user, 'login', 'Masuk melalui Quick Demo Login', 'Autentikasi'),
      }));
      addToast(`Masuk sebagai ${user.name}`, 'success');
    },
    [state.users, appendLog, addToast]
  );

  const logout = useCallback(() => {
    if (currentUser) {
      setState((prev) => ({
        ...prev,
        activityLogs: appendLog(prev, currentUser, 'login', 'Keluar dari sesi sistem', 'Autentikasi'),
      }));
    }
    setCurrentUserId(null);
    addToast('Anda telah keluar dari sistem.', 'info');
  }, [currentUser, appendLog, addToast]);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_SEED_DATA);
    addToast('Data demo berhasil dikembalikan ke kondisi awal.', 'info');
  }, [addToast]);

  // Admin: Users
  const createUser = useCallback(
    (data: Omit<User, 'id' | 'createdAt'>, enrolledClassIds?: string[]) => {
      const newUser: User = {
        ...data,
        id: generateId(data.role === 'dosen' ? 'usr-dosen' : data.role === 'mahasiswa' ? 'usr-mhs' : 'usr'),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => {
        const updatedClasses =
          data.role === 'mahasiswa' && enrolledClassIds
            ? prev.classes.map((cls) =>
                enrolledClassIds.includes(cls.id)
                  ? { ...cls, studentIds: Array.from(new Set([...cls.studentIds, newUser.id])) }
                  : cls
              )
            : prev.classes;
        return {
          ...prev,
          users: [newUser, ...prev.users],
          classes: updatedClasses,
          activityLogs: appendLog(
            prev,
            currentUser,
            'sistem',
            `Menambahkan akun ${data.role} baru: ${newUser.name}`,
            newUser.name
          ),
        };
      });
      addToast(`Akun ${newUser.name} berhasil ditambahkan.`);
    },
    [currentUser, appendLog, addToast]
  );

  const updateUser = useCallback(
    (id: string, data: Partial<Omit<User, 'id' | 'createdAt'>>, enrolledClassIds?: string[]) => {
      setState((prev) => {
        const target = prev.users.find((u) => u.id === id);
        const updatedUsers = prev.users.map((u) => (u.id === id ? { ...u, ...data } : u));
        const updatedClasses =
          enrolledClassIds !== undefined
            ? prev.classes.map((cls) => {
                const shouldEnroll = enrolledClassIds.includes(cls.id);
                const isEnrolled = cls.studentIds.includes(id);
                if (shouldEnroll && !isEnrolled) {
                  return { ...cls, studentIds: [...cls.studentIds, id] };
                }
                if (!shouldEnroll && isEnrolled) {
                  return { ...cls, studentIds: cls.studentIds.filter((sid) => sid !== id) };
                }
                return cls;
              })
            : prev.classes;
        return {
          ...prev,
          users: updatedUsers,
          classes: updatedClasses,
          activityLogs: appendLog(
            prev,
            currentUser,
            'sistem',
            `Memperbarui data pengguna: ${data.name || target?.name || id}`,
            data.name || target?.name
          ),
        };
      });
      addToast('Perubahan data pengguna berhasil disimpan.');
    },
    [currentUser, appendLog, addToast]
  );

  const deleteUser = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.users.find((u) => u.id === id);
        return {
          ...prev,
          users: prev.users.filter((u) => u.id !== id),
          classes: prev.classes.map((c) => ({
            ...c,
            studentIds: c.studentIds.filter((sid) => sid !== id),
          })),
          submissions: prev.submissions.filter((s) => s.studentId !== id),
          quizAttempts: prev.quizAttempts.filter((a) => a.studentId !== id),
          materialProgress: prev.materialProgress.filter((p) => p.studentId !== id),
          activityLogs: appendLog(
            prev,
            currentUser,
            'sistem',
            `Menghapus akun pengguna: ${target?.name || id}`,
            target?.name
          ),
        };
      });
      addToast('Pengguna berhasil dihapus.', 'info');
    },
    [currentUser, appendLog, addToast]
  );

  const toggleUserStatus = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.users.find((u) => u.id === id);
        if (!target) return prev;
        const nextStatus = target.status === 'aktif' ? 'nonaktif' : 'aktif';
        return {
          ...prev,
          users: prev.users.map((u) => (u.id === id ? { ...u, status: nextStatus } : u)),
          activityLogs: appendLog(
            prev,
            currentUser,
            'sistem',
            `Mengubah status ${target.name} menjadi ${nextStatus}`,
            target.name
          ),
        };
      });
      addToast('Status pengguna diperbarui.');
    },
    [currentUser, appendLog, addToast]
  );

  // Admin: Courses
  const createCourse = useCallback(
    (data: Omit<Course, 'id' | 'createdAt'>) => {
      const newCourse: Course = {
        ...data,
        id: generateId('crs'),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        courses: [newCourse, ...prev.courses],
        activityLogs: appendLog(
          prev,
          currentUser,
          'sistem',
          `Menambahkan mata kuliah baru: ${newCourse.code} — ${newCourse.name}`,
          newCourse.name
        ),
      }));
      addToast(`Mata kuliah ${newCourse.name} berhasil ditambahkan.`);
    },
    [currentUser, appendLog, addToast]
  );

  const updateCourse = useCallback(
    (id: string, data: Partial<Omit<Course, 'id' | 'createdAt'>>) => {
      setState((prev) => {
        const target = prev.courses.find((c) => c.id === id);
        return {
          ...prev,
          courses: prev.courses.map((c) => (c.id === id ? { ...c, ...data } : c)),
          activityLogs: appendLog(
            prev,
            currentUser,
            'sistem',
            `Memperbarui mata kuliah: ${data.name || target?.name || id}`,
            data.name || target?.name
          ),
        };
      });
      addToast('Data mata kuliah berhasil diperbarui.');
    },
    [currentUser, appendLog, addToast]
  );

  const deleteCourse = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.courses.find((c) => c.id === id);
        const classIdsToRemove = prev.classes.filter((c) => c.courseId === id).map((c) => c.id);
        return {
          ...prev,
          courses: prev.courses.filter((c) => c.id !== id),
          classes: prev.classes.filter((c) => c.courseId !== id),
          materials: prev.materials.filter((m) => !classIdsToRemove.includes(m.classId)),
          assignments: prev.assignments.filter((a) => !classIdsToRemove.includes(a.classId)),
          quizzes: prev.quizzes.filter((q) => !classIdsToRemove.includes(q.classId)),
          activityLogs: appendLog(
            prev,
            currentUser,
            'sistem',
            `Menghapus mata kuliah: ${target?.name || id}`,
            target?.name
          ),
        };
      });
      addToast('Mata kuliah berhasil dihapus.', 'info');
    },
    [currentUser, appendLog, addToast]
  );

  // Admin & Dosen: Classes
  const createClass = useCallback(
    (data: Omit<Classroom, 'id' | 'createdAt' | 'studentIds' | 'code'> & { code?: string }) => {
      const course = state.courses.find((c) => c.id === data.courseId);
      const newClass: Classroom = {
        ...data,
        id: generateId('cls'),
        code: (data.code && data.code.trim().toUpperCase()) || generateClassCode(course?.code || 'KLS'),
        studentIds: [],
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        classes: [newClass, ...prev.classes],
        activityLogs: appendLog(
          prev,
          currentUser,
          'kelas',
          `Membuat kelas baru "${newClass.name}" (Kode: ${newClass.code})`,
          newClass.name
        ),
      }));
      addToast(`Kelas "${newClass.name}" dibuat dengan kode ${newClass.code}.`);
      return newClass;
    },
    [state.courses, currentUser, appendLog, addToast]
  );

  const updateClass = useCallback(
    (id: string, data: Partial<Omit<Classroom, 'id' | 'createdAt'>>) => {
      setState((prev) => {
        const target = prev.classes.find((c) => c.id === id);
        return {
          ...prev,
          classes: prev.classes.map((c) => (c.id === id ? { ...c, ...data } : c)),
          activityLogs: appendLog(
            prev,
            currentUser,
            'kelas',
            `Memperbarui kelas "${data.name || target?.name || id}"`,
            data.name || target?.name
          ),
        };
      });
      addToast('Data kelas berhasil diperbarui.');
    },
    [currentUser, appendLog, addToast]
  );

  const deleteClass = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.classes.find((c) => c.id === id);
        return {
          ...prev,
          classes: prev.classes.filter((c) => c.id !== id),
          materials: prev.materials.filter((m) => m.classId !== id),
          materialProgress: prev.materialProgress.filter((p) => p.classId !== id),
          assignments: prev.assignments.filter((a) => a.classId !== id),
          submissions: prev.submissions.filter((s) => s.classId !== id),
          quizzes: prev.quizzes.filter((q) => q.classId !== id),
          quizAttempts: prev.quizAttempts.filter((a) => a.classId !== id),
          activityLogs: appendLog(
            prev,
            currentUser,
            'kelas',
            `Menghapus kelas "${target?.name || id}"`,
            target?.name
          ),
        };
      });
      addToast('Kelas berhasil dihapus.', 'info');
    },
    [currentUser, appendLog, addToast]
  );

  // Dosen: Materials
  const createMaterial = useCallback(
    (data: Omit<Material, 'id' | 'createdAt' | 'createdBy' | 'order'>) => {
      setState((prev) => {
        const cls = prev.classes.find((c) => c.id === data.classId);
        const existingCount = prev.materials.filter((m) => m.classId === data.classId).length;
        const newMat: Material = {
          ...data,
          id: generateId('mat'),
          order: existingCount + 1,
          createdAt: new Date().toISOString(),
          createdBy: currentUser?.id || 'usr-dosen-1',
        };
        return {
          ...prev,
          materials: [...prev.materials, newMat],
          activityLogs: appendLog(
            prev,
            currentUser,
            'materi',
            `Mengunggah materi baru "${newMat.title}"`,
            cls?.name
          ),
        };
      });
      addToast('Materi pembelajaran berhasil dipublikasikan.');
    },
    [currentUser, appendLog, addToast]
  );

  const updateMaterial = useCallback(
    (id: string, data: Partial<Omit<Material, 'id' | 'createdAt' | 'createdBy'>>) => {
      setState((prev) => {
        const target = prev.materials.find((m) => m.id === id);
        const cls = prev.classes.find((c) => c.id === target?.classId);
        return {
          ...prev,
          materials: prev.materials.map((m) => (m.id === id ? { ...m, ...data } : m)),
          activityLogs: appendLog(
            prev,
            currentUser,
            'materi',
            `Memperbarui materi "${data.title || target?.title || id}"`,
            cls?.name
          ),
        };
      });
      addToast('Materi berhasil diperbarui.');
    },
    [currentUser, appendLog, addToast]
  );

  const deleteMaterial = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.materials.find((m) => m.id === id);
        const cls = prev.classes.find((c) => c.id === target?.classId);
        return {
          ...prev,
          materials: prev.materials.filter((m) => m.id !== id),
          materialProgress: prev.materialProgress.filter((p) => p.materialId !== id),
          activityLogs: appendLog(
            prev,
            currentUser,
            'materi',
            `Menghapus materi "${target?.title || id}"`,
            cls?.name
          ),
        };
      });
      addToast('Materi telah dihapus.', 'info');
    },
    [currentUser, appendLog, addToast]
  );

  // Dosen: Assignments
  const createAssignment = useCallback(
    (data: Omit<Assignment, 'id' | 'createdAt' | 'createdBy'>) => {
      setState((prev) => {
        const cls = prev.classes.find((c) => c.id === data.classId);
        const newAsg: Assignment = {
          ...data,
          id: generateId('asg'),
          createdAt: new Date().toISOString(),
          createdBy: currentUser?.id || 'usr-dosen-1',
        };
        return {
          ...prev,
          assignments: [newAsg, ...prev.assignments],
          activityLogs: appendLog(
            prev,
            currentUser,
            'tugas',
            `Membuat tugas baru "${newAsg.title}"`,
            cls?.name
          ),
        };
      });
      addToast('Tugas baru berhasil diterbitkan ke kelas.');
    },
    [currentUser, appendLog, addToast]
  );

  const updateAssignment = useCallback(
    (id: string, data: Partial<Omit<Assignment, 'id' | 'createdAt' | 'createdBy'>>) => {
      setState((prev) => {
        const target = prev.assignments.find((a) => a.id === id);
        const cls = prev.classes.find((c) => c.id === target?.classId);
        return {
          ...prev,
          assignments: prev.assignments.map((a) => (a.id === id ? { ...a, ...data } : a)),
          activityLogs: appendLog(
            prev,
            currentUser,
            'tugas',
            `Memperbarui tugas "${data.title || target?.title || id}"`,
            cls?.name
          ),
        };
      });
      addToast('Tugas berhasil diperbarui.');
    },
    [currentUser, appendLog, addToast]
  );

  const deleteAssignment = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.assignments.find((a) => a.id === id);
        const cls = prev.classes.find((c) => c.id === target?.classId);
        return {
          ...prev,
          assignments: prev.assignments.filter((a) => a.id !== id),
          submissions: prev.submissions.filter((s) => s.assignmentId !== id),
          activityLogs: appendLog(
            prev,
            currentUser,
            'tugas',
            `Menghapus tugas "${target?.title || id}"`,
            cls?.name
          ),
        };
      });
      addToast('Tugas telah dihapus.', 'info');
    },
    [currentUser, appendLog, addToast]
  );

  const gradeSubmission = useCallback(
    (submissionId: string, score: number, feedback: string) => {
      const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
      setState((prev) => {
        const sub = prev.submissions.find((s) => s.id === submissionId);
        if (!sub) return prev;
        const student = prev.users.find((u) => u.id === sub.studentId);
        const assignment = prev.assignments.find((a) => a.id === sub.assignmentId);
        const cls = prev.classes.find((c) => c.id === sub.classId);
        return {
          ...prev,
          submissions: prev.submissions.map((s) =>
            s.id === submissionId
              ? {
                  ...s,
                  score: clampedScore,
                  feedback: feedback.trim(),
                  gradedAt: new Date().toISOString(),
                  gradedBy: currentUser?.id,
                }
              : s
          ),
          activityLogs: appendLog(
            prev,
            currentUser,
            'nilai',
            `Memberikan nilai ${clampedScore} untuk ${student?.name || 'Mahasiswa'} pada "${assignment?.title || 'Tugas'}"`,
            cls?.name
          ),
        };
      });
      addToast('Nilai dan catatan umpan balik berhasil disimpan.');
    },
    [currentUser, appendLog, addToast]
  );

  // Dosen: Quizzes
  const createQuiz = useCallback(
    (data: Omit<Quiz, 'id' | 'createdAt' | 'createdBy'>) => {
      setState((prev) => {
        const cls = prev.classes.find((c) => c.id === data.classId);
        const newQuiz: Quiz = {
          ...data,
          id: generateId('qz'),
          createdAt: new Date().toISOString(),
          createdBy: currentUser?.id || 'usr-dosen-1',
        };
        return {
          ...prev,
          quizzes: [newQuiz, ...prev.quizzes],
          activityLogs: appendLog(
            prev,
            currentUser,
            'kuis',
            `Menerbitkan kuis "${newQuiz.title}" (${newQuiz.questions.length} soal)`,
            cls?.name
          ),
        };
      });
      addToast('Kuis baru berhasil diterbitkan.');
    },
    [currentUser, appendLog, addToast]
  );

  const updateQuiz = useCallback(
    (id: string, data: Partial<Omit<Quiz, 'id' | 'createdAt' | 'createdBy'>>) => {
      setState((prev) => {
        const target = prev.quizzes.find((q) => q.id === id);
        const cls = prev.classes.find((c) => c.id === target?.classId);
        return {
          ...prev,
          quizzes: prev.quizzes.map((q) => (q.id === id ? { ...q, ...data } : q)),
          activityLogs: appendLog(
            prev,
            currentUser,
            'kuis',
            `Memperbarui kuis "${data.title || target?.title || id}"`,
            cls?.name
          ),
        };
      });
      addToast('Kuis berhasil diperbarui.');
    },
    [currentUser, appendLog, addToast]
  );

  const deleteQuiz = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.quizzes.find((q) => q.id === id);
        const cls = prev.classes.find((c) => c.id === target?.classId);
        return {
          ...prev,
          quizzes: prev.quizzes.filter((q) => q.id !== id),
          quizAttempts: prev.quizAttempts.filter((a) => a.quizId !== id),
          activityLogs: appendLog(
            prev,
            currentUser,
            'kuis',
            `Menghapus kuis "${target?.title || id}"`,
            cls?.name
          ),
        };
      });
      addToast('Kuis berhasil dihapus.', 'info');
    },
    [currentUser, appendLog, addToast]
  );

  // Mahasiswa: Learning Actions
  const joinClassByCode = useCallback(
    (code: string) => {
      if (!currentUser) return { ok: false, message: 'Sesi pengguna tidak ditemukan.' };
      const normalized = code.trim().toUpperCase();
      const targetClass = state.classes.find((c) => c.code.toUpperCase() === normalized);
      if (!targetClass) {
        addToast('Kode kelas tidak ditemukan. Periksa kembali kode dari dosen.', 'error');
        return { ok: false, message: 'Kode kelas tidak ditemukan.' };
      }
      if (targetClass.studentIds.includes(currentUser.id)) {
        addToast('Anda sudah terdaftar di kelas tersebut.', 'info');
        return { ok: false, message: 'Anda sudah bergabung di kelas ini.' };
      }
      if (targetClass.studentIds.length >= targetClass.maxStudents) {
        addToast('Kapasitas peserta kelas sudah penuh.', 'error');
        return { ok: false, message: 'Kuota kelas penuh.' };
      }
      setState((prev) => ({
        ...prev,
        classes: prev.classes.map((c) =>
          c.id === targetClass.id ? { ...c, studentIds: [...c.studentIds, currentUser.id] } : c
        ),
        activityLogs: appendLog(
          prev,
          currentUser,
          'kelas',
          `Bergabung ke kelas "${targetClass.name}" menggunakan kode ${targetClass.code}`,
          targetClass.name
        ),
      }));
      addToast(`Berhasil bergabung ke kelas "${targetClass.name}".`);
      return { ok: true, message: 'Berhasil bergabung ke kelas.', classId: targetClass.id };
    },
    [currentUser, state.classes, appendLog, addToast]
  );

  const joinClassById = useCallback(
    (classId: string) => {
      if (!currentUser) return { ok: false, message: 'Sesi pengguna tidak ditemukan.' };
      const targetClass = state.classes.find((c) => c.id === classId);
      if (!targetClass) return { ok: false, message: 'Kelas tidak ditemukan.' };
      if (targetClass.studentIds.includes(currentUser.id)) {
        addToast('Anda sudah terdaftar di kelas ini.', 'info');
        return { ok: false, message: 'Sudah terdaftar.' };
      }
      if (targetClass.studentIds.length >= targetClass.maxStudents) {
        addToast('Kuota peserta kelas telah penuh.', 'error');
        return { ok: false, message: 'Kuota penuh.' };
      }
      setState((prev) => ({
        ...prev,
        classes: prev.classes.map((c) =>
          c.id === classId ? { ...c, studentIds: [...c.studentIds, currentUser.id] } : c
        ),
        activityLogs: appendLog(
          prev,
          currentUser,
          'kelas',
          `Mendaftar ke kelas "${targetClass.name}" melalui katalog`,
          targetClass.name
        ),
      }));
      addToast(`Berhasil bergabung ke kelas "${targetClass.name}".`);
      return { ok: true, message: 'Berhasil bergabung.' };
    },
    [currentUser, state.classes, appendLog, addToast]
  );

  const toggleMaterialComplete = useCallback(
    (materialId: string, classId: string) => {
      if (!currentUser) return;
      let becameCompleted = false;
      setState((prev) => {
        const existing = prev.materialProgress.find(
          (p) => p.materialId === materialId && p.studentId === currentUser.id
        );
        const mat = prev.materials.find((m) => m.id === materialId);
        const cls = prev.classes.find((c) => c.id === classId);
        if (existing) {
          becameCompleted = false;
          return {
            ...prev,
            materialProgress: prev.materialProgress.filter((p) => p.id !== existing.id),
          };
        }
        becameCompleted = true;
        return {
          ...prev,
          materialProgress: [
            ...prev.materialProgress,
            {
              id: generateId('mp'),
              materialId,
              classId,
              studentId: currentUser.id,
              completedAt: new Date().toISOString(),
            },
          ],
          activityLogs: appendLog(
            prev,
            currentUser,
            'materi',
            `Menyelesaikan modul "${mat?.title || 'Materi'}"`,
            cls?.name
          ),
        };
      });
      addToast(
        becameCompleted ? 'Materi ditandai selesai dipelajari.' : 'Status selesai materi dibatalkan.',
        becameCompleted ? 'success' : 'info'
      );
    },
    [currentUser, appendLog, addToast]
  );

  const submitAssignment = useCallback(
    (data: {
      assignmentId: string;
      classId: string;
      textAnswer: string;
      fileName?: string;
      fileSize?: string;
    }) => {
      if (!currentUser) return;
      setState((prev) => {
        const existing = prev.submissions.find(
          (s) => s.assignmentId === data.assignmentId && s.studentId === currentUser.id
        );
        const asg = prev.assignments.find((a) => a.id === data.assignmentId);
        const cls = prev.classes.find((c) => c.id === data.classId);

        const updatedSubmissions = existing
          ? prev.submissions.map((s) =>
              s.id === existing.id
                ? {
                    ...s,
                    textAnswer: data.textAnswer,
                    fileName: data.fileName || s.fileName,
                    fileSize: data.fileSize || s.fileSize,
                    submittedAt: new Date().toISOString(),
                  }
                : s
            )
          : [
              {
                id: generateId('sub'),
                assignmentId: data.assignmentId,
                classId: data.classId,
                studentId: currentUser.id,
                textAnswer: data.textAnswer,
                fileName: data.fileName,
                fileSize: data.fileSize,
                submittedAt: new Date().toISOString(),
              },
              ...prev.submissions,
            ];

        return {
          ...prev,
          submissions: updatedSubmissions,
          activityLogs: appendLog(
            prev,
            currentUser,
            'tugas',
            `${existing ? 'Memperbarui pengumpulan' : 'Mengumpulkan'} tugas "${asg?.title || 'Tugas'}"`,
            cls?.name
          ),
        };
      });
      addToast('Tugas berhasil dikumpulkan dan menunggu penilaian dosen.');
    },
    [currentUser, appendLog, addToast]
  );

  const submitQuizAttempt = useCallback(
    (data: { quizId: string; classId: string; answers: number[]; durationSeconds: number }) => {
      const quiz = state.quizzes.find((q) => q.id === data.quizId);
      const totalQuestions = quiz?.questions.length || 0;
      let correctCount = 0;
      if (quiz) {
        quiz.questions.forEach((q, idx) => {
          if (data.answers[idx] === q.correctIndex) {
            correctCount += 1;
          }
        });
      }
      const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

      if (currentUser && quiz) {
        const cls = state.classes.find((c) => c.id === data.classId);
        const attempt = {
          id: generateId('qa'),
          quizId: data.quizId,
          classId: data.classId,
          studentId: currentUser.id,
          answers: data.answers,
          score,
          correctCount,
          totalQuestions,
          durationSeconds: data.durationSeconds,
          submittedAt: new Date().toISOString(),
        };
        setState((prev) => ({
          ...prev,
          quizAttempts: [attempt, ...prev.quizAttempts],
          activityLogs: appendLog(
            prev,
            currentUser,
            'kuis',
            `Menyelesaikan "${quiz.title}" dengan skor ${score} (${correctCount}/${totalQuestions} benar)`,
            cls?.name
          ),
        }));
        addToast(`Kuis selesai dinilai otomatis. Skor Anda: ${score}/100`);
      }

      return { score, correctCount, totalQuestions };
    },
    [state.quizzes, state.classes, currentUser, appendLog, addToast]
  );

  return (
    <LMSContext.Provider
      value={{
        state,
        currentUser,
        toasts,
        addToast,
        dismissToast,
        login,
        quickLogin,
        logout,
        resetDemoData,
        createUser,
        updateUser,
        deleteUser,
        toggleUserStatus,
        createCourse,
        updateCourse,
        deleteCourse,
        createClass,
        updateClass,
        deleteClass,
        createMaterial,
        updateMaterial,
        deleteMaterial,
        createAssignment,
        updateAssignment,
        deleteAssignment,
        gradeSubmission,
        createQuiz,
        updateQuiz,
        deleteQuiz,
        joinClassByCode,
        joinClassById,
        toggleMaterialComplete,
        submitAssignment,
        submitQuizAttempt,
      }}
    >
      {children}
    </LMSContext.Provider>
  );
}

export function useLMS(): LMSContextValue {
  const ctx = useContext(LMSContext);
  if (!ctx) throw new Error('useLMS harus digunakan di dalam LMSProvider');
  return ctx;
}
