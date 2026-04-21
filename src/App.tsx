/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Download, Sparkles, Tag, GitPullRequest, ShieldAlert, 
  BookOpen, Upload, Loader2, ListChecks, BookMarked, 
  MessageSquare, FileText, Settings, 
  Terminal, BarChart3, Scissors, FileCheck, Languages,
  ChevronRight, Save, Trash2, Cpu, Wrench, RefreshCw, 
  FileCode, Play, Clipboard
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { GoogleGenAI } from '@google/genai';
import { PDFDocument } from 'pdf-lib';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import yaml from 'js-yaml';
import { DEFAULT_AGENTS_YAML, DEFAULT_SKILL_MD } from './constants';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Config
const getAI = () => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const VIZ_OPTIONS = [
  { id: 'confetti', label: 'Confetti' },
  { id: 'matrix', label: 'Matrix Rain' },
  { id: 'pulse', label: 'Glowing Pulse' },
  { id: 'aurora', label: 'Aurora Waves' },
  { id: 'particles', label: 'Data Particles' },
  { id: 'laser', label: 'Laser Scan' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'notes' | 'agents' | 'skills' | 'pdf' | 'dashboard'>('notes');
  const [model, setModel] = useState("gemini-3-flash-preview");
  const [lang, setLang] = useState("Traditional Chinese");
  const [vizEffect, setVizEffect] = useState("confetti");

  // Agents & Skills State
  const [agentsYaml, setAgentsYaml] = useState(DEFAULT_AGENTS_YAML);
  const [skillMd, setSkillMd] = useState(DEFAULT_SKILL_MD);
  const [parsedAgents, setParsedAgents] = useState<any>({});

  // PDF State
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pageRange, setPageRange] = useState("1-5");
  const [isTrimming, setIsTrimming] = useState(false);

  // Notes State
  const [notesInput, setNotesInput] = useState("");
  const [selectedAgentKey, setSelectedAgentKey] = useState<string>("");
  const [selectedContext, setSelectedContext] = useState<'agent' | 'skill' | 'none'>('none');
  
  // Output State
  const [outputMd, setOutputMd] = useState("# GASA+ Workspace\nSelect a configuration or paste notes to begin.");
  const [editorMode, setEditorMode] = useState<'preview' | 'edit'>('preview');

  // Status & Logs
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState("System Ready");
  const [logs, setLogs] = useState<string[]>(["[SYSTEM] Initialized GASA+ Enhanced Engine v4.0"]);
  const [isLogOpen, setIsLogOpen] = useState(false);

  // Dash Stats
  const [stats, setStats] = useState({ tokens: 0, complexity: 0, entities: 0 });

  // Visualization Triggers
  const [showMatrix, setShowMatrix] = useState(false);
  const [showPulse, setShowPulse] = useState(false);
  const [showAurora, setShowAurora] = useState(false);
  const [showParticles, setShowParticles] = useState(false);
  const [showLaser, setShowLaser] = useState(false);

  const logEndRef = useRef<HTMLDivElement>(null);

  const addLog = useCallback((msg: string) => {
    setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  }, []);

  useEffect(() => {
    try {
      const data = yaml.load(agentsYaml);
      setParsedAgents(data || {});
      addLog("> Agents YAML parsed successfully.");
    } catch (err: any) {
      addLog(`> YAML Parse Error: ${err.message}`);
    }
  }, [agentsYaml, addLog]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const triggerViz = () => {
    switch(vizEffect) {
      case 'confetti': confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } }); break;
      case 'matrix': setShowMatrix(true); setTimeout(() => setShowMatrix(false), 3000); break;
      case 'pulse': setShowPulse(true); setTimeout(() => setShowPulse(false), 2000); break;
      case 'aurora': setShowAurora(true); setTimeout(() => setShowAurora(false), 5000); break;
      case 'particles': setShowParticles(true); setTimeout(() => setShowParticles(false), 3000); break;
      case 'laser': setShowLaser(true); setTimeout(() => setShowLaser(false), 2000); break;
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'agents' | 'skill' | 'pdf') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (type === 'pdf') {
      setPdfFile(file);
      addLog(`> PDF Uploaded: ${file.name}`);
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      if (type === 'agents') {
        setAgentsYaml(content);
        addLog(`> Agents YAML file loaded: ${file.name}`);
      } else {
        setSkillMd(content);
        addLog(`> Skill Markdown file loaded: ${file.name}`);
      }
    };
    reader.readAsText(file);
  };

  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    addLog(`> Downloaded: ${filename}`);
  };

  // AI Operations
  const standardizeAgents = async () => {
    setIsProcessing(true);
    setStatusMsg("Standardizing Agents YAML...");
    addLog("> Calling AI to standardize agent configuration...");
    try {
      const ai = getAI();
      const prompt = `
        Standardize the following YAML into an "agents.yaml" format.
        Each agent should have a key, 'name', 'category', 'description', and 'prompt_template'.
        Ensure it is valid YAML.
        
        Raw Input:
        ${agentsYaml}
      `;
      const result = await ai.models.generateContent({
        model: model,
        contents: [{ role: 'user', parts: [{ text: prompt }] }]
      });
      const text = result.text || "";
      // Strip markdown code blocks if any
      const cleanYaml = text.replace(/```yaml\n?|```/g, "").trim();
      setAgentsYaml(cleanYaml);
      addLog("> Success: Agents configuration standardized.");
      triggerViz();
    } catch (err: any) {
      addLog(`> Standardization Error: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const enhanceSkill = async () => {
    setIsProcessing(true);
    setStatusMsg("Enhancing Skill with WOW Features...");
    addLog("> Invoking Skill Creator Agent to add 3 WOW features...");
    try {
      const ai = getAI();
      const prompt = `
        You are a Skill Creator Specialist.
        Take the following "skill.md" and add exactly 3 "Additional WOW AI Features" at the end.
        These features should be technically advanced, regulatory-focused, and provide extreme value for 510(k) reviews.
        Maintain the professional tone and formatting.
        
        Original Skill:
        ${skillMd}
      `;
      const result = await ai.models.generateContent({
        model: model,
        contents: [{ role: 'user', parts: [{ text: prompt }] }]
      });
      setSkillMd(result.text || "");
      addLog("> Success: Skill enhanced with additional breakthrough features.");
      triggerViz();
    } catch (err: any) {
      addLog(`> Enhancement Error: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const runExecution = async () => {
    if (!notesInput) {
      addLog("> Error: No notes provided for execution.");
      return;
    }
    setIsProcessing(true);
    setStatusMsg("Executing Intelligent Review...");
    addLog("> Starting intelligent execution pipeline...");
    
    try {
      const ai = getAI();
      let context = "";
      
      if (selectedContext === 'agent' && selectedAgentKey && parsedAgents[selectedAgentKey]) {
        const ag = parsedAgents[selectedAgentKey];
        context = `Agent Context: ${ag.name}\nDescription: ${ag.description}\nDirective: ${ag.prompt_template}`;
        addLog(`> Using Agent: ${ag.name}`);
      } else if (selectedContext === 'skill') {
        context = `Skill Context: \n${skillMd}`;
        addLog("> Using Skill Context Mode.");
      } else {
        context = "Generic Review Mode.";
        addLog("> Using Generic Review Mode.");
      }

      const finalPrompt = `
        Target Language: ${lang}
        ${context}
        
        Input Content (Notes):
        ${notesInput}
        
        Task: Perform a high-fidelity regulatory review based on the context above. 
        Focus on accuracy, completeness, and actionable insights. 
        Use markdown for formatting. Highlight keywords in **bold**.
      `;

      const result = await ai.models.generateContent({
        model: model,
        contents: [{ role: 'user', parts: [{ text: finalPrompt }] }]
      });
      
      setOutputMd(result.text || "");
      setStats(prev => ({
        tokens: prev.tokens + Math.floor((result.text?.length || 0) / 4),
        complexity: Math.min(10, Math.max(1, Math.floor((result.text?.length || 0) / 500))),
        entities: 20
      }));
      addLog("> Success: Review pipeline completed.");
      triggerViz();
    } catch (err: any) {
      addLog(`> Execution Error: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const trimPdf = async () => {
    if (!pdfFile) return;
    setIsTrimming(true);
    setStatusMsg("Trimming PDF...");
    addLog("> Loading PDF-Lib for page extraction...");
    try {
      const bytes = await pdfFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes);
      const newPdf = await PDFDocument.create();
      const pages = pageRange.split(',').flatMap(r => {
        const [start, end] = r.split('-').map(Number);
        if (!end) return [start];
        return Array.from({ length: end - start + 1 }, (_, i) => start + i);
      });

      for (const p of pages) {
        if (p > 0 && p <= pdfDoc.getPageCount()) {
          const [copied] = await newPdf.copyPages(pdfDoc, [p - 1]);
          newPdf.addPage(copied);
        }
      }
      const saved = await newPdf.save();
      downloadFile(Buffer.from(saved).toString('binary'), `trimmed_${pdfFile.name}`, 'application/pdf');
      addLog("> Success: Trimmed pages extracted.");
    } catch (err: any) {
      addLog(`> PDF Trim Error: ${err.message}`);
    } finally {
      setIsTrimming(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#f8fafc] overflow-hidden font-sans text-slate-800">
      {/* Dynamic Overlays */}
      <AnimatePresence>
        {showMatrix && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] pointer-events-none bg-black/10 flex items-center justify-center">
            <div className="text-green-500 font-mono text-xs flex gap-4 w-full h-full p-4 overflow-hidden opacity-30">
              {Array.from({ length: 30 }).map((_, i) => (
                <motion.div key={i} animate={{ y: [-500, 1000] }} transition={{ duration: 3 + Math.random()*2, repeat: Infinity, delay: Math.random() * 2 }} className="flex flex-col">
                  {Array.from({ length: 50 }).map((_, j) => <div key={j}>{Math.random().toString(36).charAt(2).toUpperCase()}</div>)}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
        {showPulse && (
          <motion.div initial={{ scale: 0, opacity: 1 }} animate={{ scale: 3, opacity: 0 }} transition={{ duration: 1 }} className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center">
            <div className="w-96 h-96 rounded-full border-2 border-blue-500 bg-blue-500/10" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Glass Sidebar (Left) */}
      <aside className="w-80 bg-white/60 backdrop-blur-2xl border-r border-slate-200/60 flex flex-col shrink-0 relative z-40 shadow-2xl overflow-hidden transition-all duration-500">
        <div className="p-7 border-b border-slate-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-2xl shadow-lg shadow-blue-500/20">
              <Cpu className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-900 leading-none">GASA+</h1>
              <span className="text-[10px] uppercase font-bold text-blue-600/80 mt-1.5 block tracking-[0.2em]">ORCHESTRATOR 4.0</span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
          {/* Main Tab Nav */}
          <div className="flex p-1 bg-slate-100/80 rounded-2xl border border-slate-200/50 shadow-inner">
            {(['notes', 'agents', 'skills', 'pdf'] as const).map(t => (
              <button 
                key={t}
                onClick={() => setActiveTab(t)}
                className={cn(
                  "flex-1 py-3 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all duration-300",
                  activeTab === t ? "bg-white shadow-md text-blue-600" : "text-slate-400 hover:text-slate-600"
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'notes' && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Execution Context</label>
                    <div className="flex gap-2">
                       <button 
                         onClick={() => setSelectedContext('agent')}
                         className={cn("flex-1 py-3 border rounded-2xl text-[10px] font-black uppercase transition-all", selectedContext === 'agent' ? "bg-blue-600 border-blue-600 text-white shadow-lg" : "bg-white text-slate-400 border-slate-200 hover:border-blue-300")}
                       >
                         AGENTS
                       </button>
                       <button 
                         onClick={() => setSelectedContext('skill')}
                         className={cn("flex-1 py-3 border rounded-2xl text-[10px] font-black uppercase transition-all", selectedContext === 'skill' ? "bg-blue-600 border-blue-600 text-white shadow-lg" : "bg-white text-slate-400 border-slate-200 hover:border-blue-300")}
                       >
                         SKILL MD
                       </button>
                    </div>
                 </div>

                 {selectedContext === 'agent' && (
                   <div className="space-y-2 animate-in zoom-in-95 duration-200">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Target Agent</label>
                      <select 
                        value={selectedAgentKey} 
                        onChange={e => setSelectedAgentKey(e.target.value)}
                        className="w-full bg-white/80 border border-slate-200 rounded-2xl p-4 text-xs font-bold text-slate-700 outline-none focus:ring-4 ring-blue-500/10 transition-all appearance-none cursor-pointer"
                      >
                        <option value="">Select an Agent...</option>
                        {Object.keys(parsedAgents).map(k => (
                          <option key={k} value={k}>{parsedAgents[k].name || k}</option>
                        ))}
                      </select>
                   </div>
                 )}

                 <div className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Global Options</label>
                      <Settings className="w-3.5 h-3.5 text-slate-300" />
                    </div>
                    <select value={model} onChange={e => setModel(e.target.value)} className="w-full bg-white/80 border border-slate-200 rounded-2xl p-4 text-xs font-bold text-slate-700 outline-none transition-all cursor-pointer">
                      <option value="gemini-3-flash-preview">Gemini 3.1 Flash</option>
                      <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
                    </select>
                    <select value={lang} onChange={e => setLang(e.target.value)} className="w-full bg-white/80 border border-slate-200 rounded-2xl p-4 text-xs font-bold text-slate-700 outline-none transition-all cursor-pointer">
                      <option value="Traditional Chinese">繁體中文</option>
                      <option value="English">English</option>
                    </select>
                 </div>
              </motion.div>
            )}

            {activeTab === 'agents' && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                <div className="flex gap-2">
                   <button onClick={() => setAgentsYaml(DEFAULT_AGENTS_YAML)} className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all">
                     Load Default
                   </button>
                   <label className="flex-1 py-3 bg-blue-50 text-blue-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-100 transition-all text-center cursor-pointer">
                     Upload YAML
                     <input type="file" accept=".yaml,.yml" className="hidden" onChange={e => handleFileUpload(e, 'agents')} />
                   </label>
                </div>
                <button 
                  onClick={standardizeAgents} 
                  disabled={isProcessing}
                  className="w-full py-4.5 bg-gradient-to-r from-amber-500 to-orange-600 text-white rounded-3xl text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-orange-500/20 flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
                >
                  <RefreshCw className={cn("w-4 h-4", isProcessing && "animate-spin")} />
                  AI Standardize YAML
                </button>
                <div className="flex gap-2">
                  <button onClick={() => downloadFile(agentsYaml, 'agents.yaml', 'text/yaml')} className="flex-1 py-3 bg-white border border-slate-200 rounded-2xl text-[10px] font-black text-slate-500 hover:text-slate-900 transition-all flex items-center justify-center gap-2">
                    <Download className="w-3.5 h-3.5" /> YAML
                  </button>
                  <button onClick={() => setAgentsYaml("")} className="flex-1 py-3 bg-white border border-slate-200 rounded-2xl text-[10px] font-black text-rose-500 hover:bg-rose-50 transition-all flex items-center justify-center gap-2">
                    <Trash2 className="w-3.5 h-3.5" /> Clear
                  </button>
                </div>
              </motion.div>
            )}

            {activeTab === 'skills' && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                <div className="flex gap-2">
                   <button onClick={() => setSkillMd(DEFAULT_SKILL_MD)} className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all">
                     Load Default
                   </button>
                   <label className="flex-1 py-3 bg-indigo-50 text-indigo-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-100 transition-all text-center cursor-pointer">
                     Upload MD
                     <input type="file" accept=".md" className="hidden" onChange={e => handleFileUpload(e, 'skill')} />
                   </label>
                </div>
                <button 
                  onClick={enhanceSkill} 
                  disabled={isProcessing}
                  className="w-full py-4.5 bg-gradient-to-r from-purple-600 to-indigo-700 text-white rounded-3xl text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
                >
                  <Sparkles className={cn("w-4 h-4", isProcessing && "animate-spin")} />
                  AI Enhancement (3 WOW)
                </button>
                <div className="flex gap-2">
                   <button onClick={() => downloadFile(skillMd, 'skill.md', 'text/markdown')} className="flex-1 py-3 bg-white border border-slate-200 rounded-2xl text-[10px] font-black text-slate-500 hover:text-slate-900 transition-all flex items-center justify-center gap-2">
                     <Download className="w-3.5 h-3.5" /> Skin
                   </button>
                   <button onClick={() => setSkillMd("")} className="flex-1 py-3 bg-white border border-slate-200 rounded-2xl text-[10px] font-black text-rose-500 hover:bg-rose-50 transition-all flex items-center justify-center gap-2">
                     <Trash2 className="w-3.5 h-3.5" /> Clear
                   </button>
                </div>
              </motion.div>
            )}

            {activeTab === 'pdf' && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                <label className="block border-2 border-dashed border-slate-200 rounded-[2.5rem] p-10 text-center cursor-pointer hover:bg-slate-50 transition-all group">
                   <Upload className="w-8 h-8 text-blue-400 mx-auto mb-4 group-hover:scale-110 transition-transform" />
                   <p className="text-[11px] font-black text-slate-600 uppercase tracking-wider">{pdfFile ? pdfFile.name : "Select Target PDF"}</p>
                   <input type="file" accept=".pdf" className="hidden" onChange={e => handleFileUpload(e, 'pdf')} />
                </label>
                <div className="space-y-4 bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
                   <div className="flex justify-between items-center pr-1">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Trim Range</span>
                      <Scissors className="w-3.5 h-3.5 text-slate-300" />
                   </div>
                   <input 
                     value={pageRange} 
                     onChange={e => setPageRange(e.target.value)}
                     className="w-full bg-slate-50 border-none rounded-xl p-4 text-[11px] font-bold text-slate-700 outline-none focus:ring-2 ring-blue-500/20" 
                     placeholder="e.g. 1-10, 45" 
                   />
                   <button onClick={trimPdf} disabled={!pdfFile || isTrimming} className="w-full py-3.5 bg-blue-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-500/20 active:scale-95 transition-all">
                      {isTrimming ? "Processing..." : "Extract PDF Content"}
                   </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Global Action Footer */}
        <div className="p-6 bg-white border-t border-slate-100">
           <button 
             onClick={runExecution}
             disabled={isProcessing}
             className="w-full bg-slate-900 group relative overflow-hidden text-white py-4.5 rounded-[2rem] text-xs font-black uppercase tracking-[0.25em] shadow-2xl transition-all active:scale-[0.98] disabled:opacity-50"
           >
             <div className="relative z-10 flex items-center justify-center gap-3">
               {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 text-blue-400 fill-blue-400" />}
               <span>Execute Orchestrator</span>
             </div>
             <motion.div className="absolute inset-0 bg-blue-600/20 left-[-100%]" animate={isProcessing ? { left: ["-100%", "100%"] } : {}} transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }} />
           </button>
        </div>
      </aside>

      {/* Primary Workspace */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Workspace Hub Header */}
        <header className="h-20 bg-white/80 backdrop-blur-3xl border-b border-slate-200/50 flex items-center justify-between px-10 shrink-0 z-30">
          <div className="flex items-center gap-10">
            <div className="flex items-center gap-3.5 bg-slate-100/80 px-5 py-2.5 rounded-2xl border border-slate-200/40">
               <motion.div 
                 animate={{ scale: isProcessing ? [1, 1.25, 1] : 1, opacity: isProcessing ? [0.6, 1, 0.6] : 1 }} 
                 transition={{ repeat: Infinity, duration: 2 }}
                 className={cn("w-2.5 h-2.5 rounded-full shadow-[0_0_8px]", isProcessing ? "bg-amber-500 shadow-amber-400" : "bg-emerald-500 shadow-emerald-400")} 
               />
               <span className="text-[11px] font-black text-slate-600 uppercase tracking-widest">{statusMsg}</span>
            </div>
            <div className="flex items-center gap-6">
               <div className="flex flex-col">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter opacity-70">Active Model</span>
                  <span className="text-[11px] font-black text-slate-900 uppercase tracking-tight">{model}</span>
               </div>
               <div className="w-[1px] h-6 bg-slate-200" />
               <div className="flex flex-col">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter opacity-70">Context Mode</span>
                  <span className="text-[11px] font-black text-indigo-600 uppercase tracking-tight">{selectedContext.toUpperCase()}</span>
               </div>
            </div>
          </div>

          <div className="flex gap-4">
             <button 
               onClick={() => setEditorMode(prev => prev === 'edit' ? 'preview' : 'edit')}
               className="flex items-center gap-3 px-6 py-3 bg-white border border-slate-200 rounded-2xl text-[10px] font-black uppercase text-slate-600 hover:border-blue-400 transition-all shadow-sm active:scale-95"
             >
               {editorMode === 'edit' ? <FileText className="w-3.5 h-3.5" /> : <BookOpen className="w-3.5 h-3.5" />}
               VIEW: {editorMode === 'edit' ? 'RESULT' : 'SOURCE'}
             </button>
             <button 
               onClick={() => downloadFile(outputMd, `GASA_Export_${new Date().toISOString().slice(0,10)}.md`, 'text/markdown')}
               className="flex items-center gap-3 px-7 py-3 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-black/10 hover:bg-black transition-all active:scale-95"
             >
               <Download className="w-3.5 h-3.5 text-blue-400" /> EXPORT
             </button>
          </div>
        </header>

        {/* Content Layout */}
        <div className="flex-1 flex overflow-hidden">
          {/* Note Keeper / Editor Area */}
          <div className="w-[480px] border-r border-slate-200/50 bg-[#f1f5f9]/30 flex flex-col p-8 space-y-6 shrink-0 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-10 opacity-[0.02] -rotate-12 pointer-events-none">
               <FileCode className="w-64 h-64" />
            </div>

            <div className="bg-white/70 backdrop-blur-xl border border-white rounded-[2.5rem] flex-1 flex flex-col shadow-xl shadow-slate-200/50 relative z-10">
               {(activeTab === 'notes' || activeTab === 'pdf') && (
                 <>
                   <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                     <span className="text-[11px] font-black text-slate-800 uppercase tracking-tight">Active Note Keeper</span>
                     <Clipboard className="w-4 h-4 text-slate-300" />
                   </div>
                   <textarea 
                     value={notesInput}
                     onChange={e => setNotesInput(e.target.value)}
                     className="flex-1 w-full bg-transparent p-7 text-xs font-semibold text-slate-600 leading-relaxed outline-none resize-none"
                     placeholder="Drop technical notes, clinical snippets, or regulatory data for processing..."
                   />
                 </>
               )}
               {activeTab === 'agents' && (
                 <>
                   <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                     <span className="text-[11px] font-black text-slate-800 uppercase tracking-tight">Agents Configuration (YAML)</span>
                     <FileCode className="w-4 h-4 text-slate-300" />
                   </div>
                   <textarea 
                     value={agentsYaml}
                     onChange={e => setAgentsYaml(e.target.value)}
                     className="flex-1 w-full bg-transparent p-7 text-[11px] font-mono font-bold text-blue-800 leading-relaxed outline-none resize-none"
                     spellCheck={false}
                   />
                 </>
               )}
               {activeTab === 'skills' && (
                 <>
                   <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                     <span className="text-[11px] font-black text-slate-800 uppercase tracking-tight">Skill Manifest (Markdown)</span>
                     <BookMarked className="w-4 h-4 text-slate-300" />
                   </div>
                   <textarea 
                     value={skillMd}
                     onChange={e => setSkillMd(e.target.value)}
                     className="flex-1 w-full bg-transparent p-7 text-[11px] font-medium text-slate-700 leading-relaxed outline-none resize-none"
                     spellCheck={false}
                   />
                 </>
               )}
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div className="bg-white/60 p-5 rounded-3xl border border-white shadow-sm flex flex-col justify-center">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 opacity-60">Complexity</span>
                  <div className="flex items-center gap-3">
                     <span className="text-xl font-black text-slate-900">{stats.complexity}.0</span>
                     <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div animate={{ width: `${stats.complexity * 10}%` }} className="h-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
                     </div>
                  </div>
               </div>
               <div className="bg-white/60 p-5 rounded-3xl border border-white shadow-sm flex flex-col justify-center">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 opacity-60">Token Yield</span>
                  <p className="text-xl font-black text-slate-900 tracking-tighter">{stats.tokens.toLocaleString()}</p>
               </div>
            </div>
          </div>

          {/* Render Area */}
          <div className="flex-1 overflow-hidden relative bg-[#f8fafc]">
            <AnimatePresence mode="wait">
              {editorMode === 'preview' ? (
                <motion.div 
                  key="preview" 
                  initial={{ opacity: 0, scale: 0.98 }} 
                  animate={{ opacity: 1, scale: 1 }} 
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="w-full h-full overflow-y-auto p-12 lg:p-24 custom-scrollbar"
                >
                  <div className="max-w-3xl mx-auto">
                    <article className="prose prose-slate prose-lg max-w-none prose-headings:font-black prose-headings:tracking-tighter prose-p:leading-relaxed prose-table:border prose-table:rounded-[2rem] prose-table:overflow-hidden prose-img:rounded-[2rem] prose-blockquote:border-l-4 prose-blockquote:border-blue-500 prose-blockquote:bg-blue-50/30 prose-blockquote:py-4 prose-blockquote:px-8 prose-blockquote:rounded-r-2xl prose-strong:text-blue-700">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {outputMd}
                      </ReactMarkdown>
                    </article>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="editor" 
                  initial={{ opacity: 0, x: 20 }} 
                  animate={{ opacity: 1, x: 0 }} 
                  exit={{ opacity: 0, x: 20 }}
                  className="w-full h-full p-8"
                >
                  <div className="w-full h-full bg-white border border-slate-200 rounded-[3rem] shadow-2xl overflow-hidden relative">
                    <div className="absolute top-0 left-0 right-0 h-10 bg-slate-50 border-b border-slate-100 flex items-center px-6 gap-2">
                       <div className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                       <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Source Editor - {model} Output</span>
                    </div>
                    <textarea 
                      value={outputMd}
                      onChange={e => setOutputMd(e.target.value)}
                      className="w-full h-full p-10 pt-16 font-mono text-sm text-slate-700 bg-transparent outline-none resize-none leading-relaxed"
                      spellCheck={false}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Interaction Log Overlay */}
            <div className={cn("absolute bottom-6 right-6 z-50 flex flex-col transition-all duration-500 ease-in-out", isLogOpen ? "w-[400px]" : "w-auto")}>
              <div className="bg-slate-900 border-2 border-indigo-500/50 rounded-[2.5rem] shadow-2xl overflow-hidden">
                <button 
                  onClick={() => setIsLogOpen(!isLogOpen)}
                  className="w-full px-6 py-4 flex items-center justify-between text-white/80 hover:text-white transition-colors"
                >
                   <div className="flex items-center gap-3">
                      <Terminal className="w-4 h-4 text-blue-400" />
                      <span className="text-[10px] font-black uppercase tracking-[0.2em]">{isLogOpen ? "Agent Trace Logs" : "System Logs"}</span>
                      {isProcessing && <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity }} className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                   </div>
                   <ChevronRight className={cn("w-4 h-4 transition-transform", isLogOpen ? "rotate-90" : "rotate-0")} />
                </button>

                <AnimatePresence>
                  {isLogOpen && (
                    <motion.div initial={{ height: 0 }} animate={{ height: 320 }} exit={{ height: 0 }} className="px-6 pb-6 overflow-y-auto font-mono text-[10px] text-slate-300 space-y-2.5 custom-scrollbar-dark">
                      {logs.map((l, i) => (
                        <div key={i} className="flex gap-3 border-l border-white/5 pl-3 py-1 hover:bg-white/5 transition-colors">
                           <span className="text-slate-500 opacity-50 select-none">#</span>
                           <p className="leading-relaxed">{l}</p>
                        </div>
                      ))}
                      <div ref={logEndRef} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Floating Meta Indicator */}
      <div className="fixed bottom-10 right-1/2 translate-x-1/2 z-[60] pointer-events-none flex items-center gap-6">
        <motion.div 
          animate={isProcessing ? { y: 0, opacity: 1 } : { y: 100, opacity: 0 }}
          className="bg-slate-900/40 backdrop-blur-3xl border border-white/20 py-4 px-10 rounded-full shadow-2xl flex items-center gap-6"
        >
          <div className="relative">
            <Loader2 className="w-6 h-6 text-white animate-spin" />
            <div className="absolute inset-0 bg-blue-500 rounded-full animate-ping opacity-30" />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-white uppercase tracking-widest">{statusMsg}</span>
            <span className="text-[8px] font-mono text-slate-300 italic opacity-60">Engine Load: 84% • Pipeline Active</span>
          </div>
        </motion.div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        .custom-scrollbar-dark::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar-dark::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar-dark::-webkit-scrollbar-thumb { background: #334155; border-radius: 10px; }
      `}</style>
    </div>
  );
}
