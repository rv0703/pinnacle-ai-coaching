import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import {
  Users, Calendar, CheckSquare, LogOut, TrendingUp,
  DollarSign, Activity, Plus, Layers, ChevronDown, X, CreditCard
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ThemeToggle from '../components/ThemeToggle';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const mockChartData = [
  { name: 'Mon', attendance: 85 },
  { name: 'Tue', attendance: 88 },
  { name: 'Wed', attendance: 92 },
  { name: 'Thu', attendance: 80 },
  { name: 'Fri', attendance: 95 },
  { name: 'Sat', attendance: 98 },
];

const fadeUp = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };

// ── Small helper components ───────────────────────────────────────────────────
function Field({ label, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="glass-label">{label}</label>
      {children}
    </div>
  );
}

function NavBtn({ active, onClick, icon: Icon, label, color = 'primary' }) {
  const colorMap = {
    primary: 'bg-primary-500/15 text-primary-400 border-primary-500/30',
    teal: 'bg-teal-500/15    text-teal-400    border-teal-500/30',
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

// ── Main ──────────────────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('students');
  const [users, setUsers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [attendanceStats, setAttendanceStats] = useState([]);
  const [revenueStats, setRevenueStats] = useState({ total_revenue: 0, total_pending: 0, paid_count: 0, pending_count: 0 });
  const [fees, setFees] = useState([]);

  // forms
  const [newTeacherForm, setNewTeacherForm] = useState({ name: '', email: '', password: '' });
  const [batchForm, setBatchForm] = useState({ name: '', schedule: '' });
  const [assignForm, setAssignForm] = useState({ student_id: '', batch_id: '' });
  const [feeForm, setFeeForm] = useState({ student_id: '', amount: '', due_date: '', status: 'Pending' });

  const [toast, setToast] = useState(null);
  const navigate = useNavigate();

  const showToast = (msg, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [usersRes, batchesRes, statsRes, revRes, feesRes] = await Promise.all([
        api.get('/users/'),
        api.get('/batches/'),
        api.get('/attendance/stats/all'),
        api.get('/fees/stats'),
        api.get('/fees/'),
      ]);
      setUsers(usersRes.data);
      setBatches(batchesRes.data);
      setAttendanceStats(statsRes.data);
      setRevenueStats(revRes.data);
      setFees(feesRes.data);
    } catch (err) {
      if (err.response?.status === 401) navigate('/login');
    }
  };

  const createFee = async (e) => {
    e.preventDefault();
    try {
      await api.post('/fees/', { ...feeForm, student_id: Number(feeForm.student_id), amount: Number(feeForm.amount) });
      setFeeForm({ student_id: '', amount: '', due_date: '', status: 'Pending' });
      fetchData();
      showToast('Fee assigned successfully!');
    } catch { showToast('Failed to assign fee.', false); }
  };

  const markAttendance = async (studentId) => {
    try {
      await api.post('/attendance/', {
        student_id: studentId,
        date: new Date().toISOString().split('T')[0],
        status: 'Present',
      });
      showToast('Attendance marked as Present!');
    } catch {
      showToast('Failed to mark attendance.', false);
    }
  };

  const addTeacher = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/users/', { ...newTeacherForm, role: 'teacher' });
      setNewTeacherForm({ name: '', email: '', password: '' });
      fetchData();
      showToast('Teacher added successfully!');
    } catch {
      showToast('Failed to add teacher.', false);
    }
  };

  const createBatch = async (e) => {
    e.preventDefault();
    try {
      await api.post('/batches/', batchForm);
      setBatchForm({ name: '', schedule: '' });
      fetchData();
      showToast('Batch created successfully!');
    } catch {
      showToast('Failed to create batch.', false);
    }
  };

  const assignStudentToBatch = async (e) => {
    e.preventDefault();
    try {
      // PATCH /users/{id} — update user's batch_id
      await api.patch(`/users/${assignForm.student_id}`, { batch_id: parseInt(assignForm.batch_id) });
      setAssignForm({ student_id: '', batch_id: '' });
      fetchData();
      showToast('Student assigned to batch!');
    } catch {
      showToast('Failed to assign student.', false);
    }
  };

  const students = users.filter(u => u.role === 'student');

  const tabs = [
    { id: 'students', label: 'Students', icon: Users, color: 'primary' },
    { id: 'batches', label: 'Batches', icon: Layers, color: 'teal' },
    { id: 'fees', label: 'Fees', icon: CreditCard, color: 'purple' },
  ];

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
          <h1 className="text-2xl font-black text-gradient tracking-tight leading-none">
            Admin<span className="font-light">Pro</span>
          </h1>
          <p className="text-[11px] text-slate-500 uppercase tracking-widest mt-1">Control Panel</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1 mt-2">
          {tabs.map(t => (
            <NavBtn
              key={t.id}
              active={activeTab === t.id}
              onClick={() => setActiveTab(t.id)}
              icon={t.icon}
              label={t.label}
              color={t.color}
            />
          ))}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-slate-800/60">
          <button
            onClick={() => { localStorage.clear(); navigate('/login'); }}
            className="btn-danger w-full"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </motion.aside>

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Header */}
        <header className="h-16 px-8 flex items-center justify-between border-b border-slate-800/70 bg-slate-900/30 backdrop-blur-sm shrink-0">
          <h2 className="text-lg font-semibold text-white capitalize">
            {activeTab === 'students' ? 'Dashboard Overview' : activeTab === 'fees' ? 'Fee Management' : 'Batch Management'}
          </h2>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-medium text-emerald-400">Live</span>
          </div>
          <ThemeToggle />
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <AnimatePresence mode="wait">

            {/* ═══════════ STUDENTS TAB ═══════════ */}
            {activeTab === 'students' && (
              <motion.div
                key="students"
                variants={stagger}
                initial="hidden"
                animate="show"
                className="p-8 max-w-7xl mx-auto space-y-8"
              >
                {/* Welcome header */}
                <motion.div variants={fadeUp} className="flex justify-between items-end">
                  <div>
                    <h2 className="section-title">Dashboard Overview</h2>
                    <p className="section-subtitle">Welcome back, Admin. Here's what's happening today.</p>
                  </div>
                </motion.div>

                {/* Metric Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    { label: 'Total Students', value: students.length, icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10' },
                    { label: 'Avg. Attendance', value: attendanceStats.length > 0 ? Math.round(attendanceStats.reduce((a, c) => a + c.attendance_percentage, 0) / attendanceStats.length) + '%' : '0%', icon: Activity, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
                    { label: 'Revenue Expected', value: `$${revenueStats.total_revenue + revenueStats.total_pending}`, icon: DollarSign, color: 'text-purple-400', bg: 'bg-purple-500/10' },
                  ].map((stat, idx) => (
                    <motion.div
                      key={stat.label}
                      variants={fadeUp}
                      transition={{ delay: idx * 0.1 }}
                      className="glass-card-hover p-6 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-slate-400 text-sm font-medium">{stat.label}</p>
                        <p className="text-3xl font-bold text-white mt-2">{stat.value}</p>
                      </div>
                      <div className={`p-4 rounded-full ${stat.bg}`}>
                        <stat.icon className={`w-6 h-6 ${stat.color}`} />
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Revenue + Add Teacher */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <motion.div variants={fadeUp} className="glass-card p-6">
                    <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                      <DollarSign className="w-5 h-5 text-primary-400" /> Revenue Breakdown
                    </h3>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
                        <span className="text-slate-400">Total Collected</span>
                        <span className="text-xl font-bold text-emerald-400">
                          ${revenueStats.total_revenue}
                          <span className="text-sm font-normal text-slate-500 ml-1">({revenueStats.paid_count} paid)</span>
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
                        <span className="text-slate-400">Pending Dues</span>
                        <span className="text-xl font-bold text-red-400">
                          ${revenueStats.total_pending}
                          <span className="text-sm font-normal text-slate-500 ml-1">({revenueStats.pending_count} pending)</span>
                        </span>
                      </div>
                    </div>
                  </motion.div>

                  <motion.div variants={fadeUp} className="glass-card p-6">
                    <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                      <Users className="w-5 h-5 text-primary-400" /> Add New Teacher
                    </h3>
                    <form onSubmit={addTeacher} className="space-y-3">
                      <input type="text" required placeholder="Full Name" className="glass-input"
                        value={newTeacherForm.name}
                        onChange={e => setNewTeacherForm({ ...newTeacherForm, name: e.target.value })} />
                      <input type="email" required placeholder="Email Address" className="glass-input"
                        value={newTeacherForm.email}
                        onChange={e => setNewTeacherForm({ ...newTeacherForm, email: e.target.value })} />
                      <input type="password" required placeholder="Password" className="glass-input"
                        value={newTeacherForm.password}
                        onChange={e => setNewTeacherForm({ ...newTeacherForm, password: e.target.value })} />
                      <button type="submit" className="btn-primary w-full mt-1">
                        <Plus className="w-4 h-4" /> Add Teacher
                      </button>
                    </form>
                  </motion.div>
                </div>

                {/* Attendance Chart */}
                <motion.div variants={fadeUp} className="glass-card p-6 h-80">
                  <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-primary-400" /> Weekly Attendance Trends
                  </h3>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={mockChartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorAtt" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="name" stroke="#94a3b8" tick={{ fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '0.75rem' }} itemStyle={{ color: '#e2e8f0' }} />
                      <Area type="monotone" dataKey="attendance" stroke="#38bdf8" strokeWidth={3} fillOpacity={1} fill="url(#colorAtt)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </motion.div>

                {/* Student Directory */}
                <motion.div variants={fadeUp}>
                  <h3 className="text-xl font-semibold text-white mb-4">Student Directory</h3>
                  <div className="glass-card overflow-hidden">
                    <table className="min-w-full divide-y divide-slate-700/50">
                      <thead className="bg-slate-800/50">
                        <tr>
                          {['Student', 'Email', 'Batch', 'Attendance', 'Status', 'Actions'].map(h => (
                            <th key={h} className="px-6 py-4 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/50">
                        {students.map((user, idx) => {
                          const stat = attendanceStats.find(s => s.student_id === user.id);
                          const pct = stat ? stat.attendance_percentage : 0;
                          const isLow = pct < 75 && stat && stat.total_classes > 0;
                          const batch = batches.find(b => b.id === user.batch_id);
                          return (
                            <motion.tr
                              key={user.id}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: 0.4 + idx * 0.04 }}
                              className="hover:bg-slate-700/20 transition-colors"
                            >
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-violet-500 flex items-center justify-center text-white text-sm font-bold">
                                    {user.name.charAt(0).toUpperCase()}
                                  </div>
                                  <span className="font-medium text-white">{user.name}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-slate-400 text-sm">{user.email}</td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                {batch
                                  ? <span className="badge-blue">{batch.name}</span>
                                  : <span className="text-xs text-slate-500 italic">Unassigned</span>}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={isLow ? 'badge-red' : 'badge-blue'}>
                                  {stat && stat.total_classes > 0 ? `${pct}%` : 'No Data'}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className="badge-green">Active</span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                <button
                                  onClick={() => markAttendance(user.id)}
                                  className="btn-primary text-xs px-3 py-1.5"
                                >
                                  <CheckSquare className="w-3.5 h-3.5" /> Mark Present
                                </button>
                              </td>
                            </motion.tr>
                          );
                        })}
                        {students.length === 0 && (
                          <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-500">No students found.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              </motion.div>
            )}

            {/* ═══════════ BATCHES TAB ═══════════ */}
            {activeTab === 'batches' && (
              <motion.div
                key="batches"
                variants={stagger}
                initial="hidden"
                animate="show"
                className="p-8 max-w-6xl mx-auto space-y-8"
              >
                <motion.div variants={fadeUp}>
                  <h2 className="section-title">Batch Management</h2>
                  <p className="section-subtitle">Create batches and assign students to them.</p>
                </motion.div>

                {/* Create Batch + Assign Student */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Create Batch */}
                  <motion.div variants={fadeUp} className="glass-card p-6">
                    <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-teal-500/10 border border-teal-500/20">
                        <Plus className="w-4 h-4 text-teal-400" />
                      </div>
                      Create New Batch
                    </h3>
                    <form onSubmit={createBatch} className="space-y-4">
                      <Field label="Batch Name">
                        <input
                          type="text" required
                          placeholder="e.g. JEE Mains 2025"
                          className="glass-input"
                          value={batchForm.name}
                          onChange={e => setBatchForm({ ...batchForm, name: e.target.value })}
                        />
                      </Field>
                      <Field label="Schedule">
                        <input
                          type="text" required
                          placeholder="e.g. Mon/Wed/Fri 9:00 AM"
                          className="glass-input"
                          value={batchForm.schedule}
                          onChange={e => setBatchForm({ ...batchForm, schedule: e.target.value })}
                        />
                      </Field>
                      <button type="submit" className="btn-primary w-full" style={{ background: 'linear-gradient(135deg,#0d9488,#0f766e)', boxShadow: '0 0 15px rgba(13,148,136,0.3)' }}>
                        <Plus className="w-4 h-4" /> Create Batch
                      </button>
                    </form>
                  </motion.div>

                  {/* Assign Student to Batch */}
                  <motion.div variants={fadeUp} className="glass-card p-6">
                    <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-primary-500/10 border border-primary-500/20">
                        <Users className="w-4 h-4 text-primary-400" />
                      </div>
                      Assign Student to Batch
                    </h3>
                    <form onSubmit={assignStudentToBatch} className="space-y-4">
                      <Field label="Student">
                        <div className="relative">
                          <select
                            required
                            className="glass-select pr-10"
                            value={assignForm.student_id}
                            onChange={e => setAssignForm({ ...assignForm, student_id: e.target.value })}
                          >
                            <option value="">Select a student</option>
                            {students.map(s => (
                              <option key={s.id} value={s.id}>{s.name} ({s.email})</option>
                            ))}
                          </select>
                          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                        </div>
                      </Field>
                      <Field label="Batch">
                        <div className="relative">
                          <select
                            required
                            className="glass-select pr-10"
                            value={assignForm.batch_id}
                            onChange={e => setAssignForm({ ...assignForm, batch_id: e.target.value })}
                          >
                            <option value="">Select a batch</option>
                            {batches.map(b => (
                              <option key={b.id} value={b.id}>{b.name}</option>
                            ))}
                          </select>
                          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                        </div>
                      </Field>
                      <button type="submit" className="btn-primary w-full" disabled={batches.length === 0}>
                        <Users className="w-4 h-4" /> Assign to Batch
                      </button>
                      {batches.length === 0 && (
                        <p className="text-xs text-amber-400 text-center">Create a batch first before assigning students.</p>
                      )}
                    </form>
                  </motion.div>
                </div>

                {/* Batch Cards Grid */}
                <motion.div variants={fadeUp}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-semibold text-white">
                      All Batches
                      <span className="ml-2 px-2 py-0.5 text-sm bg-slate-800 text-slate-400 rounded-full border border-slate-700/50">{batches.length}</span>
                    </h3>
                  </div>

                  {batches.length === 0 ? (
                    <div className="glass-card p-16 text-center">
                      <Layers className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                      <p className="text-slate-400 text-lg font-medium">No batches yet</p>
                      <p className="text-slate-500 text-sm mt-1">Use the form above to create your first batch.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {batches.map((batch, idx) => {
                        const batchStudents = students.filter(s => s.batch_id === batch.id);
                        return (
                          <motion.div
                            key={batch.id}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.07 }}
                            className="glass-card-hover p-6 flex flex-col gap-4"
                          >
                            {/* Batch header */}
                            <div className="flex items-start justify-between">
                              <div>
                                <h4 className="text-lg font-bold text-white leading-tight">{batch.name}</h4>
                                <p className="text-sm text-slate-400 mt-1 flex items-center gap-1.5">
                                  <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                                  {batch.schedule}
                                </p>
                              </div>
                              <span className="badge-blue shrink-0">#{batch.id}</span>
                            </div>

                            {/* Stats row */}
                            <div className="flex gap-3">
                              <div className="flex-1 bg-slate-800/60 rounded-lg p-3 border border-slate-700/40 text-center">
                                <p className="text-xl font-bold text-teal-400">{batchStudents.length}</p>
                                <p className="text-xs text-slate-500 mt-0.5">Students</p>
                              </div>
                            </div>

                            {/* Student avatars */}
                            {batchStudents.length > 0 && (
                              <div>
                                <p className="text-xs text-slate-500 mb-2 uppercase tracking-wider">Enrolled</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {batchStudents.slice(0, 6).map(s => (
                                    <div
                                      key={s.id}
                                      title={s.name}
                                      className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-500 to-violet-500 flex items-center justify-center text-white text-xs font-bold shadow"
                                    >
                                      {s.name.charAt(0).toUpperCase()}
                                    </div>
                                  ))}
                                  {batchStudents.length > 6 && (
                                    <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center text-slate-300 text-xs font-bold border border-slate-600">
                                      +{batchStudents.length - 6}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}

            {activeTab === 'fees' && (
              <motion.div key="fees" variants={stagger} initial="hidden" animate="show" className="p-8 max-w-6xl mx-auto space-y-8">
                <motion.div variants={fadeUp}><h2 className="section-title">Fee Management</h2><p className="section-subtitle">Assign fees, track payment status, and review outstanding balances.</p></motion.div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <motion.div variants={fadeUp} className="glass-card p-6"><h3 className="text-lg font-semibold text-white mb-6">Assign New Fee</h3><form onSubmit={createFee} className="space-y-4">
                    <Field label="Student"><select required className="glass-select" value={feeForm.student_id} onChange={e => setFeeForm({ ...feeForm, student_id: e.target.value })}><option value="">Select a student</option>{students.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
                    <Field label="Amount"><input required min="0" step="0.01" type="number" className="glass-input" value={feeForm.amount} onChange={e => setFeeForm({ ...feeForm, amount: e.target.value })} /></Field>
                    <Field label="Due date"><input required type="date" className="glass-input" value={feeForm.due_date} onChange={e => setFeeForm({ ...feeForm, due_date: e.target.value })} /></Field>
                    <button className="btn-primary w-full" type="submit"><Plus className="w-4 h-4" /> Assign Fee</button>
                  </form></motion.div>
                  <motion.div variants={fadeUp} className="glass-card overflow-hidden"><div className="px-6 py-5 border-b border-slate-700/50"><h3 className="text-lg font-semibold text-white">All Fees</h3></div>{fees.map(fee => { const student = students.find(s => s.id === fee.student_id); return <div key={fee.id} className="px-6 py-4 border-b border-slate-700/40 flex justify-between items-center"><div><p className="font-medium text-white">{student?.name || `Student #${fee.student_id}`}</p><p className="text-xs text-slate-400">Due {fee.due_date}</p></div><div className="text-right"><p className="font-bold text-white">${fee.amount}</p><span className={fee.status === 'Paid' ? 'badge-green' : 'badge-amber'}>{fee.status}</span></div></div>; })}{fees.length === 0 && <p className="p-8 text-center text-slate-500">No fees created yet.</p>}</motion.div>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>

      {/* ── Toast ── */}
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
