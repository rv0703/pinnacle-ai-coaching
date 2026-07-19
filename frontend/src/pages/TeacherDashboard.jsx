import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import {
  LogOut,
  BookOpen,
  FileText,
  Award,
  Plus,
  ChevronDown,
  GraduationCap,
  Layers,
  Calendar,
  Users,
  ChevronRight,
  ArrowLeft,
  ClipboardCheck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ThemeToggle from '../components/ThemeToggle';

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

// ── Reusable styled form field ─────────────────────────────────────────────
function Field({ label, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="glass-label">{label}</label>
      {children}
    </div>
  );
}

// ── Sidebar nav button ────────────────────────────────────────────────────
function NavBtn({ active, onClick, icon: Icon, label, color = 'primary' }) {
  const colorMap = {
    primary: 'bg-primary-500/15 text-primary-400 border-primary-500/30',
    purple: 'bg-purple-500/15  text-purple-400  border-purple-500/30',
    pink: 'bg-pink-500/15    text-pink-400    border-pink-500/30',
  };
  return (
    <button
      onClick={onClick}
      className={`nav-item ${active ? `nav-item-active ${colorMap[color]}` : ''}`}
    >
      <Icon className={`w-5 h-5 ${active ? '' : 'text-slate-500'}`} />
      {label}
    </button>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────
export default function TeacherDashboard() {
  const [activeTab, setActiveTab] = useState('exams');
  const [batches, setBatches] = useState([]);
  const [students, setStudents] = useState([]);
  const [exams, setExams] = useState([]);
  const [materials, setMaterials] = useState([]);

  const [examForm, setExamForm] = useState({ name: '', date: '', max_score: 100, batch_id: '' });
  const [gradeForm, setGradeForm] = useState({ exam_id: '', student_id: '', score: 0, remarks: '' });
  const [materialForm, setMaterialForm] = useState({ title: '', description: '', link: '', batch_id: '' });

  // for batch detail view
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [batchExams, setBatchExams] = useState([]);
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);

  const [toast, setToast] = useState(null);

  const navigate = useNavigate();

  useEffect(() => { fetchData(); }, []);

  const showToast = (msg, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchData = async () => {
    try {
      const batchesRes = await api.get('/batches/');
      setBatches(batchesRes.data);
    } catch (err) {
      if (err.response?.status === 401) navigate('/login');
    }
    try {
      const studentsRes = await api.get('/students/');
      setStudents(studentsRes.data);
    } catch (err) {
      if (err.response?.status === 401) navigate('/login');
    }
  };

  const loadBatchData = async (batchId) => {
    if (!batchId) return;
    try {
      const [examsRes, materialsRes] = await Promise.all([
        api.get(`/exams/batch/${batchId}`),
        api.get(`/materials/batch/${batchId}`),
      ]);
      setExams(examsRes.data);
      setMaterials(materialsRes.data);
    } catch (err) { console.error(err); }
  };

  const openBatchDetail = async (batch) => {
    setSelectedBatch(batch);
    try {
      const examsRes = await api.get(`/exams/batch/${batch.id}`);
      setBatchExams(examsRes.data);
    } catch { setBatchExams([]); }
  };

  const loadAttendance = async (batchId, date = attendanceDate) => {
    if (!batchId) return;
    try { setAttendanceRecords((await api.get(`/attendance/batch/${batchId}?date=${date}`)).data); }
    catch { setAttendanceRecords([]); }
  };

  const markStudentAttendance = async (studentId, status) => {
    try {
      await api.post('/attendance/', { student_id: studentId, date: attendanceDate, status });
      await loadAttendance(selectedBatch?.id);
      showToast(`${status} attendance saved.`);
    } catch { showToast('Failed to save attendance.', false); }
  };

  const createExam = async (e) => {
    e.preventDefault();
    try {
      await api.post('/exams/', examForm);
      setExamForm({ name: '', date: '', max_score: 100, batch_id: '' });
      showToast('Exam scheduled successfully!');
    } catch { showToast('Failed to create exam.', false); }
  };

  const createGrade = async (e) => {
    e.preventDefault();
    try {
      await api.post('/grades/', gradeForm);
      setGradeForm({ exam_id: '', student_id: '', score: 0, remarks: '' });
      showToast('Grade recorded!');
    } catch { showToast('Failed to record grade.', false); }
  };

  const createMaterial = async (e) => {
    e.preventDefault();
    try {
      await api.post('/materials/', materialForm);
      setMaterialForm({ title: '', description: '', link: '', batch_id: '' });
      showToast('Material shared with batch!');
    } catch { showToast('Failed to share material.', false); }
  };

  const tabs = [
    { id: 'attendance', label: 'Attendance', icon: ClipboardCheck, color: 'purple' },
    { id: 'batches', label: 'Batches', icon: Layers, color: 'teal' },
    { id: 'exams', label: 'Exams', icon: FileText, color: 'primary' },
    { id: 'grades', label: 'Grade Students', icon: Award, color: 'purple' },
    { id: 'materials', label: 'Study Materials', icon: BookOpen, color: 'pink' },
  ];

  const colorMap = {
    teal: { nav: 'bg-teal-500/15 text-teal-400 border-teal-500/30', card: 'bg-teal-500/10 border-teal-500/20', text: 'text-teal-400' },
    primary: { nav: 'bg-primary-500/15 text-primary-400 border-primary-500/30', card: 'bg-primary-500/10 border-primary-500/20', text: 'text-primary-400' },
    purple: { nav: 'bg-purple-500/15 text-purple-400 border-purple-500/30', card: 'bg-purple-500/10 border-purple-500/20', text: 'text-purple-400' },
    pink: { nav: 'bg-pink-500/15 text-pink-400 border-pink-500/30', card: 'bg-pink-500/10 border-pink-500/20', text: 'text-pink-400' },
  };

  const tabTitle = tabs.find(t => t.id === activeTab);

  return (
    <div className="flex h-screen bg-[#0b1120] text-slate-200 overflow-hidden">

      {/* ── Sidebar ── */}
      <motion.aside
        initial={{ x: -220 }}
        animate={{ x: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 28 }}
        className="w-64 glass border-r border-slate-700/50 flex flex-col relative z-20"
      >
        {/* Logo */}
        <div className="p-7 border-b border-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-violet-500 flex items-center justify-center shadow-lg">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white tracking-tight leading-none">Pinnacle AI</h1>
              <p className="text-[11px] text-slate-500 uppercase tracking-widest mt-0.5">Teacher Portal</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1 mt-2">
          {tabs.map(t => (
            <NavBtn
              key={t.id}
              active={activeTab === t.id}
              onClick={() => { setActiveTab(t.id); setSelectedBatch(null); }}
              icon={t.icon}
              label={t.label}
              color={t.color}
            />
          ))}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-slate-800/60">
          <button
            onClick={() => { localStorage.removeItem('token'); navigate('/login'); }}
            className="btn-danger w-full"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </motion.aside>

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Top header */}
        <header className="h-16 px-8 flex items-center justify-between border-b border-slate-800/70 bg-slate-900/30 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-3">
            {tabTitle && <tabTitle.icon className="w-5 h-5 text-primary-400" />}
            <h2 className="text-lg font-semibold text-white capitalize">
              {tabTitle?.label}
            </h2>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-medium text-emerald-400">Live</span>
          </div>
          <ThemeToggle />
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto custom-scrollbar p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              variants={stagger}
              initial="hidden"
              animate="show"
              className="max-w-3xl mx-auto space-y-6"
            >

              {/* ── Batches tab ── */}
              {activeTab === 'attendance' && (
                <motion.div variants={fadeUp} className="space-y-6">
                  <div><h2 className="section-title">Attendance</h2><p className="section-subtitle">Record daily attendance for any batch.</p></div>
                  <div className="glass-card p-6 space-y-4">
                    <Field label="Batch">
                      <select className="glass-select" value={selectedBatch?.id || ''} onChange={e => { const b = batches.find(x => x.id === Number(e.target.value)); setSelectedBatch(b || null); loadAttendance(e.target.value); }}>
                        <option value="">Select a batch</option>{batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                    </Field>
                    <Field label="Date"><input type="date" className="glass-input" value={attendanceDate} onChange={e => { setAttendanceDate(e.target.value); loadAttendance(selectedBatch?.id, e.target.value); }} /></Field>
                  </div>
                  {selectedBatch ? <div className="glass-card overflow-hidden">
                    {students.filter(s => s.batch_id === selectedBatch.id).map(student => {
                      const record = attendanceRecords.find(a => a.student_id === student.id);
                      return <div key={student.id} className="px-6 py-4 border-b border-slate-700/50 flex items-center justify-between"><div><p className="font-medium text-white">{student.name}</p><p className="text-xs text-slate-400">{student.email}</p></div><div className="flex items-center gap-2"><span className={record?.status === 'Present' ? 'badge-green' : record?.status === 'Absent' ? 'badge-red' : 'text-xs text-slate-500'}>{record?.status || 'Not marked'}</span><button className="btn-primary text-xs px-3 py-1.5" onClick={() => markStudentAttendance(student.id, 'Present')}>Present</button><button className="btn-secondary text-xs px-3 py-1.5" onClick={() => markStudentAttendance(student.id, 'Absent')}>Absent</button></div></div>;
                    })}
                    {students.filter(s => s.batch_id === selectedBatch.id).length === 0 && <div className="p-10 text-center text-slate-500">No students assigned to this batch.</div>}
                  </div> : <div className="glass-card p-10 text-center text-slate-500">Select a batch to start marking attendance.</div>}
                </motion.div>
              )}

              {/* ── Batches tab ── */}
              {activeTab === 'batches' && !selectedBatch && (
                <motion.div variants={fadeUp}>
                  <div className="mb-6">
                    <h2 className="section-title">All Batches</h2>
                    <p className="section-subtitle">Click a batch to view enrolled students and exams.</p>
                  </div>

                  {batches.length === 0 ? (
                    <div className="glass-card p-16 text-center">
                      <Layers className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                      <p className="text-slate-400 text-lg font-medium">No batches yet</p>
                      <p className="text-slate-500 text-sm mt-1">Ask your admin to create batches first.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {batches.map((batch, idx) => {
                        const batchStudents = students.filter(s => s.batch_id === batch.id);
                        return (
                          <motion.button
                            key={batch.id}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.07 }}
                            onClick={() => openBatchDetail(batch)}
                            className="glass-card-hover p-6 text-left flex items-center justify-between group w-full"
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
                                <Layers className="w-6 h-6 text-teal-400" />
                              </div>
                              <div>
                                <h4 className="text-base font-bold text-white">{batch.name}</h4>
                                <p className="text-sm text-slate-400 mt-0.5 flex items-center gap-1.5">
                                  <Calendar className="w-3.5 h-3.5" /> {batch.schedule}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-6">
                              <div className="text-center">
                                <p className="text-xl font-bold text-teal-400">{batchStudents.length}</p>
                                <p className="text-xs text-slate-500">Students</p>
                              </div>
                              <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-white group-hover:translate-x-1 transition-all" />
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}

              {/* ── Batch detail view ── */}
              {activeTab === 'batches' && selectedBatch && (
                <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
                  {/* Back button */}
                  <motion.button
                    variants={fadeUp}
                    onClick={() => setSelectedBatch(null)}
                    className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to All Batches
                  </motion.button>

                  {/* Batch header card */}
                  <motion.div variants={fadeUp} className="glass-card p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
                        <Layers className="w-7 h-7 text-teal-400" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-white">{selectedBatch.name}</h2>
                        <p className="text-slate-400 flex items-center gap-2 mt-1">
                          <Calendar className="w-4 h-4" /> {selectedBatch.schedule}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-6">
                      <div className="p-4 bg-slate-800/60 rounded-xl border border-slate-700/40 text-center">
                        <p className="text-2xl font-bold text-teal-400">{students.filter(s => s.batch_id === selectedBatch.id).length}</p>
                        <p className="text-sm text-slate-400 mt-1">Enrolled Students</p>
                      </div>
                      <div className="p-4 bg-slate-800/60 rounded-xl border border-slate-700/40 text-center">
                        <p className="text-2xl font-bold text-primary-400">{batchExams.length}</p>
                        <p className="text-sm text-slate-400 mt-1">Scheduled Exams</p>
                      </div>
                    </div>
                  </motion.div>

                  {/* Students roster */}
                  <motion.div variants={fadeUp} className="glass-card overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-700/50 flex items-center gap-2">
                      <Users className="w-4 h-4 text-primary-400" />
                      <h3 className="font-semibold text-white">Enrolled Students</h3>
                    </div>
                    {students.filter(s => s.batch_id === selectedBatch.id).length === 0 ? (
                      <div className="p-10 text-center text-slate-500">No students assigned to this batch yet.</div>
                    ) : (
                      <div className="divide-y divide-slate-700/50">
                        {students.filter(s => s.batch_id === selectedBatch.id).map((s, idx) => (
                          <motion.div
                            key={s.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className="px-6 py-4 flex items-center gap-3"
                          >
                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500 to-violet-500 flex items-center justify-center text-white font-bold text-sm">
                              {s.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-medium text-white">{s.name}</p>
                              <p className="text-xs text-slate-400">{s.email}</p>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </motion.div>

                  {/* Exams list */}
                  <motion.div variants={fadeUp} className="glass-card overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-700/50 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-primary-400" />
                      <h3 className="font-semibold text-white">Scheduled Exams</h3>
                    </div>
                    {batchExams.length === 0 ? (
                      <div className="p-10 text-center text-slate-500">No exams scheduled for this batch yet.</div>
                    ) : (
                      <div className="divide-y divide-slate-700/50">
                        {batchExams.map(ex => (
                          <div key={ex.id} className="px-6 py-4 flex items-center justify-between">
                            <div>
                              <p className="font-medium text-white">{ex.name}</p>
                              <p className="text-xs text-slate-400 mt-0.5">{ex.date}</p>
                            </div>
                            <span className="badge-blue">Max: {ex.max_score}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                </motion.div>
              )}

              {/* ── Exams tab ── */}
              {activeTab === 'exams' && (
                <motion.div variants={fadeUp} className="glass-card p-7">
                  <div className="flex items-center gap-2 mb-7">
                    <div className="p-2 rounded-xl bg-primary-500/10 border border-primary-500/20">
                      <FileText className="w-5 h-5 text-primary-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-white">Schedule New Exam</h3>
                  </div>

                  <form onSubmit={createExam} className="grid grid-cols-2 gap-5">
                    <Field label="Exam Name">
                      <input
                        type="text" required
                        placeholder="e.g. Mid-Term Mathematics"
                        className="glass-input"
                        value={examForm.name}
                        onChange={e => setExamForm({ ...examForm, name: e.target.value })}
                      />
                    </Field>

                    <Field label="Batch">
                      <div className="relative">
                        <select
                          required
                          className="glass-select pr-10"
                          value={examForm.batch_id}
                          onChange={e => setExamForm({ ...examForm, batch_id: e.target.value })}
                        >
                          <option value="">Select Batch</option>
                          {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                      </div>
                    </Field>

                    <Field label="Date">
                      <input
                        type="date" required
                        className="glass-input"
                        value={examForm.date}
                        onChange={e => setExamForm({ ...examForm, date: e.target.value })}
                      />
                    </Field>

                    <Field label="Max Score">
                      <input
                        type="number" required min={1}
                        className="glass-input"
                        value={examForm.max_score}
                        onChange={e => setExamForm({ ...examForm, max_score: e.target.value })}
                      />
                    </Field>

                    <div className="col-span-2 pt-2">
                      <button type="submit" className="btn-primary">
                        <Plus className="w-4 h-4" /> Schedule Exam
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}

              {/* ── Grades tab ── */}
              {activeTab === 'grades' && (
                <motion.div variants={fadeUp} className="glass-card p-7">
                  <div className="flex items-center gap-2 mb-7">
                    <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20">
                      <Award className="w-5 h-5 text-purple-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-white">Record Student Grade</h3>
                  </div>

                  {/* Batch picker to load exams */}
                  <Field label="Select Batch">
                    <div className="relative mb-5">
                      <select
                        className="glass-select pr-10"
                        onChange={e => loadBatchData(e.target.value)}
                      >
                        <option value="">— Select a batch to load exams —</option>
                        {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                  </Field>

                  <form onSubmit={createGrade} className="grid grid-cols-2 gap-5">
                    <Field label="Exam">
                      <div className="relative">
                        <select
                          required
                          className="glass-select pr-10"
                          value={gradeForm.exam_id}
                          onChange={e => setGradeForm({ ...gradeForm, exam_id: e.target.value })}
                        >
                          <option value="">Select Exam</option>
                          {exams.map(ex => <option key={ex.id} value={ex.id}>{ex.name}</option>)}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                      </div>
                    </Field>

                    <Field label="Student">
                      <div className="relative">
                        <select
                          required
                          className="glass-select pr-10"
                          value={gradeForm.student_id}
                          onChange={e => setGradeForm({ ...gradeForm, student_id: e.target.value })}
                        >
                          <option value="">Select Student</option>
                          {students.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                      </div>
                    </Field>

                    <Field label="Score">
                      <input
                        type="number" required min={0}
                        className="glass-input"
                        value={gradeForm.score}
                        onChange={e => setGradeForm({ ...gradeForm, score: e.target.value })}
                      />
                    </Field>

                    <Field label="Remarks (optional)">
                      <input
                        type="text"
                        placeholder="e.g. Excellent work"
                        className="glass-input"
                        value={gradeForm.remarks}
                        onChange={e => setGradeForm({ ...gradeForm, remarks: e.target.value })}
                      />
                    </Field>

                    <div className="col-span-2 pt-2">
                      <button type="submit" className="btn-primary" style={{ background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', boxShadow: '0 0 15px rgba(124,58,237,0.3)' }}>
                        <Plus className="w-4 h-4" /> Save Grade
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}

              {/* ── Materials tab ── */}
              {activeTab === 'materials' && (
                <motion.div variants={fadeUp} className="glass-card p-7">
                  <div className="flex items-center gap-2 mb-7">
                    <div className="p-2 rounded-xl bg-pink-500/10 border border-pink-500/20">
                      <Layers className="w-5 h-5 text-pink-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-white">Share Study Material</h3>
                  </div>

                  <form onSubmit={createMaterial} className="space-y-5">
                    <Field label="Title">
                      <input
                        type="text" required
                        placeholder="e.g. Chapter 5 — Thermodynamics"
                        className="glass-input"
                        value={materialForm.title}
                        onChange={e => setMaterialForm({ ...materialForm, title: e.target.value })}
                      />
                    </Field>

                    <Field label="Link / URL">
                      <input
                        type="url" required
                        placeholder="https://drive.google.com/..."
                        className="glass-input"
                        value={materialForm.link}
                        onChange={e => setMaterialForm({ ...materialForm, link: e.target.value })}
                      />
                    </Field>

                    <div className="grid grid-cols-2 gap-5">
                      <Field label="Batch">
                        <div className="relative">
                          <select
                            required
                            className="glass-select pr-10"
                            value={materialForm.batch_id}
                            onChange={e => setMaterialForm({ ...materialForm, batch_id: e.target.value })}
                          >
                            <option value="">Select Batch</option>
                            {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                          </select>
                          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                        </div>
                      </Field>

                      <Field label="Description (optional)">
                        <input
                          type="text"
                          placeholder="Short summary…"
                          className="glass-input"
                          value={materialForm.description}
                          onChange={e => setMaterialForm({ ...materialForm, description: e.target.value })}
                        />
                      </Field>
                    </div>

                    <div className="pt-2">
                      <button type="submit" className="btn-primary" style={{ background: 'linear-gradient(135deg,#db2777,#be185d)', boxShadow: '0 0 15px rgba(219,39,119,0.3)' }}>
                        <Plus className="w-4 h-4" /> Share with Batch
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}

            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* ── Toast notification ── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl text-sm font-medium shadow-xl border backdrop-blur-md flex items-center gap-2 ${toast.ok
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                : 'bg-red-500/20    text-red-300    border-red-500/30'
              }`}
          >
            <span className={`w-2 h-2 rounded-full ${toast.ok ? 'bg-emerald-400' : 'bg-red-400'}`} />
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
