import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { LogIn, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import ThemeToggle from '../components/ThemeToggle';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const formData = new URLSearchParams();
      formData.append('username', email);
      formData.append('password', password);

      const res = await api.post('/token', formData);
      localStorage.setItem('token', res.data.access_token);

      const userRes = await api.get('/users/me/');
      if (userRes.data.role === 'admin') {
        navigate('/admin');
      } else if (userRes.data.role === 'teacher') {
        navigate('/teacher');
      } else {
        navigate('/student');
      }
    } catch (err) {
      setError('Invalid credentials');
    }
  };

  return (
    <div className="flex min-h-screen bg-[#0f172a] relative">
      <div className="absolute top-5 right-5 z-30"><ThemeToggle /></div>
      {/* Left side abstract graphic */}
      <div className="hidden lg:flex flex-1 relative overflow-hidden bg-slate-900 border-r border-slate-800">
        <div className="absolute inset-0 bg-gradient-to-br from-primary-600/20 to-purple-700/20 z-10" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/30 rounded-full blur-[128px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/30 rounded-full blur-[128px]" />

        <div className="relative z-20 flex flex-col justify-center p-20 text-white h-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 mb-6">
              <Sparkles className="w-4 h-4 text-primary-400" />
              <span className="text-sm font-medium tracking-wide">Pinnacle AI Coaching</span>
            </div>
            <h1 className="text-5xl font-extrabold tracking-tight mb-6">
              Empower your<br />learning journey.
            </h1>
            <p className="text-slate-400 text-lg max-w-md">
              Manage schedules, track performance, and get instant help from our AI Tutor, all in one platform.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right side login form */}
      <div className="flex-1 flex items-center justify-center p-8 relative">
        {/* Mobile background glows */}
        <div className="absolute inset-0 overflow-hidden lg:hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/20 rounded-full blur-[100px]" />
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md glass-card p-10 relative z-10"
        >
          <div className="flex flex-col items-center mb-8">
            <div className="p-4 bg-primary-500/10 rounded-2xl border border-primary-500/20 mb-4 shadow-[0_0_20px_rgba(99,102,241,0.2)]">
              <LogIn className="w-8 h-8 text-primary-400" />
            </div>
            <h2 className="text-3xl font-bold text-white mb-2">Welcome Back</h2>
            <p className="text-slate-400">Sign in to your coaching account</p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 mb-6 text-sm text-red-300 bg-red-900/30 border border-red-800 rounded-xl"
            >
              {error}
            </motion.div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Email Address</label>
              <input
                type="email"
                required
                className="w-full px-4 py-3 glass-input rounded-xl"
                placeholder="student@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Password</label>
              <input
                type="password"
                required
                className="w-full px-4 py-3 glass-input rounded-xl"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="w-full px-4 py-3 mt-4 font-semibold text-white bg-primary-600 hover:bg-primary-500 rounded-xl shadow-[0_0_15px_rgba(99,102,241,0.4)] transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              Sign In
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-slate-500">
            Testing: admin@coaching.com / adminpassword<br />
            teacher@coaching.com / teacher123<br />
            student1@test.com / student
          </div>
        </motion.div>
      </div>
    </div>
  );
}
