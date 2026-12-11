import React, { useState, useRef } from 'react';
import {
  Compass,
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ChevronRight,
  LogOut,
  Briefcase,
} from 'lucide-react';
import { parseDocument } from '../services/api';

const SAMPLE_PRESETS = [
  {
    name: 'CS Student Syllabus (Python, SQL, HTML)',
    role: 'backend-python-engineer',
    text: `Department of Computer Science & Engineering
Course: CS301 - Data Structures & Web Foundations
Prerequisites: Basic programming concepts.
Topics Covered:
- Core Python programming fundamentals, lists, dictionaries, recursion
- Introduction to SQL databases, relational schema creation, table queries
- Basics of HTML5 markup, web documents, and CSS styling
- Version control basics using Git command line`,
  },
  {
    name: 'Junior Flutter Enthusiast (Dart, Git)',
    role: 'junior-flutter-developer',
    text: `Student Resume: Mobile App Enthusiast
Skills & Projects:
- Dart programming language, object-oriented concepts, asynchronous Futures
- Git and GitHub for version control and collaborative branching
- Basic SQLite database operations and mobile UI prototypes
- Exposure to RESTful JSON responses and HTTP status codes`,
  },
  {
    name: 'Frontend Aspirant (JavaScript, React)',
    role: 'frontend-web-developer',
    text: `Frontend Engineering Bootcamp Syllabus
Modules:
- Modern JavaScript ES6+, closures, promises, async/await
- React component fundamentals, stateful hooks (useState, useEffect)
- Semantic HTML5 and responsive styling using Tailwind CSS
- Consuming REST APIs and debugging browser client state`,
  },
];

