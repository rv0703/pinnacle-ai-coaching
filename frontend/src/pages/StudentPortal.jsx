import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { BookOpen, Calendar, CreditCard, LogOut, MessageSquare, Award, Clock, AlertTriangle } from 'lucide-react';
import AITutor from '../components/AITutor';
import { motion, AnimatePresence } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import ThemeToggle from '../components/ThemeToggle';

const mockPerformanceData = [
  { week: 'W1', score: 85 },
  { week: 'W2', score: 88 },
  { week: 'W3', score: 86 },
  { week: 'W4', score: 92 },
  { week: 'W5', score: 95 },
  { week: 'W6', score: 91 },
];

export default function StudentPortal() {
  const [user, setUser] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [attStats, setAttStats] = useState(null);
  const [fees, setFees] = useState([]);
  const [grades, setGrades] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [exams, setExams] = useState([]);
  const [showAI, setShowAI] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [toast, setToast] = useState(null);

  const showToast = (msg, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  // AI Feature States
  const [quizTopic, setQuizTopic] = useState('');
  const [quizData, setQuizData] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizScore, setQuizScore] = useState(null);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);

  const [studyPlan, setStudyPlan] = useState(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const userRes = await api.get('/users/me/');
      setUser(userRes.data);
      const attRes = await api.get('/attendance/me/');
      setAttendance(attRes.data);
      const statsRes = await api.get('/attendance/me/stats');
      setAttStats(statsRes.data);
      const feeRes = await api.get('/fees/me/');
      setFees(feeRes.data);
      const gradesRes = await api.get('/grades/me/');
      setGrades(gradesRes.data);

      if (userRes.data.batch_id) {
        const matRes = await api.get(`/materials/batch/${userRes.data.batch_id}`);
        setMaterials(matRes.data);
        const examRes = await api.get(`/exams/batch/${userRes.data.batch_id}`);
        setExams(examRes.data);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        navigate('/login');
      }
    }
  };

  const handlePayment = async (feeId) => {
    try {
      const res = await api.post(`/fees/${feeId}/pay`);
      setFees(fees.map(f => f.id === feeId ? res.data : f));
      showToast('Payment successful!');
    } catch (err) {
      showToast('Payment failed. Please try again.', false);
    }
  };

  const generateQuiz = async (e) => {
    e.preventDefault();
    if (!quizTopic) return;
    setIsGeneratingQuiz(true);
    setQuizData(null);
    setQuizScore(null);
    setQuizAnswers({});
    try {
      const res = await api.post('/ai/quiz', { topic: quizTopic });
      setQuizData(res.data);
    } catch (err) {
      showToast('Failed to generate quiz. Try again.', false);
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const submitQuiz = () => {
    let score = 0;
    quizData.questions.forEach(q => {
      if (quizAnswers[q.id] === q.correct_answer) score++;
    });
    setQuizScore(score);
  };

  const generateStudyPlan = async () => {
    setIsGeneratingPlan(true);
    try {
      const weakSubjects = grades.length > 0 ? grades.filter(g => g.score < 80).map(g => `Exam ${g.exam_id} Topics`) : ['Math Fundamentals', 'Physics Basics'];
      const res = await api.post('/ai/plan', { weak_subjects: weakSubjects });
      setStudyPlan(res.data.plan);
    } catch (err) {
      showToast('Failed to generate study plan.', false);
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="flex h-screen bg-[#0f172a] text-slate-200">
      {/* Sidebar */}
      <motion.div
        initial={{ x: -200 }}
        animate={{ x: 0 }}
        className="w-64 glass border-r border-slate-700/50 flex flex-col relative z-20"
      >
        <div className="p-8">
          <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-purple-400 tracking-tight">
            Student<span className="font-light">Pro</span>
          </h1>
          <p className="text-sm text-slate-400 mt-2 flex items-center">
            <span className="w-2 h-2 bg-emerald-400 rounded-full mr-2"></span>
            Welcome, {user?.name?.split(' ')[0] || 'Student'}
          </p>
        </div>
        <nav className="flex-1 mt-4 space-y-2 px-4">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center px-4 py-3 rounded-xl transition-all ${activeTab === 'dashboard' ? 'text-white bg-primary-500/20 border border-primary-500/30 shadow-[0_0_15px_rgba(99,102,241,0.15)]' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'}`}
          >
            <BookOpen className={`w-5 h-5 mr-3 ${activeTab === 'dashboard' ? 'text-primary-400' : ''}`} />
            <span className="font-medium">Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab('quiz')}
            className={`w-full flex items-center px-4 py-3 rounded-xl transition-all ${activeTab === 'quiz' ? 'text-white bg-purple-500/20 border border-purple-500/30 shadow-[0_0_15px_rgba(168,85,247,0.15)]' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'}`}
          >
            <Award className={`w-5 h-5 mr-3 ${activeTab === 'quiz' ? 'text-purple-400' : ''}`} />
            <span className="font-medium">AI Quiz</span>
          </button>

          <button
            onClick={() => setActiveTab('planner')}
            className={`w-full flex items-center px-4 py-3 rounded-xl transition-all ${activeTab === 'planner' ? 'text-white bg-pink-500/20 border border-pink-500/30 shadow-[0_0_15px_rgba(236,72,153,0.15)]' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'}`}
          >
            <Calendar className={`w-5 h-5 mr-3 ${activeTab === 'planner' ? 'text-pink-400' : ''}`} />
            <span className="font-medium">Study Planner</span>
          </button>

          <div className="h-px bg-slate-800 my-4 mx-2"></div>
          <button
            onClick={() => setShowAI(true)}
            className="w-full flex items-center px-4 py-3 text-slate-400 hover:text-white hover:bg-slate-800/50 rounded-xl transition-all group"
          >
            <MessageSquare className="w-5 h-5 mr-3 group-hover:text-purple-400 transition-colors" />
            <span className="font-medium">AI Tutor</span>
          </button>
        </nav>
        <div className="p-4">
          <button
            onClick={() => { localStorage.clear(); navigate('/login'); }}
            className="w-full flex items-center justify-center px-4 py-3 text-red-400 hover:text-white hover:bg-red-500/20 border border-transparent hover:border-red-500/30 rounded-xl transition-all"
          >
            <LogOut className="w-5 h-5 mr-2" /> Logout
          </button>
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto relative">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="p-10 max-w-7xl mx-auto"
        >
          {activeTab === 'dashboard' && (
            <>
              <div className="flex justify-between items-center mb-8">
                <motion.h2 variants={itemVariants} className="text-3xl font-bold text-white">My Dashboard</motion.h2>
                <ThemeToggle />
              </div>

              {/* Warning Banner */}
              {attStats && attStats.attendance_percentage < 75 && (
                <motion.div variants={itemVariants} className="mb-8 p-5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center shadow-[0_0_20px_rgba(239,68,68,0.1)] relative overflow-hidden">
                  <div className="w-1.5 bg-red-500 absolute left-0 top-0 bottom-0"></div>
                  <AlertTriangle className="w-7 h-7 text-red-400 mr-4" />
                  <div>
                    <h4 className="text-red-400 font-bold text-lg">Attendance Warning</h4>
                    <p className="text-red-300/80 text-sm mt-0.5">Your current attendance is {attStats.attendance_percentage}%. It must remain above 75% to stay in good standing.</p>
                  </div>
                </motion.div>
              )}

              {/* Bento Box Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[minmax(200px,auto)]">

                {/* Performance Chart (Spans 2 cols) */}
                <motion.div variants={itemVariants} className="md:col-span-2 glass-card p-6 flex flex-col">
                  <div className="flex items-center mb-6">
                    <Award className="w-5 h-5 text-purple-400 mr-2" />
                    <h3 className="text-lg font-semibold text-white">Performance Progress</h3>
                  </div>
                  <div className="flex-1 min-h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={mockPerformanceData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                        <XAxis dataKey="week" stroke="#94a3b8" axisLine={false} tickLine={false} />
                        <YAxis stroke="#94a3b8" axisLine={false} tickLine={false} domain={['auto', 'auto']} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '0.5rem' }}
                          itemStyle={{ color: '#e2e8f0' }}
                        />
                        <Line type="monotone" dataKey="score" stroke="#c084fc" strokeWidth={3} dot={{ fill: '#c084fc', strokeWidth: 2 }} activeDot={{ r: 8 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>

                {/* AI Tutor Call to action */}
                <motion.div variants={itemVariants} className="glass-card p-6 flex flex-col justify-center items-center text-center bg-gradient-to-br from-primary-900/40 to-purple-900/40 border-primary-500/20 relative overflow-hidden group">
                  <div className="absolute inset-0 bg-primary-500/10 blur-xl rounded-full group-hover:scale-150 transition-transform duration-500"></div>
                  <MessageSquare className="w-12 h-12 text-primary-400 mb-4 relative z-10" />
                  <h3 className="text-xl font-bold text-white mb-2 relative z-10">Need Help?</h3>
                  <p className="text-slate-400 text-sm mb-6 relative z-10">Ask questions and get instant answers from your personalized AI Tutor.</p>
                  <button
                    onClick={() => setShowAI(true)}
                    className="px-6 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-full font-medium transition-all shadow-[0_0_15px_rgba(99,102,241,0.3)] hover:shadow-[0_0_20px_rgba(99,102,241,0.5)] relative z-10"
                  >
                    Launch AI Tutor
                  </button>
                </motion.div>

                {/* Attendance List */}
                <motion.div variants={itemVariants} className="glass-card p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center">
                      <Calendar className="w-5 h-5 text-emerald-400 mr-2" />
                      <h3 className="text-lg font-semibold text-white">Attendance</h3>
                    </div>
                    {attStats && (
                      <div className="text-right">
                        <span className="text-xl font-bold text-white">{attStats.attendance_percentage}%</span>
                      </div>
                    )}
                  </div>

                  {attStats && (
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50 text-center">
                        <p className="text-xs text-slate-400 mb-1">Present</p>
                        <p className="text-lg font-bold text-emerald-400">{attStats.total_present}</p>
                      </div>
                      <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50 text-center">
                        <p className="text-xs text-slate-400 mb-1">Absent</p>
                        <p className="text-lg font-bold text-red-400">{attStats.total_absent}</p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-3 max-h-[160px] overflow-y-auto pr-2 custom-scrollbar">
                    {attendance.slice(0, 5).map(att => (
                      <div key={att.id} className="flex justify-between items-center p-4 bg-slate-800/50 hover:bg-slate-700/50 transition-colors rounded-xl border border-slate-700/50">
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 text-slate-400 mr-2" />
                          <span className="text-sm font-medium text-slate-300">{att.date}</span>
                        </div>
                        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${att.status === 'Present' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                          {att.status}
                        </span>
                      </div>
                    ))}
                    {attendance.length === 0 && <p className="text-sm text-slate-500 text-center py-4">No records found.</p>}
                  </div>
                </motion.div>

                {/* Fees List */}
                <motion.div variants={itemVariants} className="md:col-span-2 glass-card p-6">
                  <div className="flex items-center mb-6">
                    <CreditCard className="w-5 h-5 text-blue-400 mr-2" />
                    <h3 className="text-lg font-semibold text-white">Fee Status</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {fees.map(fee => (
                      <div key={fee.id} className="p-5 bg-slate-800/50 hover:bg-slate-700/50 transition-colors rounded-xl border border-slate-700/50">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <p className="text-xs text-slate-400 mb-1">Amount Due</p>
                            <span className="text-2xl font-bold text-white">${fee.amount}</span>
                          </div>
                          <span className={`px-3 py-1 text-xs font-semibold rounded-full ${fee.status === 'Paid' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : fee.status === 'Overdue' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
                            {fee.status}
                          </span>
                        </div>
                        <div className="w-full bg-slate-700 h-1.5 rounded-full mb-2">
                          <div className={`h-1.5 rounded-full ${fee.status === 'Paid' ? 'bg-emerald-400 w-full' : 'bg-blue-400 w-1/3'}`}></div>
                        </div>
                        <div className="flex justify-between items-center mt-3">
                          <span className="text-xs text-slate-400 flex items-center">
                            <Calendar className="w-3 h-3 mr-1" /> Due: {fee.due_date}
                          </span>
                          {fee.status === 'Paid' ? (
                            <span className="text-xs text-emerald-400">Paid on {fee.payment_date} (Inv: {fee.invoice_id})</span>
                          ) : (
                            <button onClick={() => handlePayment(fee.id)} className="text-xs bg-primary-600 hover:bg-primary-500 text-white px-3 py-1.5 rounded-lg transition-colors">
                              Pay Now
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    {fees.length === 0 && <p className="text-sm text-slate-500 col-span-2">No fee records found.</p>}
                  </div>
                </motion.div>

                {/* Grades List */}
                <motion.div variants={itemVariants} className="glass-card p-6">
                  <div className="flex items-center mb-6">
                    <Award className="w-5 h-5 text-yellow-400 mr-2" />
                    <h3 className="text-lg font-semibold text-white">Recent Grades</h3>
                  </div>
                  <div className="space-y-3">
                    {grades.slice(0, 3).map(grade => (
                      <div key={grade.id} className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 flex justify-between items-center">
                        <div>
                          <p className="text-sm font-medium text-white">Exam #{grade.exam_id}</p>
                          {grade.remarks && <p className="text-xs text-slate-400">{grade.remarks}</p>}
                        </div>
                        <span className="text-lg font-bold text-yellow-400">{grade.score}</span>
                      </div>
                    ))}
                    {grades.length === 0 && <p className="text-sm text-slate-500">No grades recorded yet.</p>}
                  </div>
                </motion.div>

                {/* Study Materials */}
                <motion.div variants={itemVariants} className="md:col-span-2 glass-card p-6">
                  <div className="flex items-center mb-6">
                    <BookOpen className="w-5 h-5 text-pink-400 mr-2" />
                    <h3 className="text-lg font-semibold text-white">Study Materials</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {materials.map(mat => (
                      <a href={mat.link} target="_blank" rel="noopener noreferrer" key={mat.id} className="p-4 bg-slate-800/50 hover:bg-slate-700/50 transition-colors rounded-xl border border-slate-700/50 block group">
                        <h4 className="text-sm font-medium text-primary-400 group-hover:text-primary-300 mb-1">{mat.title}</h4>
                        <p className="text-xs text-slate-400 line-clamp-2">{mat.description || 'No description provided'}</p>
                      </a>
                    ))}
                    {materials.length === 0 && <p className="text-sm text-slate-500">No materials available.</p>}
                  </div>
                </motion.div>

                {/* Upcoming Exams */}
                <motion.div variants={itemVariants} className="md:col-span-2 glass-card p-6">
                  <div className="flex items-center mb-6"><Calendar className="w-5 h-5 text-purple-400 mr-2" /><h3 className="text-lg font-semibold text-white">Upcoming Exams</h3></div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {exams.filter(exam => exam.date >= new Date().toISOString().split('T')[0]).map(exam => <div key={exam.id} className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 flex justify-between"><div><p className="font-medium text-white">{exam.name}</p><p className="text-xs text-slate-400 mt-1">{exam.date}</p></div><span className="badge-purple">Max {exam.max_score}</span></div>)}
                    {exams.filter(exam => exam.date >= new Date().toISOString().split('T')[0]).length === 0 && <p className="text-sm text-slate-500">No upcoming exams scheduled.</p>}
                  </div>
                </motion.div>

              </div>
            </>
          )}

          {activeTab === 'quiz' && (
            <motion.div variants={itemVariants} className="max-w-3xl mx-auto">
              <div className="mb-8">
                <h2 className="text-3xl font-bold text-white mb-2">AI Quiz Generator</h2>
                <p className="text-slate-400">Test your knowledge on any topic instantly.</p>
              </div>

              {!quizData && !isGeneratingQuiz && (
                <div className="glass-card p-8 text-center">
                  <Award className="w-16 h-16 text-purple-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-4">What do you want to practice?</h3>
                  <form onSubmit={generateQuiz} className="flex gap-4 max-w-lg mx-auto">
                    <input
                      type="text"
                      className="flex-1 px-4 py-3 bg-slate-800/50 border border-slate-700/50 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                      placeholder="e.g. Newton's Laws of Motion"
                      value={quizTopic}
                      onChange={e => setQuizTopic(e.target.value)}
                      required
                    />
                    <button type="submit" className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-medium shadow-[0_0_15px_rgba(168,85,247,0.3)] transition-all">
                      Generate
                    </button>
                  </form>
                </div>
              )}

              {isGeneratingQuiz && (
                <div className="glass-card p-12 text-center flex flex-col items-center justify-center">
                  <div className="w-12 h-12 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mb-4"></div>
                  <p className="text-slate-300">Generating questions about <span className="font-semibold text-white">"{quizTopic}"</span>...</p>
                </div>
              )}

              {quizData && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center bg-purple-500/10 border border-purple-500/30 p-4 rounded-xl">
                    <div>
                      <p className="text-sm text-purple-300">Topic</p>
                      <p className="text-lg font-bold text-white">{quizData.topic}</p>
                    </div>
                    {quizScore !== null && (
                      <div className="text-right">
                        <p className="text-sm text-purple-300">Score</p>
                        <p className="text-2xl font-black text-white">{quizScore} / {quizData.questions.length}</p>
                      </div>
                    )}
                  </div>

                  {quizData.questions.map((q, idx) => (
                    <div key={q.id} className="glass-card p-6">
                      <h4 className="text-lg font-medium text-white mb-4"><span className="text-purple-400 mr-2">Q{idx + 1}.</span> {q.question}</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = quizAnswers[q.id] === opt;
                          const isCorrect = q.correct_answer === opt;
                          const showResult = quizScore !== null;

                          let btnClass = "text-left p-4 rounded-xl border transition-all ";
                          if (!showResult) {
                            btnClass += isSelected ? "bg-purple-500/20 border-purple-500 text-white" : "bg-slate-800/50 border-slate-700/50 text-slate-300 hover:bg-slate-700/50";
                          } else {
                            if (isCorrect) btnClass += "bg-emerald-500/20 border-emerald-500 text-emerald-400 font-medium";
                            else if (isSelected && !isCorrect) btnClass += "bg-red-500/20 border-red-500 text-red-400 line-through";
                            else btnClass += "bg-slate-800/30 border-slate-700/30 text-slate-500 opacity-50";
                          }

                          return (
                            <button
                              key={optIdx}
                              disabled={showResult}
                              onClick={() => setQuizAnswers({ ...quizAnswers, [q.id]: opt })}
                              className={btnClass}
                            >
                              {opt}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}

                  {quizScore === null ? (
                    <button
                      onClick={submitQuiz}
                      disabled={Object.keys(quizAnswers).length < quizData.questions.length}
                      className="w-full py-4 bg-purple-600 disabled:bg-slate-700 disabled:text-slate-400 hover:bg-purple-500 text-white font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(168,85,247,0.3)] disabled:shadow-none"
                    >
                      Submit Answers
                    </button>
                  ) : (
                    <button
                      onClick={() => { setQuizData(null); setQuizTopic(''); }}
                      className="w-full py-4 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-all"
                    >
                      Try Another Topic
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'planner' && (
            <motion.div variants={itemVariants} className="max-w-5xl mx-auto">
              <div className="flex justify-between items-end mb-8">
                <div>
                  <h2 className="text-3xl font-bold text-white mb-2">AI Study Planner</h2>
                  <p className="text-slate-400">Personalized daily schedule based on your recent performance.</p>
                </div>
                <button
                  onClick={generateStudyPlan}
                  disabled={isGeneratingPlan}
                  className="px-6 py-3 bg-pink-600 hover:bg-pink-500 disabled:bg-slate-700 text-white rounded-xl font-medium shadow-[0_0_15px_rgba(236,72,153,0.3)] transition-all flex items-center gap-2"
                >
                  {isGeneratingPlan ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <Calendar className="w-5 h-5" />}
                  {studyPlan ? 'Regenerate Plan' : 'Generate Weekly Plan'}
                </button>
              </div>

              {!studyPlan && !isGeneratingPlan && (
                <div className="glass-card p-12 text-center">
                  <Calendar className="w-16 h-16 text-pink-400 mx-auto mb-4 opacity-50" />
                  <p className="text-lg text-slate-300 mb-2">You don't have an active study plan.</p>
                  <p className="text-sm text-slate-500">Click generate to let AI analyze your weak areas and create a schedule.</p>
                </div>
              )}

              {studyPlan && (
                <div className="grid gap-4">
                  {studyPlan.map((dayPlan, idx) => (
                    <div key={idx} className="glass-card p-6 flex items-start gap-6 relative overflow-hidden group hover:border-pink-500/30 transition-colors">
                      <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-slate-800 group-hover:bg-pink-500 transition-colors"></div>
                      <div className="w-32 flex-shrink-0">
                        <p className="text-sm text-slate-400 uppercase tracking-wider font-bold mb-1">Day {idx + 1}</p>
                        <p className="text-xl font-bold text-white">{dayPlan.day}</p>
                      </div>
                      <div className="flex-1">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-pink-500/10 text-pink-400 border border-pink-500/20 text-xs font-semibold mb-3">
                          <BookOpen className="w-3 h-3" /> {dayPlan.subject}
                        </div>
                        <p className="text-slate-300 text-lg leading-relaxed">{dayPlan.task}</p>
                      </div>
                      <div className="flex items-center text-slate-400 bg-slate-800/50 px-4 py-2 rounded-lg border border-slate-700/50">
                        <Clock className="w-4 h-4 mr-2" />
                        <span className="font-medium">{dayPlan.duration}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

        </motion.div>
      </div>

      {showAI && <AITutor onClose={() => setShowAI(false)} />}

      {/* Toast */}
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
