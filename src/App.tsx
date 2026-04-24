/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import 'katex/dist/katex.min.css';
import { InlineMath, BlockMath } from 'react-katex';
import { v4 as uuidv4 } from 'uuid';
import { Search, Plus, Save, Trash2, ChevronRight, ChevronDown, CheckCircle, AlertCircle, Sparkles, BookOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MathNode, NodeType, EquationTemplate } from './types/math';
import { nodeToLatex } from './lib/mathConverter';
import { INITIAL_EQUATIONS } from './data/equations';
import { validateEquation } from './services/geminiService';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { useFirebase } from './components/FirebaseProvider';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const { user, equations: dbEquations, saveEquation, deleteEquation, signIn, signOut, loading: firebaseLoading } = useFirebase();

  const allEquations = useMemo(() => {
    // Combine built-in templates with user's saved equations
    // Prefer ID uniqueness
    const ids = new Set(dbEquations.map(e => e.id));
    const filteredInitial = INITIAL_EQUATIONS.filter(e => !ids.has(e.id));
    return [...filteredInitial, ...dbEquations];
  }, [dbEquations]);

  const saveEquationToDB = async () => {
    if (!currentEquation) return;
    if (!user) {
      alert("Please sign in to save equations to the cloud.");
      signIn();
      return;
    }
    
    const name = prompt("Enter a name for this equation:") || "My Construction";
    const topic = prompt("Enter a topic (e.g., Algebra, Calculus):") || "Uncategorized";
    
    try {
      await saveEquation({
        name,
        topic,
        difficulty: 'Intermediate',
        type: 'Equation',
        structure: currentEquation
      });
      alert("Saved to cloud!");
    } catch (e) {
      console.error(e);
      alert("Failed to save.");
    }
  };
  const [currentEquation, setCurrentEquation] = useState<MathNode | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<{ isValid: boolean; explanation: string; suggestions: string[] } | null>(null);
  const [expandedTopics, setExpandedTopics] = useState<string[]>(['Algebra']);
  const [selectedPath, setSelectedPath] = useState<string[]>([]);

  const topics = useMemo(() => {
    const t = new Set(allEquations.map(e => e.topic));
    return Array.from(t);
  }, [allEquations]);

  const [filterDifficulty, setFilterDifficulty] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All');

  const filteredEquations = useMemo(() => {
    return allEquations.filter(eq => {
      const matchesSearch = eq.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            eq.topic.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDifficulty = filterDifficulty === 'All' || eq.difficulty === filterDifficulty;
      return matchesSearch && matchesDifficulty;
    });
  }, [allEquations, searchTerm, filterDifficulty]);

  const handleSelectEquation = (eq: EquationTemplate) => {
    // Deep clone the structure to avoid accidental mutations to templates
    const cloneNode = (node: MathNode): MathNode => ({
      ...node,
      id: uuidv4(),
      children: node.children?.map(cloneNode)
    });
    setCurrentEquation(cloneNode(eq.structure));
    setSelectedNodeId(null);
    setValidationResult(null);
  };

  const createNewEquation = () => {
    setCurrentEquation({
      id: uuidv4(),
      type: 'root',
      children: [{ id: uuidv4(), type: 'placeholder' }]
    });
    setSelectedNodeId(null);
    setValidationResult(null);
  };

  const updateNode = (root: MathNode, nodeId: string, newNode: Partial<MathNode>): MathNode => {
    if (root.id === nodeId) {
      return { ...root, ...newNode };
    }
    if (root.children) {
      return {
        ...root,
        children: root.children.map(child => updateNode(child, nodeId, newNode))
      };
    }
    return root;
  };

  const expandNode = (type: NodeType) => {
    if (!currentEquation || !selectedNodeId) return;

    let newNode: Partial<MathNode> = { type };
    
    switch (type) {
      case 'fraction':
      case 'power':
      case 'subscript':
        newNode.children = [
          { id: uuidv4(), type: 'placeholder' },
          { id: uuidv4(), type: 'placeholder' }
        ];
        break;
      case 'sqrt':
      case 'parens':
        newNode.children = [
          { id: uuidv4(), type: 'placeholder' }
        ];
        break;
      case 'sum':
      case 'integral':
      case 'limit':
        newNode.children = [
          { id: uuidv4(), type: 'placeholder' },
          { id: uuidv4(), type: 'placeholder' },
          { id: uuidv4(), type: 'placeholder' }
        ];
        break;
      case 'root':
        newNode.children = [
          { id: uuidv4(), type: 'placeholder' }
        ];
        break;
    }

    const updated = updateNode(currentEquation, selectedNodeId, newNode);
    setCurrentEquation(updated);
  };

  const addNodeToSequence = (value?: string, type: NodeType = 'text') => {
    if (!currentEquation || !selectedNodeId) return;

    const findAndAppend = (node: MathNode): MathNode => {
      if (node.id === selectedNodeId) {
        if (node.type === 'root') {
          return {
            ...node,
            children: [...(node.children || []), { id: uuidv4(), type, value }]
          };
        }
        if (node.type === 'placeholder') {
           return { ...node, type, value };
        }
        // If it's a leaf, we might want to wrap it or replace it?
        if (node.type === 'text') {
          return { ...node, value: (node.value || '') + (value || '') };
        }
        return node;
      }
      if (node.children) {
        return { ...node, children: node.children.map(findAndAppend) };
      }
      return node;
    };

    setCurrentEquation(findAndAppend(currentEquation));
  };

  const handleValidate = async () => {
    if (!currentEquation) return;
    setIsValidating(true);
    try {
      const latex = nodeToLatex(currentEquation);
      const result = await validateEquation(latex);
      setValidationResult(result);
    } catch (e) {
      console.error(e);
    } finally {
      setIsValidating(false);
    }
  };

  const toggleTopic = (topic: string) => {
    setExpandedTopics(prev => 
      prev.includes(topic) ? prev.filter(t => t !== topic) : [...prev, topic]
    );
  };

  const [activeTab, setActiveTab] = useState<'library' | 'builder' | 'analysis'>('builder');

  const renderNodeTree = (node: MathNode, depth: number = 0) => {
    const isSelected = selectedNodeId === node.id;
    return (
      <div key={node.id} className="ml-2">
        <button 
          onClick={() => setSelectedNodeId(node.id)}
          className={cn(
            "w-full text-left px-2 py-1 rounded text-[11px] font-mono group flex items-center gap-2",
            isSelected ? "bg-blue-600 text-white" : "hover:bg-neutral-100 text-neutral-600"
          )}
        >
          <div className={cn("w-2 h-2 rounded-full", node.type === 'placeholder' ? "bg-orange-400" : "bg-neutral-300")} />
          <span>{node.type}</span>
          {node.value && <span className="opacity-60">({node.value})</span>}
        </button>
        {node.children && node.children.length > 0 && (
          <div className="border-l border-neutral-100 ml-2 mt-1 space-y-1">
            {node.children.map(child => renderNodeTree(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex h-screen overflow-hidden text-[14px] font-sans selection:bg-blue-100 bg-[#f8fafc]">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-[#e2e8f0] flex items-center justify-between px-4 lg:px-6 z-50">
        <div className="flex items-center gap-4 lg:gap-8">
          <div className="text-xl font-black tracking-tighter text-[#2563eb]">AXIOM</div>
          <div className="relative w-96 hidden lg:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]" size={14} />
            <input 
              type="text" 
              placeholder="Search equations by topic, type or difficulty..." 
              className="w-full pl-9 pr-4 py-2 bg-[#f1f5f9] border border-[#e2e8f0] rounded-md outline-none focus:ring-2 focus:ring-[#2563eb]/10 focus:border-[#2563eb] transition-all text-[13px]"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
             onClick={handleValidate}
             disabled={isValidating || !currentEquation}
             className="px-4 py-2 rounded-md text-[#2563eb] hover:bg-[#eff6ff] transition-all font-semibold text-[13px] disabled:opacity-30"
          >
            {isValidating ? 'Validating...' : 'Verify Logic'}
          </button>
          <button 
            onClick={saveEquationToDB}
            disabled={!currentEquation}
            className="px-4 py-2 bg-[#2563eb] text-white rounded-md hover:bg-blue-700 transition-all font-semibold text-[13px] shadow-sm active:scale-95 disabled:opacity-50"
          >
            Save Equation
          </button>
        </div>
      </header>

      {/* Main Grid Layout */}
      <div className="flex-1 flex flex-col lg:grid lg:grid-cols-[240px_1fr_280px] pt-16 pb-24 md:pb-10 lg:pb-10 h-full overflow-hidden">
        {/* Left Sidebar: Classification (Mobile: Shown if activeTab === library) */}
        <aside className={cn(
          "bg-white border-r border-[#e2e8f0] flex-col overflow-hidden",
          activeTab === 'library' ? "flex" : "hidden lg:flex"
        )}>
          <div className="p-5 flex-1 overflow-y-auto custom-scrollbar">
            <div className="text-[11px] uppercase font-bold text-[#64748b] tracking-wider mb-4">Classification</div>
            
            <div className="space-y-1">
              {topics.map(topic => (
                <div key={topic}>
                  <button 
                    onClick={() => toggleTopic(topic)}
                    className={cn(
                      "w-full flex items-center gap-2 px-2 py-1.5 rounded text-[13px] transition-colors",
                      expandedTopics.includes(topic) ? "text-[#1e293b] font-semibold" : "text-[#475569] hover:bg-neutral-50"
                    )}
                  >
                    <ChevronRight size={14} className={cn("transition-transform", expandedTopics.includes(topic) && "rotate-90")} />
                    {topic}
                  </button>
                  
                  <AnimatePresence initial={false}>
                    {expandedTopics.includes(topic) && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden ml-4 pl-2 border-l border-[#e2e8f0]"
                      >
                        {filteredEquations.filter(e => e.topic === topic).map(eq => (
                          <button 
                            key={eq.id}
                            onClick={() => handleSelectEquation(eq)}
                            className={cn(
                              "w-full text-left px-2 py-1.5 rounded text-[13px] transition-all",
                              currentEquation?.id === eq.structure.id ? "bg-[#eff6ff] text-[#2563eb] font-semibold" : "text-[#64748b] hover:bg-neutral-50"
                            )}
                          >
                            {eq.name}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>

            <div className="mt-8 text-[11px] uppercase font-bold text-[#64748b] tracking-wider mb-4">Filters</div>
            <div className="space-y-2">
               <div className="text-[12px] text-[#475569] px-2 py-1 bg-neutral-50 rounded">Topic: {searchTerm || 'Any'}</div>
               <div className="flex flex-wrap gap-1">
                {['All', 'Beginner', 'Intermediate', 'Advanced'].map(d => (
                  <button 
                    key={d}
                    onClick={() => setFilterDifficulty(d as any)}
                    className={cn(
                      "px-2 py-1 rounded text-[10px] font-bold uppercase tracking-widest transition-all",
                      filterDifficulty === d ? "bg-[#2563eb] text-white" : "bg-white border border-[#e2e8f0] text-[#64748b] hover:border-neutral-300"
                    )}
                  >
                    {d}
                  </button>
                ))}
               </div>
            </div>
          </div>

          <div className="p-4 border-t border-neutral-100 bg-neutral-50/50">
             {!user ? (
               <button onClick={signIn} className="w-full text-[12px] font-bold text-[#2563eb] hover:underline transition-all">Sign in for Cloud Storage</button>
             ) : (
               <div className="flex items-center gap-2">
                 <img src={user.photoURL || ''} className="w-5 h-5 rounded-full" referrerPolicy="no-referrer" />
                 <span className="text-[11px] font-semibold text-[#1e293b] truncate flex-1">{user.displayName}</span>
                 <button onClick={signOut} className="text-[10px] text-[#64748b] hover:text-red-500 font-bold uppercase">Out</button>
               </div>
             )}
          </div>
        </aside>

        {/* Center Builder Area (Mobile: Shown if activeTab === builder) */}
        <section className={cn(
          "flex-col p-4 lg:p-6 gap-6 overflow-y-auto",
          activeTab === 'builder' ? "flex" : "hidden lg:flex"
        )}>
          {currentEquation ? (
            <>
              <div className="flex-1 min-h-[250px] lg:min-h-[300px] bg-white rounded-xl border border-[#e2e8f0] shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05)] flex flex-col items-center justify-center relative group">
                <div className="text-3xl lg:text-5xl text-[#1e293b] math-font transition-transform group-hover:scale-105 duration-500 p-4 text-center">
                  <BlockMath math={nodeToLatex(currentEquation)} />
                </div>
                <div className="absolute bottom-6 text-[#64748b] text-[11px] lg:text-[13px] hidden sm:block">Click elements to expand using patterns</div>
              </div>

              <div className="bg-white rounded-xl border border-[#e2e8f0] p-4 flex flex-col gap-4 sticky bottom-0 z-10 lg:relative lg:z-auto">
                <div className="text-[11px] font-bold text-[#64748b] uppercase tracking-wider">Palette</div>
                <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-12 gap-2">
                   {[
                     { type: 'fraction', tex: '\\frac{x}{y}' },
                     { type: 'power', tex: 'x^n' },
                     { type: 'subscript', tex: 'x_n' },
                     { type: 'sqrt', tex: '\\sqrt{x}' },
                     { type: 'sum', tex: '\\sum' },
                     { type: 'integral', tex: '\\int' },
                     { type: 'limit', tex: '\\lim' },
                     { type: 'parens', tex: '(x)' },
                     { type: 'derivative', tex: '\\frac{d}{dx}' },
                     { value: '=', label: '=' },
                     { value: '<', label: '<' },
                     { value: '>', label: '>' },
                   ].map((tool, i) => (
                     <button 
                       key={i}
                       onClick={() => tool.type ? expandNode(tool.type as NodeType) : addNodeToSequence(tool.value)}
                       className="aspect-square flex items-center justify-center bg-[#f8fafc] border border-[#e2e8f0] rounded-md hover:border-[#2563eb] hover:bg-[#eff6ff] transition-all text-xl"
                     >
                       <InlineMath math={tool.tex || tool.label || ''} />
                     </button>
                   ))}
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {['x', 'y', 'z', 'a', 'b', 'c', 'n', 'k', 'i', 'e', '\\pi', '+', '-', '*', '/', '^'].map(sym => (
                    <button 
                      key={sym}
                      onClick={() => addNodeToSequence(sym)}
                      className="px-3 py-1 bg-white border border-[#e2e8f0] rounded text-[14px] hover:border-[#2563eb] transition-all"
                    >
                      <InlineMath math={sym} />
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center bg-white rounded-xl border border-[#e2e8f0] border-dashed">
              <Plus size={48} className="text-[#e2e8f0] mb-4" />
              <div className="font-bold text-[#1e293b]">Start a new construction</div>
              <button 
                onClick={createNewEquation}
                className="mt-4 px-6 py-2 bg-[#2563eb] text-white rounded-md font-bold text-[13px]"
              >
                New Canvas
              </button>
            </div>
          )}
        </section>

        {/* Right Sidebar: Analysis & Recent (Mobile: Shown if activeTab === analysis) */}
        <aside className={cn(
          "bg-white border-l border-[#e2e8f0] flex-col overflow-hidden",
          activeTab === 'analysis' ? "flex" : "hidden lg:flex"
        )}>
          <div className="p-5 flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-6">
            <div>
              <div className="text-[11px] uppercase font-bold text-[#64748b] tracking-wider mb-4">Structure Navigator</div>
              <div className="p-3 bg-[#f8fafc] rounded-lg border border-[#e2e8f0] max-h-[300px] overflow-y-auto custom-scrollbar">
                {currentEquation ? renderNodeTree(currentEquation) : <div className="text-[12px] text-[#64748b]">No active session</div>}
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase font-bold text-[#64748b] tracking-wider mb-4">Saved / Recent</div>
              <div className="space-y-3">
                {allEquations.slice(0, 5).map(eq => (
                  <button 
                    key={eq.id}
                    onClick={() => handleSelectEquation(eq)}
                    className="w-full text-left p-3 border border-[#e2e8f0] rounded-lg hover:border-[#2563eb] transition-all group active:scale-[0.98]"
                  >
                    <div className={cn(
                      "text-[10px] px-1.5 py-0.5 rounded-full inline-block font-bold mb-2",
                      eq.difficulty === 'Beginner' ? "bg-[#dcfce7] text-[#166534]" : 
                      eq.difficulty === 'Intermediate' ? "bg-[#fef3c7] text-[#92400e]" : "bg-[#fee2e2] text-[#991b1b]"
                    )}>
                      {eq.difficulty}
                    </div>
                    <div className="font-serif text-[16px] mb-1 truncate px-1">
                      <InlineMath math={nodeToLatex(eq.structure)} />
                    </div>
                    <div className="text-[11px] text-[#64748b] truncate">{eq.name} • {eq.topic}</div>
                  </button>
                ))}
              </div>
            </div>

            {validationResult && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className={cn(
                  "p-4 rounded-lg border mb-2",
                  validationResult.isValid ? "bg-[#dcfce7] border-[#b9f6ca] text-[#166534]" : "bg-[#fff2f2] border-[#fecaca] text-[#991b1b]"
                )}
              >
                <div className="flex items-center gap-2 mb-2">
                  {validationResult.isValid ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
                  <span className="font-bold text-[12px]">Logic Result</span>
                </div>
                <p className="text-[12px] leading-relaxed mb-3">{validationResult.explanation}</p>
                <div className="space-y-1">
                  {validationResult.suggestions.slice(0, 2).map((s, i) => (
                    <div key={i} className="text-[11px] opacity-80">• {s}</div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile Nav Bar */}
      <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-[#e2e8f0] flex lg:hidden items-center justify-around px-4 z-50">
        {[
          { id: 'library', icon: BookOpen, label: 'Library' },
          { id: 'builder', icon: Plus, label: 'Builder' },
          { id: 'analysis', icon: Sparkles, label: 'Analysis' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id as any)}
            className={cn(
              "flex flex-col items-center gap-1 transition-all",
              activeTab === item.id ? "text-[#2563eb]" : "text-[#64748b]"
            )}
          >
            <item.icon size={20} fill={activeTab === item.id ? "currentColor" : "none"} />
            <span className="text-[10px] font-bold uppercase tracking-widest">{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Footer (Desktop Only) */}
      <footer className="fixed bottom-0 left-0 right-0 h-10 bg-white border-t border-[#e2e8f0] hidden lg:flex items-center justify-between px-6 text-[12px] text-[#64748b] z-50">
        <div className="flex items-center gap-4">
          <div className={cn("flex items-center gap-1 font-bold", validationResult?.isValid ? "text-[#10b981]" : "text-[#64748b]")}>
             <CheckCircle size={14} />
             {validationResult?.isValid ? 'Logic Validated' : 'Validation Idle'}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span>LaTeX Syntax Compatible</span>
          <span className="w-px h-3 bg-[#e2e8f0]" />
          <span>UTF-8 Encoding</span>
        </div>
      </footer>
    </div>
  );
}