export default function SetupPage({
  user,
  roles,
  onSetupComplete,
  onLogout,
}) {
  const fileInputRef = useRef(null);

  const [selectedRole, setSelectedRole] = useState(
    user?.target_role || (roles[0]?.id ?? 'backend-python-engineer')
  );
  const [activeTab, setActiveTab] = useState('pdf'); // 'pdf' | 'text'
  const [selectedFile, setSelectedFile] = useState(null);
  const [pastedText, setPastedText] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [isSubmittingSetup, setIsSubmittingSetup] = useState(false);
  const [parsedSkills, setParsedSkills] = useState([]);
  const [parseError, setParseError] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const triggerAutoParse = async (file, text) => {
    setIsParsing(true);
    setParseError(null);
    try {
      const result = await parseDocument({ file, rawText: text });
      const skills = result.skills || [];
      setParsedSkills(skills);
      if (skills.length === 0) {
        setParseError('No technical skills were detected. Try another PDF or paste your skills text.');
      }
      return skills;
    } catch (err) {
      setParseError(err.message || 'Failed to extract skills from resume');
      return [];
    } finally {
      setIsParsing(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      triggerAutoParse(file, null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setSelectedFile(file);
      triggerAutoParse(file, null);
    }
  };

  const handleApplyPreset = (preset) => {
    setPastedText(preset.text);
    setActiveTab('text');
    setSelectedRole(preset.role);
    triggerAutoParse(null, preset.text);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setParseError(null);

    if (!selectedRole) {
      setParseError('Please choose your Preferred Target Role before continuing.');
      return;
    }

    let skillsToUse = parsedSkills;

    // If user pasted text without clicking extract first, parse it automatically
    if (skillsToUse.length === 0 && activeTab === 'text' && pastedText.trim()) {
      skillsToUse = await triggerAutoParse(null, pastedText.trim());
    }

    if (skillsToUse.length === 0) {
      setParseError('Please upload a Resume PDF (or extract text skills) before generating your roadmap.');
      return;
    }

    setIsSubmittingSetup(true);
    try {
      await onSetupComplete({
        roleId: selectedRole,
        extractedSkills: skillsToUse,
      });
    } catch (err) {
      setParseError(err.message || 'Failed to complete onboarding setup. Please try again.');
    } finally {
      setIsSubmittingSetup(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* Top Navbar with Separated Logout Button */}
      <header className="sticky top-0 z-40 w-full bg-slate-900/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black text-white tracking-tight">AlignED</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-semibold border border-indigo-500/30">
                  Profile & Resume Setup
                </span>
              </div>
              <p className="text-[10px] text-slate-400 tracking-wide">
                Step 2: Choose Preferred Role & Upload Resume
              </p>
            </div>
          </div>

          {/* Visually Separated User Badge + Logout Button on Far Right */}
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-300 bg-slate-800/60 border border-slate-700/70 rounded-xl px-3 py-1.5">
              <div className="w-5 h-5 rounded-md bg-gradient-to-tr from-indigo-500 to-cyan-400 text-slate-950 flex items-center justify-center font-bold text-[11px]">
                {user?.full_name?.charAt(0) || user?.email?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <span className="truncate max-w-[180px]">{user?.email}</span>
            </div>

            <div className="border-l border-slate-800 pl-4">
              <button
                type="button"
                onClick={onLogout}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-rose-950/50 border border-slate-700 hover:border-rose-500/50 text-xs font-semibold text-slate-300 hover:text-rose-300 transition flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Setup Container */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        <form
          onSubmit={handleSubmit}
          className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden"
        >
          {/* Card Header */}
          <div className="px-6 sm:px-8 py-6 border-b border-slate-800 bg-gradient-to-r from-slate-900 to-indigo-950/30">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white tracking-tight">
                  Configure Your Career Target & Resume
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select your target engineering role and upload your resume or syllabus PDF to generate your personalized learning roadmap.
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* 1. Preferred Role Selector */}
            <div className="space-y-2">
              <label
                htmlFor="preferred-role-select"
                className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                <span className="flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-indigo-400" />
                  Preferred Target Role
                </span>
              </label>

              <select
                id="preferred-role-select"
                required
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-950/90 border border-slate-700 text-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} ({r.category})
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Upload Resume (PDF) or Paste Text */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Upload Resume / Syllabus (PDF)
                </span>
              </div>

              <div className="flex border-b border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveTab('pdf')}
                  className={`flex-1 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition cursor-pointer ${
                    activeTab === 'pdf'
                      ? 'border-indigo-500 text-indigo-400'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Upload Resume (PDF)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('text')}
                  className={`flex-1 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition cursor-pointer ${
                    activeTab === 'text'
                      ? 'border-indigo-500 text-indigo-400'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Paste Resume Text / Presets
                </button>
              </div>

              {activeTab === 'pdf' && (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition ${
                    isDragOver
                      ? 'border-indigo-500 bg-indigo-950/20'
                      : 'border-slate-700 hover:border-indigo-500/60 bg-slate-950/50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-indigo-600/15 text-indigo-400 flex items-center justify-center">
                    <FileText className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-semibold text-slate-200">
                    {selectedFile
                      ? selectedFile.name
                      : 'Drag & drop your Resume PDF here, or click to browse'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Supports PDF resumes or university course syllabi (Max 15MB)
                  </p>
                </div>
              )}

              {activeTab === 'text' && (
                <div className="space-y-3">
                  <div>
                    <span className="text-[11px] font-medium text-slate-400 mb-1.5 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      Quick Sample Resumes / Syllabi:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {SAMPLE_PRESETS.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleApplyPreset(preset)}
                          className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition flex items-center gap-1 cursor-pointer"
                        >
                          <span>{preset.name}</span>
                          <ChevronRight className="w-3 h-3 text-slate-400" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    rows={5}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder="Paste your resume technical skills, projects, or course syllabus..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    disabled={isParsing || !pastedText.trim()}
                    onClick={() => triggerAutoParse(null, pastedText)}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-white transition disabled:opacity-50 cursor-pointer"
                  >
                    {isParsing ? 'Extracting with spaCy...' : 'Extract Skills From Text'}
                  </button>
                </div>
              )}
            </div>

            {/* Parsing status */}
            {isParsing && (
              <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-800/50 text-indigo-300 text-xs">
                <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                <span>Parsing resume & extracting competencies with spaCy NER...</span>
              </div>
            )}

            {/* Error Alert */}
            {parseError && (
              <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-rose-950/40 border border-rose-800/50 text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{parseError}</span>
              </div>
            )}

            {/* Extracted Skills Preview */}
            {parsedSkills.length > 0 && (
              <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {parsedSkills.length} Technical Skills Extracted
                  </span>
                  <span className="text-[11px] text-slate-400">spaCy Normalized</span>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                  {parsedSkills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-0.5 rounded-md bg-emerald-950/60 text-emerald-300 border border-emerald-800/50 text-xs font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Form Submit Footer (Only Setup Primary Action) */}
          <div className="px-6 sm:px-8 py-5 border-t border-slate-800 bg-slate-900/90 flex items-center justify-end">
            <button
              type="submit"
              disabled={isParsing || isSubmittingSetup || (parsedSkills.length === 0 && !pastedText.trim())}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmittingSetup ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Analyzing Gap & Building Roadmap...</span>
                </>
              ) : (
                <>
                  <span>Save Target Role & Continue to Dashboard</span>
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

