import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  Compass,
  ShieldCheck,
  CheckCircle2,
  X,
  HelpCircle,
  Code2,
  Video,
  Briefcase,
  LogOut,
} from 'lucide-react';

import {
  fetchRoles,
  analyzeGap,
  generateRoadmap,
  verifyMilestone,
} from './services/api';

import AuthPage from './components/AuthPage';
import SetupPage from './components/SetupPage';
import GapDashboard from './components/GapDashboard';
import RoadmapTimeline from './components/RoadmapTimeline';
import EmbeddedViewer from './components/EmbeddedViewer';
import MicroQuiz from './components/MicroQuiz';
import CodeSandbox from './components/CodeSandbox';
import { useAuth } from './context/AuthContext';

function normalizeRoute(pathname) {
  if (pathname === '/setup') return '/setup';
  if (pathname === '/dashboard') return '/dashboard';
  if (pathname === '/login') return '/login';
  return '/';
}

export default function App() {
  const {
    user,
    dashboardState,
    isLoading: authLoading,
    logout,
    refreshDashboardState,
    isAuthenticated,
  } = useAuth();

  const [currentPath, setCurrentPath] = useState(() =>
    normalizeRoute(window.location.pathname)
  );
  const [roles, setRoles] = useState([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);

  const [selectedRole, setSelectedRole] = useState('');
  const [gapData, setGapData] = useState(null);
  const [roadmap, setRoadmap] = useState(null);
  const [isGeneratingRoadmap, setIsGeneratingRoadmap] = useState(false);

  // Active Milestone Drawer/Modal State
  const [activeMilestone, setActiveMilestone] = useState(null);
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState('embed'); // 'embed' | 'quiz' | 'sandbox'

  // Per-milestone verification tracking state: { [milestone_id]: { embed: boolean, quiz: boolean, sandbox: boolean } }
  const [milestoneProgress, setMilestoneProgress] = useState({});

  const workspaceDialogRef = useRef(null);

  const navigate = useCallback((path, replace = false) => {
    const normalized = normalizeRoute(path);
    if (window.location.pathname !== normalized) {
      if (replace) {
        window.history.replaceState({}, '', normalized);
      } else {
        window.history.pushState({}, '', normalized);
      }
    }
    setCurrentPath(normalized);
  }, []);

  // Sync browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(normalizeRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const hasCompletedSetup = Boolean(
    dashboardState?.has_active_roadmap &&
      dashboardState?.roadmap &&
      Array.isArray(dashboardState.roadmap.milestones) &&
      dashboardState.roadmap.milestones.length > 0
  );

  // Strict Route & State Guards
  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      if (currentPath !== '/login') {
        navigate('/login', true);
      }
      return;
    }

    if (!hasCompletedSetup) {
      if (currentPath !== '/setup') {
        navigate('/setup', true);
      }
      return;
    }

    if (currentPath !== '/dashboard') {
      navigate('/dashboard', true);
    }
  }, [authLoading, isAuthenticated, hasCompletedSetup, currentPath, navigate]);

  // Fetch roles ONLY when authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      setRoles([]);
      return;
    }
    let cancelled = false;
    async function loadRoles() {
      setIsLoadingRoles(true);
      try {
        const fetchedRoles = await fetchRoles();
        if (!cancelled) {
          setRoles(fetchedRoles);
        }
      } catch (err) {
        console.error('Error fetching roles:', err);
      } finally {
        if (!cancelled) {
          setIsLoadingRoles(false);
        }
      }
    }
    loadRoles();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  // Synchronize saved user roadmap, gap analysis, and progress from backend state
  useEffect(() => {
    if (!isAuthenticated || !dashboardState?.has_active_roadmap || !dashboardState.roadmap) {
      return;
    }

    const savedRoadmap = dashboardState.roadmap;
    setRoadmap(savedRoadmap);
    if (savedRoadmap.role_id) {
      setSelectedRole(savedRoadmap.role_id);
    }

    if (dashboardState.gap_analysis) {
      setGapData(dashboardState.gap_analysis);
    } else {
      const covered = savedRoadmap.skills_covered || [];
      const missing = savedRoadmap.skills_missing || [];
      const totalSkills = covered.length + missing.length;
      setGapData({
        role_id: savedRoadmap.role_id,
        role_title: savedRoadmap.role_title || savedRoadmap.role_name,
        match_percentage: savedRoadmap.match_score ?? 0,
        covered_count: covered.length,
        missing_count: missing.length,
        total_count: totalSkills,
        covered_skills: covered,
        missing_skills: missing,
        summary_message: `You satisfy ${covered.length} of ${totalSkills} benchmark skills (${Math.round(savedRoadmap.match_score ?? 0)}% alignment).`,
      });
    }

    const sourceMilestones = dashboardState.milestones || savedRoadmap.milestones || [];
    const progressMap = {};
    sourceMilestones.forEach((m) => {
      progressMap[m.milestone_id] = {
        embed: m.status === 'verified_green' || m.video_verified || (m.watch_percentage ?? 0) >= 75,
        quiz: m.status === 'verified_green' || Boolean(m.quiz_passed),
        sandbox: m.status === 'verified_green' || Boolean(m.sandbox_passed),
      };
    });
    setMilestoneProgress(progressMap);
  }, [isAuthenticated, dashboardState]);

  // Modern Web Guidance: Native <dialog> lifecycle and light dismiss for workspace modal
  useEffect(() => {
    const dialog = workspaceDialogRef.current;
    if (!dialog) return;

    if (activeMilestone) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      if (dialog.open) {
        dialog.close();
      }
    }

    const handleBackdropClick = (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const isInside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!isInside) {
        setActiveMilestone(null);
      }
    };

    dialog.addEventListener('click', handleBackdropClick);
    return () => dialog.removeEventListener('click', handleBackdropClick);
  }, [activeMilestone]);

  // Page 2 Setup submission: analyze gap, persist roadmap & lock Preferred Role, move to Page 3
  const handleSetupComplete = async ({ roleId, extractedSkills }) => {
    setSelectedRole(roleId);
    setIsGeneratingRoadmap(true);
    try {
      const gap = await analyzeGap(roleId, extractedSkills);
      setGapData(gap);

      const rm = await generateRoadmap(
        roleId,
        extractedSkills,
        user?.full_name || 'Student'
      );
      setRoadmap(rm);

      await refreshDashboardState();
      navigate('/dashboard', true);
    } finally {
      setIsGeneratingRoadmap(false);
    }
  };

  // Trigger manual roadmap regeneration locked strictly to user's fixed Target Role
  const handleRegenerateRoadmap = async () => {
    if (!gapData || !selectedRole) return;
    setIsGeneratingRoadmap(true);
    try {
      const coveredNames = (gapData.covered_skills || []).map(
        (s) => s.matched_with || s.skill_name
      );
      const rm = await generateRoadmap(
        selectedRole,
        coveredNames,
        user?.full_name || 'Student'
      );
      setRoadmap(rm);
      await refreshDashboardState();
    } catch (err) {
      console.error('Roadmap regeneration error:', err);
    } finally {
      setIsGeneratingRoadmap(false);
    }
  };

  // Logout handler: resets all state and returns cleanly to Page 1 (/login)
  const handleLogout = () => {
    setActiveMilestone(null);
    setGapData(null);
    setRoadmap(null);
    setSelectedRole('');
    setMilestoneProgress({});
    logout();
    navigate('/login', true);
  };

  // Milestone Progress Gate Handlers
  const currentMilestoneId = activeMilestone?.milestone_id;
  const currentProgress = milestoneProgress[currentMilestoneId] || {
    embed: activeMilestone?.status === 'verified_green',
    quiz: activeMilestone?.status === 'verified_green',
    sandbox: activeMilestone?.status === 'verified_green',
  };

  const handleEngagementComplete = () => {
    if (!currentMilestoneId) return;
    setMilestoneProgress((prev) => ({
      ...prev,
      [currentMilestoneId]: {
        ...(prev[currentMilestoneId] || {}),
        embed: true,
      },
    }));
  };

  const handleQuizComplete = (passed) => {
    if (!currentMilestoneId) return;
    setMilestoneProgress((prev) => ({
      ...prev,
      [currentMilestoneId]: {
        ...(prev[currentMilestoneId] || {}),
        quiz: passed,
      },
    }));
  };

  const handleSandboxComplete = (passed) => {
    if (!currentMilestoneId) return;
    setMilestoneProgress((prev) => ({
      ...prev,
      [currentMilestoneId]: {
        ...(prev[currentMilestoneId] || {}),
        sandbox: passed,
      },
    }));
  };

  const isAllMilestoneCriteriaMet =
    currentProgress.quiz && currentProgress.sandbox;

  // Claim final Proof-of-Work Verification
  const handleClaimVerification = async () => {
    if (!activeMilestone || !isAllMilestoneCriteriaMet) return;

    try {
      await verifyMilestone(
        activeMilestone.milestone_id,
        currentProgress.quiz,
        currentProgress.sandbox,
        true
      );

      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });

      setRoadmap((prev) => {
        if (!prev) return prev;
        const currentIndex = prev.milestones.findIndex(
          (item) => item.milestone_id === activeMilestone.milestone_id
        );
        const updated = prev.milestones.map((m, idx) => {
          if (m.milestone_id === activeMilestone.milestone_id) {
            return { ...m, status: 'verified_green' };
          }
          if (idx === currentIndex + 1 && m.status === 'locked') {
            return { ...m, status: 'in_progress' };
          }
          return m;
        });
        return { ...prev, milestones: updated };
      });

      await refreshDashboardState();
      setActiveMilestone(null);
    } catch (err) {
      console.error('Milestone verification error:', err);
    }
  };

  // Loading guard: never render protected screens while checking session
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-400">Verifying AlignED session...</p>
        </div>
      </div>
    );
  }

  // Page 1: Landing & Authentication (/login)
  if (!isAuthenticated) {
    return <AuthPage />;
  }

  // Page 2: Onboarding & Gap Setup (/setup — Protected Route)
  if (!hasCompletedSetup) {
    if (isLoadingRoles && roles.length === 0) {
      return (
        <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex items-center justify-center">
          <div className="text-center space-y-3">
            <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-400">Loading Target Role Benchmarks...</p>
          </div>
        </div>
      );
    }

    return (
      <SetupPage
        user={user}
        roles={roles}
        onSetupComplete={handleSetupComplete}
        onLogout={handleLogout}
      />
    );
  }

  // Page 3: Main Roadmap & Gap Analysis Workspace (/dashboard — Protected Route)
  const lockedRoleTitle =
    gapData?.role_title ||
    roadmap?.role_title ||
    roadmap?.role_name ||
    roles.find((r) => r.id === selectedRole)?.title ||
    selectedRole;

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 w-full bg-slate-900/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <Compass className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-black text-white tracking-tight">AlignED</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 font-mono font-bold border border-indigo-500/30">
                  AI v2.5
                </span>
              </div>
              <p className="text-[10px] text-slate-400 tracking-wide">
                Curated Career Pathways & PoW Verification
              </p>
            </div>
          </div>

          {/* Read-Only Target Role Badge & Visually Separated Logout */}
          <div className="flex items-center gap-4">
            {/* Fixed / Uneditable Target Role Badge */}
            <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs">
              <Briefcase className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span className="text-slate-400">Target Role:</span>
              <span className="font-semibold text-white">{lockedRoleTitle}</span>
            </div>

            {/* User Badge */}
            <div className="hidden sm:flex items-center gap-2 bg-slate-800/60 border border-slate-700/60 rounded-xl px-2.5 py-1">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-indigo-500 to-cyan-400 text-slate-950 flex items-center justify-center font-bold text-xs shadow-sm">
                {user?.full_name?.charAt(0) || user?.email?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="text-left text-xs">
                <div className="font-semibold text-white leading-tight">{user?.full_name}</div>
                <div className="text-[10px] text-slate-400 leading-tight truncate max-w-[130px]">
                  {user?.email}
                </div>
              </div>
            </div>

            {/* Far-Right Visually Separated Logout Button */}
            <div className="border-l border-slate-800 pl-4">
              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-rose-950/50 border border-slate-700 hover:border-rose-500/50 text-xs font-semibold text-slate-300 hover:text-rose-300 transition flex items-center gap-1.5 cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Compact Read-Only Target Role Banner on Mobile */}
        <div className="flex md:hidden items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
          <Briefcase className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span className="text-slate-400">Target Role:</span>
          <span className="font-semibold text-white">{lockedRoleTitle}</span>
        </div>

        {/* Module 1 & 2: Gap Analysis Dashboard */}
        <GapDashboard
          gapData={gapData}
          roleData={roles.find((r) => r.id === selectedRole)}
          onGenerateRoadmap={handleRegenerateRoadmap}
          isGeneratingRoadmap={isGeneratingRoadmap}
          hasRoadmap={Boolean(roadmap)}
        />

        {/* Module 3 & 4: Interactive Roadmap Timeline */}
        {roadmap && (
          <RoadmapTimeline
            roadmap={roadmap}
            activeMilestoneId={activeMilestone?.milestone_id}
            onSelectMilestone={(m) => {
              setActiveMilestone(m);
              setActiveWorkspaceTab('embed');
            }}
          />
        )}
      </main>

      {/* Milestone Learning & Verification Workspace Modal */}
      <dialog
        ref={workspaceDialogRef}
        closedby="any"
        aria-labelledby="workspace-modal-title"
        className="p-0 rounded-3xl bg-slate-900 text-slate-100 border border-slate-700/80 shadow-2xl max-w-4xl w-full mx-auto backdrop:backdrop-blur-md"
      >
        {activeMilestone && (
          <div className="flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded-lg bg-indigo-950 text-indigo-300 font-mono text-xs font-bold border border-indigo-800">
                  WEEK {activeMilestone.week}
                </span>
                <div>
                  <h3 id="workspace-modal-title" className="text-base font-bold text-white">
                    {activeMilestone.title}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Target Skill: <strong className="text-indigo-400">{activeMilestone.target_skill}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveMilestone(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 3-Pillar Workspace Tabs */}
            <div className="flex border-b border-slate-800 bg-slate-900/50 px-6">
              <button
                type="button"
                onClick={() => setActiveWorkspaceTab('embed')}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                  activeWorkspaceTab === 'embed'
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                <span>1. Curated Learning</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveWorkspaceTab('quiz')}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                  activeWorkspaceTab === 'quiz'
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>2. Scenario Micro-Quiz</span>
                {currentProgress.quiz && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              </button>

              <button
                type="button"
                onClick={() => setActiveWorkspaceTab('sandbox')}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                  activeWorkspaceTab === 'sandbox'
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>3. Live Code Sandbox</span>
                {currentProgress.sandbox && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              </button>
            </div>

            {/* Active Workspace Content */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {activeWorkspaceTab === 'embed' && (
                <EmbeddedViewer
                  key={activeMilestone.milestone_id}
                  curatedEmbed={activeMilestone.curated_embed}
                />
              )}

              {activeWorkspaceTab === 'quiz' && (
                <MicroQuiz
                  key={activeMilestone.milestone_id}
                  milestoneId={activeMilestone.milestone_id}
                  quiz={activeMilestone.micro_quiz}
                  onQuizComplete={handleQuizComplete}
                  isPassed={currentProgress.quiz}
                  isEngagementComplete={true}
                />
              )}

              {activeWorkspaceTab === 'sandbox' && (
                <CodeSandbox
                  key={activeMilestone.milestone_id}
                  milestoneId={activeMilestone.milestone_id}
                  challenge={activeMilestone.sandbox_challenge}
                  onSandboxComplete={handleSandboxComplete}
                  isCompleted={currentProgress.sandbox}
                  isEngagementComplete={true}
                />
              )}
            </div>

            {/* PoW Verification Checklist Footer */}
            <div className="p-4 px-6 border-t border-slate-800 bg-slate-900/90 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
                <span
                  className={`flex items-center gap-1.5 ${
                    currentProgress.quiz ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Scenario MCQ (≥2/3)</span>
                </span>

                <span
                  className={`flex items-center gap-1.5 ${
                    currentProgress.sandbox ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Sandbox Unit Tests</span>
                </span>
              </div>

              <button
                type="button"
                onClick={handleClaimVerification}
                disabled={!isAllMilestoneCriteriaMet}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold tracking-wide uppercase transition flex items-center gap-2 ${
                  isAllMilestoneCriteriaMet
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30 cursor-pointer animate-bounce'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Claim Verified PoW & Unlock Next</span>
              </button>
            </div>
          </div>
        )}
      </dialog>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-6 bg-slate-900/40 text-center text-xs text-slate-500">
        <p>AlignED — AI-Driven Curated Career Pathways & Curriculum Gap Mapper</p>
        <p className="text-[11px] text-slate-600 mt-1">
          Powered by Google Gemini 2.5 Flash, spaCy NER, and all-MiniLM-L6-v2 local vector embeddings.
        </p>
      </footer>
    </div>
  );
}
