import React, { useState, useEffect } from 'react';
import { QuestionCard, ReflectionEntry, AppState, ViewMode, VoiceOption } from './types';
import { INITIAL_QUESTIONS, CATEGORY_LABELS, VOICE_OPTIONS } from './constants';
import { generateInsight, generateNewQuestion } from './services/geminiService';
import { SparklesIcon, RefreshCwIcon, HistoryIcon, SendIcon, MoonIcon, CookieIcon, StarSticker, HeartSticker } from './components/Icons';
import { HistoryDrawer } from './components/HistoryDrawer';
import { LiveSession } from './components/LiveSession';

const App: React.FC = () => {
    // Navigation State
    const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.HOME);
    
    // Card Feature State
    const [appState, setAppState] = useState<AppState>(AppState.IDLE);
    const [currentCard, setCurrentCard] = useState<QuestionCard | null>(null);
    const [reflection, setReflection] = useState('');
    const [history, setHistory] = useState<ReflectionEntry[]>([]);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [aiInsight, setAiInsight] = useState<string | null>(null);

    // Live Voice State
    const [selectedVoice, setSelectedVoice] = useState<VoiceOption | null>(null);
    const [showVoiceSelector, setShowVoiceSelector] = useState(false);

    // Load history
    useEffect(() => {
        const saved = localStorage.getItem('soulchat_history');
        if (saved) {
            try {
                setHistory(JSON.parse(saved));
            } catch (e) {
                console.error("Failed to parse history");
            }
        }
    }, []);

    // Save history
    useEffect(() => {
        localStorage.setItem('soulchat_history', JSON.stringify(history));
    }, [history]);

    const handleDraw = async () => {
        setAppState(AppState.SHAKING);
        setViewMode(ViewMode.CARD_DRAW);
        
        setTimeout(async () => {
            const randomIndex = Math.floor(Math.random() * INITIAL_QUESTIONS.length);
            setCurrentCard(INITIAL_QUESTIONS[randomIndex]);
            setAppState(AppState.REVEALED);
            setReflection('');
            setAiInsight(null);
        }, 800);
    };

    const handleDrawNewAi = async () => {
        setAppState(AppState.SHAKING);
        setViewMode(ViewMode.CARD_DRAW);
        try {
            const newCard = await generateNewQuestion();
            setCurrentCard(newCard);
            setAppState(AppState.REVEALED);
            setReflection('');
            setAiInsight(null);
        } catch (e) {
            handleDraw(); 
        }
    };

    const handleSubmitReflection = async () => {
        if (!currentCard || !reflection.trim()) return;

        setAppState(AppState.ANALYZING);
        
        try {
            const insight = await generateInsight(currentCard.text, reflection);
            setAiInsight(insight);
            
            const newEntry: ReflectionEntry = {
                id: Date.now().toString(),
                timestamp: Date.now(),
                question: currentCard,
                userReflection: reflection,
                aiInsight: insight
            };
            
            setHistory(prev => [...prev, newEntry]);
            setAppState(AppState.COMPLETED);
        } catch (e) {
            console.error(e);
            setAppState(AppState.COMPLETED);
        }
    };

    const handleReset = () => {
        setAppState(AppState.IDLE);
        setCurrentCard(null);
        setReflection('');
        setAiInsight(null);
        setViewMode(ViewMode.HOME);
        setShowVoiceSelector(false);
    };

    const handleCookieClick = () => {
        setShowVoiceSelector(true);
    };

    const startLiveSession = (voice: VoiceOption) => {
        setSelectedVoice(voice);
        setViewMode(ViewMode.LIVE_CHAT);
        setShowVoiceSelector(false);
    };

    const handleSwitchVoice = () => {
        setSelectedVoice(null);
        setViewMode(ViewMode.HOME);
        // Important: Open selector immediately upon returning to home
        setShowVoiceSelector(true);
    };

    // Components for the Moon and Cookie shapes
    const MoonPlanet = ({ onClick }: { onClick: () => void }) => (
        <div 
            onClick={onClick}
            className="relative w-72 h-72 lg:w-96 lg:h-96 rounded-full cursor-pointer group transition-all duration-700 animate-float"
        >
            {/* Glow */}
            <div className="absolute inset-0 rounded-full bg-blue-100/10 blur-3xl group-hover:bg-blue-100/30 transition-all duration-700"></div>
            
            {/* The Moon Body */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#E2E8F0] via-[#CBD5E1] to-[#94A3B8] shadow-[inset_-20px_-20px_50px_rgba(0,0,0,0.2),0_0_30px_rgba(255,255,255,0.1)] group-hover:scale-105 transition-transform duration-700 overflow-hidden border border-white/20">
                
                {/* Craters */}
                <div className="absolute top-[20%] left-[25%] w-12 h-12 rounded-full bg-[#94A3B8]/20 shadow-inner"></div>
                <div className="absolute top-[50%] left-[60%] w-8 h-8 rounded-full bg-[#94A3B8]/30 shadow-inner"></div>
                <div className="absolute bottom-[30%] left-[30%] w-16 h-16 rounded-full bg-[#94A3B8]/20 shadow-inner"></div>
                <div className="absolute top-[15%] right-[20%] w-6 h-6 rounded-full bg-[#94A3B8]/20 shadow-inner"></div>
                
                {/* Content Overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-700 z-10 p-6 text-center opacity-80 group-hover:opacity-100 transition-opacity">
                    <MoonIcon className="w-12 h-12 mb-2 text-slate-600 opacity-80" />
                    <h3 className="text-4xl font-hand mb-2 text-slate-800 tracking-widest">谧月</h3>
                    <p className="font-serif text-sm text-slate-600 mb-6">自我探索 · 抽卡</p>
                    <span className="px-5 py-1.5 rounded-full border border-slate-500/30 text-xs font-serif group-hover:bg-white/50 transition-colors">
                        点击进入
                    </span>
                </div>
            </div>
            
            {/* Orbiting Elements */}
            <div className="absolute -inset-4 border border-white/5 rounded-full animate-spin-slow pointer-events-none">
                <div className="absolute top-1/2 -right-1 w-2 h-2 bg-white rounded-full shadow-glow"></div>
            </div>
        </div>
    );

    const CookiePlanet = ({ onClick }: { onClick: () => void }) => (
        <div 
            onClick={onClick}
            className="relative w-72 h-72 lg:w-96 lg:h-96 cursor-pointer group transition-all duration-700 animate-float-delayed"
        >
             {/* Glow */}
             <div className="absolute inset-0 rounded-full bg-orange-200/10 blur-3xl group-hover:bg-orange-200/20 transition-all duration-700"></div>

             {/* The Cookie Body (SVG Shape) */}
             <div className="absolute inset-0 flex items-center justify-center group-hover:scale-105 transition-transform duration-700">
                <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-2xl">
                    <defs>
                        <radialGradient id="cookieGradient" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                            <stop offset="0%" stopColor="#FDE68A" />
                            <stop offset="100%" stopColor="#D97706" />
                        </radialGradient>
                        <filter id="noise">
                            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
                        </filter>
                    </defs>
                    {/* Wavy/Scalloped Shape */}
                    <path 
                        d="M100 10 
                           C 110 10, 120 20, 125 25
                           C 135 25, 145 20, 155 25
                           C 165 30, 170 40, 175 50
                           C 185 55, 190 65, 190 75
                           C 195 85, 185 95, 190 105
                           C 190 115, 195 125, 190 135
                           C 185 145, 175 150, 170 160
                           C 160 170, 150 175, 140 180
                           C 130 185, 120 180, 110 185
                           C 100 190, 90 185, 80 185
                           C 70 185, 60 190, 50 180
                           C 40 175, 30 170, 25 160
                           C 15 150, 20 140, 15 130
                           C 10 120, 5 110, 10 100
                           C 10 90, 5 80, 10 70
                           C 15 60, 25 55, 30 45
                           C 40 35, 50 30, 60 25
                           C 70 15, 80 15, 90 10
                           Z"
                        fill="url(#cookieGradient)"
                        stroke="#B45309"
                        strokeWidth="2"
                    />
                    
                    {/* Chips */}
                    <circle cx="60" cy="70" r="5" fill="#78350F" opacity="0.6" />
                    <circle cx="120" cy="50" r="6" fill="#78350F" opacity="0.6" />
                    <circle cx="150" cy="110" r="7" fill="#78350F" opacity="0.6" />
                    <circle cx="90" cy="130" r="5" fill="#78350F" opacity="0.6" />
                    <circle cx="50" cy="140" r="4" fill="#78350F" opacity="0.6" />
                    <circle cx="130" cy="150" r="5" fill="#78350F" opacity="0.6" />
                </svg>

                {/* Content Overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-amber-900 z-10 p-6 text-center opacity-90 group-hover:opacity-100 transition-opacity">
                    <HeartSticker className="w-10 h-10 mb-2 text-amber-700 opacity-80" />
                    <h3 className="text-4xl font-hand mb-2 text-amber-900 tracking-widest">酥心</h3>
                    <p className="font-serif text-sm text-amber-800 mb-6">温暖陪伴 · 对话</p>
                    <span className="px-5 py-1.5 rounded-full border border-amber-800/30 text-xs font-serif group-hover:bg-amber-100/50 transition-colors">
                        点击倾诉
                    </span>
                </div>
             </div>
        </div>
    );

    const renderHome = () => (
        <div className="relative w-full flex flex-col items-center justify-center min-h-[70vh]">
            
            {/* Title Section */}
            <div className="text-center mb-16 relative z-10 animate-fade-in">
                <h2 className="text-7xl font-hand text-transparent bg-clip-text bg-gradient-to-r from-blue-200 via-purple-200 to-orange-200 drop-shadow-lg mb-4">
                    谧月酥心
                </h2>
                <p className="text-slate-300 text-lg font-serif tracking-widest opacity-80">
                    在静谧中探索，在温暖中治愈
                </p>
            </div>

            {/* Planets Layout */}
            <div className="flex flex-col lg:flex-row items-center justify-center gap-16 lg:gap-32 w-full max-w-6xl relative z-10">
                
                {/* Left: Moon */}
                <MoonPlanet onClick={handleDraw} />

                {/* Connection Line (Desktop) */}
                <div className="hidden lg:block absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-[1px] bg-gradient-to-r from-blue-300/20 to-orange-300/20"></div>

                {/* Right: Cookie */}
                <CookiePlanet onClick={handleCookieClick} />

            </div>

            {/* Voice Selector Modal */}
            {showVoiceSelector && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => setShowVoiceSelector(false)}>
                    <div className="bg-[#FFF8E7] rounded-[2rem] p-8 max-w-md w-full mx-4 shadow-2xl relative border-4 border-[#FDE68A] overflow-hidden" onClick={e => e.stopPropagation()}>
                        <div className="absolute top-0 right-0 w-32 h-32 bg-orange-100 rounded-bl-full -mr-8 -mt-8 opacity-50 pointer-events-none"></div>
                        <CookieIcon className="absolute bottom-4 right-4 w-24 h-24 text-orange-200/40 rotate-12" />

                        <h3 className="text-2xl font-hand text-amber-900 mb-2">选择你的陪伴者</h3>
                        <p className="text-amber-700/70 text-sm font-serif mb-6">谁最能温暖你的心？</p>
                        
                        <div className="space-y-3 relative z-10 max-h-[60vh] overflow-y-auto">
                            {VOICE_OPTIONS.map(voice => (
                                <button
                                    key={voice.id}
                                    onClick={() => startLiveSession(voice)}
                                    className="w-full flex items-center gap-4 p-4 rounded-xl bg-white/80 hover:bg-white hover:shadow-md hover:scale-[1.02] transition-all text-left border border-orange-100 group"
                                >
                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-200 to-orange-400 text-white flex items-center justify-center text-lg font-bold font-serif shrink-0 shadow-sm">
                                        {voice.name[0]}
                                    </div>
                                    <div className="flex-1">
                                        <div className="font-bold text-amber-900 font-serif text-lg">{voice.name}</div>
                                        <div className="text-amber-700/60 text-xs font-serif">{voice.description}</div>
                                    </div>
                                    <span className="text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

    const renderCardDraw = () => (
        <div className="flex flex-col items-center justify-center w-full max-w-3xl mx-auto relative min-h-[60vh]">
             {/* IDLE STATE IN MODE */}
             {appState === AppState.IDLE && (
                 <div className="text-center">
                    <button onClick={handleDraw} className="px-8 py-3 bg-white/10 backdrop-blur text-white rounded-full hover:bg-white/20 transition-all font-serif">开始抽取</button>
                 </div>
             )}

            {/* SHAKING STATE */}
            {appState === AppState.SHAKING && (
                <div className="animate-shake mt-20 flex flex-col items-center">
                    <div className="w-64 h-64 bg-gradient-to-br from-slate-200 to-slate-400 rounded-full shadow-[0_0_80px_-10px_rgba(255,255,255,0.4)] flex items-center justify-center relative overflow-hidden animate-pulse">
                         <div className="absolute inset-0 bg-white opacity-20 animate-ping"></div>
                        <MoonIcon className="w-24 h-24 text-slate-600 animate-spin-slow" />
                    </div>
                    <p className="text-center mt-12 text-blue-200 font-hand text-2xl tracking-widest">正在接收月亮的讯号...</p>
                </div>
            )}

            {/* REVEALED / REFLECTING / ANALYZING / COMPLETED */}
            {(appState === AppState.REVEALED || appState === AppState.REFLECTING || appState === AppState.ANALYZING || appState === AppState.COMPLETED) && currentCard && (
                <div className="w-full animate-fade-in relative px-4">
                    <button onClick={handleReset} className="mb-6 flex items-center gap-2 text-slate-400 hover:text-white transition-colors font-serif group">
                        <span className="group-hover:-translate-x-1 transition-transform">←</span> 返回星系
                    </button>
                    
                    {/* The Question Card - Glass Moon Style */}
                    <div className="glass-card bg-slate-900/40 p-10 md:p-14 shadow-2xl relative overflow-hidden transition-all duration-500 rounded-[3rem] border border-slate-700/50">
                        {/* Background Texture */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-[80px] pointer-events-none"></div>
                        <StarSticker className="absolute top-8 right-8 w-6 h-6 text-yellow-200/40 rotate-12" />

                        <div className="flex justify-between items-center mb-10 relative z-10">
                            <span className="text-xs font-bold tracking-widest text-blue-200 uppercase bg-blue-900/30 px-4 py-1.5 rounded-full font-serif border border-blue-500/20">
                                {CATEGORY_LABELS[currentCard.category] || currentCard.category}
                            </span>
                            {currentCard.isAiGenerated && (
                                <div className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-purple-900/40 to-indigo-900/40 rounded-full border border-purple-500/30 shadow-sm animate-pulse-slow">
                                    <SparklesIcon className="w-3.5 h-3.5 text-purple-300" />
                                    <span className="text-xs font-bold bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent font-serif">
                                        宇宙的礼物
                                    </span>
                                </div>
                            )}
                        </div>
                        
                        <h3 className="text-2xl md:text-4xl font-serif text-slate-100 leading-normal mb-12 relative z-10 text-center tracking-wide">
                            {currentCard.text}
                        </h3>

                        {/* Input Area */}
                        {appState !== AppState.COMPLETED ? (
                            <div className="mt-8 pt-8 border-t border-white/10 relative z-10">
                                <label className="block text-sm font-medium text-slate-400 mb-3 ml-1 font-hand text-lg">
                                    在这里写下你的心声...
                                </label>
                                <textarea 
                                    className="w-full bg-black/20 border border-white/5 focus:border-blue-400/30 rounded-3xl p-6 text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all resize-none min-h-[160px] text-lg leading-relaxed font-serif"
                                    placeholder="此刻的想法..."
                                    value={reflection}
                                    onChange={(e) => {
                                        setReflection(e.target.value);
                                        if (appState === AppState.REVEALED) setAppState(AppState.REFLECTING);
                                    }}
                                    disabled={appState === AppState.ANALYZING}
                                />
                                
                                <div className="mt-6 flex justify-end">
                                    <button 
                                        onClick={handleSubmitReflection}
                                        disabled={!reflection.trim() || appState === AppState.ANALYZING}
                                        className="flex items-center gap-2 px-8 py-3 bg-blue-600/80 hover:bg-blue-500 text-white rounded-full font-medium shadow-lg hover:shadow-blue-500/20 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none font-serif backdrop-blur-sm"
                                    >
                                        {appState === AppState.ANALYZING ? (
                                            <>月亮正在倾听... <RefreshCwIcon className="w-4 h-4 animate-spin" /></>
                                        ) : (
                                            <>寄给月亮 <SendIcon className="w-4 h-4" /></>
                                        )}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            /* Completed State */
                            <div className="mt-8 pt-8 border-t border-white/10 relative z-10">
                                <div className="flex items-center gap-2 mb-4">
                                     <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-slate-300">
                                        <span className="text-xs font-bold">YOU</span>
                                     </div>
                                </div>
                                <p className="text-slate-300 italic font-serif leading-relaxed text-lg bg-black/20 p-8 rounded-[2rem] relative border border-white/5">
                                    {reflection}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* AI Insight Card - Cookie Style */}
                    {appState === AppState.COMPLETED && aiInsight && (
                        <div className="bg-[#FFF8E7] rounded-[3rem] p-10 shadow-[0_0_60px_-15px_rgba(251,191,36,0.3)] border border-[#FDE68A] animate-fade-in relative overflow-hidden mb-12 mt-8">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-100 rounded-bl-full -mr-8 -mt-8 opacity-50 pointer-events-none"></div>
                            
                            <h4 className="text-2xl font-hand text-amber-800 mb-6 flex items-center gap-3">
                                <div className="p-2 bg-orange-100 rounded-full text-orange-500"><SparklesIcon className="w-5 h-5" /></div>
                                甜饼的回信
                            </h4>
                            <p className="text-amber-900 leading-loose text-lg font-serif relative z-10">
                                {aiInsight}
                            </p>
                            
                            <div className="mt-10 flex flex-wrap justify-center gap-4 font-serif relative z-10">
                                <button 
                                    onClick={handleDraw}
                                    className="px-6 py-2 rounded-full border border-amber-200 text-amber-700 hover:bg-white hover:border-amber-400 transition-colors flex items-center gap-2"
                                >
                                    <RefreshCwIcon className="w-4 h-4" /> 再抽一张
                                </button>
                                <button 
                                    onClick={handleDrawNewAi}
                                    className="px-6 py-2 rounded-full border border-purple-200 bg-purple-50 text-purple-700 hover:bg-white hover:border-purple-400 transition-colors flex items-center gap-2"
                                >
                                    <SparklesIcon className="w-4 h-4" /> 问问宇宙
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );

    return (
        <div className="min-h-screen relative overflow-hidden text-slate-100 font-sans selection:bg-blue-500/30 selection:text-blue-100">
            
            {/* Background Atmosphere - Stars */}
            <div className="fixed inset-0 pointer-events-none z-0">
                <div className="absolute top-[10%] right-[15%] w-1 h-1 bg-white rounded-full opacity-60 animate-pulse"></div>
                <div className="absolute top-[30%] left-[10%] w-0.5 h-0.5 bg-white rounded-full opacity-40"></div>
                <div className="absolute bottom-[20%] right-[30%] w-0.5 h-0.5 bg-white rounded-full opacity-50 animate-pulse"></div>
                
                {/* Nebulas */}
                <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-blue-900/20 rounded-full blur-[120px] mix-blend-screen animate-float" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-purple-900/20 rounded-full blur-[120px] mix-blend-screen animate-float" style={{ animationDelay: '2s' }} />
            </div>

            {/* Header */}
            <header className="relative z-50 p-6 flex justify-between items-center max-w-7xl mx-auto w-full">
                <div className="flex items-center gap-3 cursor-pointer group" onClick={handleReset}>
                    <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 flex items-center justify-center text-blue-200 group-hover:rotate-12 transition-transform shadow-lg">
                        <MoonIcon className="w-5 h-5" />
                    </div>
                    <h1 className="text-2xl font-hand font-bold tracking-tight text-blue-50/90">谧月酥心</h1>
                </div>
                <div className="flex gap-4">
                    <button 
                        onClick={() => setIsHistoryOpen(true)}
                        className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition-all text-blue-100 shadow-sm backdrop-blur-sm border border-white/5"
                        title="历史记录"
                    >
                        <HistoryIcon className="w-5 h-5" />
                    </button>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="relative z-10 container mx-auto min-h-[85vh] flex flex-col items-center justify-center py-4 px-4">
                {viewMode === ViewMode.HOME && renderHome()}
                {viewMode === ViewMode.CARD_DRAW && renderCardDraw()}
                {viewMode === ViewMode.LIVE_CHAT && selectedVoice && (
                    <LiveSession 
                        voice={selectedVoice} 
                        onClose={() => {
                            setSelectedVoice(null);
                            setViewMode(ViewMode.HOME);
                        }}
                        onSwitchVoice={handleSwitchVoice}
                    />
                )}
            </main>

            <HistoryDrawer 
                isOpen={isHistoryOpen} 
                onClose={() => setIsHistoryOpen(false)} 
                history={history} 
            />
        </div>
    );
};

export default App;