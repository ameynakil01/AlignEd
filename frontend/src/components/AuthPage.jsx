import React, { useState } from 'react';
import {
  Compass,
  Lock,
  Mail,
  User,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Target,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const KEY_PILLARS = [
  {
    icon: Target,
    accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
    title: 'Smart Gap Analysis',
    description: 'Compare your current skills against real industry benchmarks.',
  },
  {
    icon: Sparkles,
    accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    title: 'Dynamic AI Roadmap',
    description: 'Get a tailored week-by-week execution plan.',
  },
  {
    icon: ShieldCheck,
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    title: 'Proof-of-Work Verification',
    description:
      'Validate every milestone via curated resources, timed quizzes, and a live code sandbox.',
  },
];

export default function AuthPage() {
  const { login, register } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inputsUnlocked, setInputsUnlocked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setFullName('');
    setEmail('');
    setPassword('');
    setErrorMessage(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        await register({ full_name: fullName.trim(), email, password });
      }
    } catch (err) {
      setErrorMessage(
        err.message || 'Authentication failed. Please check your credentials and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#0b0f19] text-slate-100 flex items-center justify-center relative selection:bg-indigo-500 selection:text-white">
      {/* Subtle Ambient Background Glows */}
      <div className="absolute -top-32 -left-32 w-[480px] h-[480px] bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-[480px] h-[480px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-6 lg:py-8 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* LEFT PANEL: Product Overview & Objective */}
        <section className="lg:col-span-7 flex flex-col justify-between gap-6">
          {/* Header & Tagline */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30">
                <Compass className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-black text-white tracking-tight">AlignED</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono font-bold border border-indigo-500/30">
                    AI v2.5
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  AI Career Gap Mapper &amp; Milestone Platform
                </p>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-white leading-tight tracking-tight">
              Turn your academic syllabus &amp; resume into a{' '}
              <span className="bg-gradient-to-r from-indigo-400 to-cyan-300 bg-clip-text text-transparent">
                verified, industry-ready career roadmap.
              </span>
            </h1>

            {/* Objective / About (2 concise sentences) */}
            <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
              AlignED maps your existing skills against real engineering job benchmarks to surface exact competency gaps. It then generates a structured learning path so you can build and verify job readiness step by step.
            </p>
          </div>

          {/* 3 Key Pillars (Compact Icon Cards) */}
          <div className="grid grid-cols-1 gap-3">
            {KEY_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-900/75 border border-slate-800/90 hover:border-slate-700/80 transition"
                >
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${pillar.accent}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <h2 className="text-sm font-semibold text-white">{pillar.title}</h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Subtle Footer */}
          <footer className="pt-1 border-t border-slate-800/70 flex items-center justify-between text-[11px] text-slate-500">
            <span>AlignED &bull; Built for verified career transitions</span>
            <span className="hidden sm:inline font-mono text-slate-600">
              NLP Gap Engine &bull; PoW Sandbox
            </span>
          </footer>
        </section>

        {/* RIGHT PANEL: Clean Authentication Card */}
        <section className="lg:col-span-5 flex justify-center lg:justify-end">
          <div className="w-full max-w-md bg-slate-900/95 border border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5">
            <div className="space-y-1.5 text-center">
              <div className="w-11 h-11 mx-auto rounded-2xl bg-gradient-to-tr from-indigo-500 to-cyan-400 p-0.5 shadow-lg shadow-indigo-500/20">
                <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                  <Lock className="w-5 h-5 text-indigo-400" />
                </div>
              </div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                {mode === 'login' ? 'Welcome Back' : 'Create Your Account'}
              </h2>
              <p className="text-xs text-slate-400">
                {mode === 'login'
                  ? 'Sign in to access your profile setup and roadmap.'
                  : 'Sign up to start mapping your syllabus & career gaps.'}
              </p>
            </div>

            {/* Login / Sign Up Toggle */}
            <div className="grid grid-cols-2 bg-slate-950/75 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
              <button
                type="button"
                onClick={() => handleModeSwitch('login')}
                className={`py-2 rounded-lg transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('register')}
                className={`py-2 rounded-lg transition-all cursor-pointer ${
                  mode === 'register'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sign Up
              </button>
            </div>

            {/* Error Alert */}
            {errorMessage && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-xs text-rose-300">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Auth Form (Strictly Full Name on Sign Up + Email + Password) */}
            <form onSubmit={handleSubmit} autoComplete="off" className="space-y-3.5">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-full-name"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      id="auth-full-name"
                      name="aligned_user_full_name"
                      type="text"
                      required
                      readOnly={!inputsUnlocked}
                      onFocus={() => setInputsUnlocked(true)}
                      onMouseDown={() => setInputsUnlocked(true)}
                      autoComplete="off"
                      placeholder="Alex Rivers"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    id="auth-email"
                    name="aligned_user_email"
                    type="email"
                    required
                    readOnly={!inputsUnlocked}
                    onFocus={() => setInputsUnlocked(true)}
                    onMouseDown={() => setInputsUnlocked(true)}
                    autoComplete="off"
                    placeholder="student@university.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-slate-300 mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    id="auth-password"
                    name="aligned_user_password"
                    type="password"
                    required
                    minLength={6}
                    readOnly={!inputsUnlocked}
                    onFocus={() => setInputsUnlocked(true)}
                    onMouseDown={() => setInputsUnlocked(true)}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 font-semibold text-sm text-white shadow-lg shadow-indigo-600/25 disabled:opacity-50 transition-all cursor-pointer mt-1"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <p className="text-center text-[11px] text-slate-500">
              JWT-protected session &bull; Persistent roadmap progress
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
