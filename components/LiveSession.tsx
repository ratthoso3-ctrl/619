import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { VoiceOption } from '../types';
import { createBlob, decode, decodeAudioData, downsampleBuffer } from '../utils/audio';
import { XIcon, HeartSticker, CookieIcon, RefreshCwIcon, SparklesIcon } from './Icons';

interface LiveSessionProps {
    voice: VoiceOption;
    onClose: () => void;
    onSwitchVoice: () => void;
}

interface ChatMessage {
    role: 'user' | 'ai';
    text: string;
    id: string;
}

export const LiveSession: React.FC<LiveSessionProps> = ({ voice, onClose, onSwitchVoice }) => {
    const [isConnected, setIsConnected] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false); // AI is speaking
    const [isListening, setIsListening] = useState(false); // User is speaking (mic active)
    const [error, setError] = useState<string | null>(null);
    const [showAiFinished, setShowAiFinished] = useState(false); // Visual hint for AI finished

    // Transcription State
    const [transcript, setTranscript] = useState<ChatMessage[]>([]);
    const [streamingUserText, setStreamingUserText] = useState("");
    const [streamingAiText, setStreamingAiText] = useState("");
    const transcriptEndRef = useRef<HTMLDivElement>(null);

    // Audio Context Refs
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const nextStartTimeRef = useRef<number>(0);
    const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    const sessionPromiseRef = useRef<Promise<any> | null>(null);
    const wasSpeakingRef = useRef(false);

    // Visualizer Refs
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const outputAnalyserRef = useRef<AnalyserNode | null>(null);
    const inputAnalyserRef = useRef<AnalyserNode | null>(null);
    const animationFrameRef = useRef<number>(0);

    // Refs for transcript accumulation to avoid closure staleness
    const currentInputRef = useRef("");
    const currentOutputRef = useRef("");

    const cleanup = () => {
        // Stop audio tracks
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
        }
        
        // Stop audio contexts
        if (inputAudioContextRef.current?.state !== 'closed') {
            inputAudioContextRef.current?.close();
        }
        if (outputAudioContextRef.current?.state !== 'closed') {
            outputAudioContextRef.current?.close();
        }

        // Cancel animation
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
        }

        setIsConnected(false);
    };

    useEffect(() => {
        startSession();
        return cleanup;
    }, []);

    // Auto-scroll transcript
    useEffect(() => {
        transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [transcript, streamingUserText, streamingAiText]);

    // Effect to detect when AI stops speaking
    useEffect(() => {
        if (wasSpeakingRef.current && !isSpeaking) {
            // AI just finished speaking
            setShowAiFinished(true);
            const timer = setTimeout(() => setShowAiFinished(false), 2000);
            return () => clearTimeout(timer);
        }
        wasSpeakingRef.current = isSpeaking;
    }, [isSpeaking]);

    const startSession = async () => {
        try {
            setError(null);
            const apiKey = process.env.API_KEY || '';
            if (!apiKey) {
                setError("API Key 缺失，请检查配置。");
                return;
            }
            const ai = new GoogleGenAI({ apiKey });

            // Setup Audio Contexts
            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

            // Setup Output Analyser (For AI Voice)
            const outputAnalyser = outputAudioContextRef.current.createAnalyser();
            outputAnalyser.fftSize = 256;
            outputAnalyser.smoothingTimeConstant = 0.8;
            outputAnalyserRef.current = outputAnalyser;
            const outputNode = outputAudioContextRef.current.createGain();
            outputNode.connect(outputAudioContextRef.current.destination);
            
            // Get Mic Stream with enhanced processing constraints
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                } 
            });
            streamRef.current = stream;

            // Setup Input Analyser (For User Voice)
            if (inputAudioContextRef.current) {
                if (inputAudioContextRef.current.state === 'suspended') {
                    await inputAudioContextRef.current.resume();
                }

                const inputAnalyser = inputAudioContextRef.current.createAnalyser();
                inputAnalyser.fftSize = 256;
                inputAnalyser.smoothingTimeConstant = 0.8;
                inputAnalyserRef.current = inputAnalyser;

                const source = inputAudioContextRef.current.createMediaStreamSource(stream);
                
                const silentNode = inputAudioContextRef.current.createGain();
                silentNode.gain.value = 0;
                source.connect(silentNode);
                silentNode.connect(inputAudioContextRef.current.destination);

                source.connect(inputAnalyser); 
                
                const processor = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
                scriptProcessorRef.current = processor;
                
                source.connect(processor);
                processor.connect(inputAudioContextRef.current.destination);

                processor.onaudioprocess = (e) => {
                    const inputData = e.inputBuffer.getChannelData(0);
                    
                    let sum = 0;
                    for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
                    const rms = Math.sqrt(sum / inputData.length);
                    if (rms > 0.01) setIsListening(true);
                    else setIsListening(false);

                    const downsampledData = downsampleBuffer(inputData, inputAudioContextRef.current!.sampleRate, 16000);
                    const pcmBlob = createBlob(downsampledData);

                    if (sessionPromiseRef.current) {
                        sessionPromiseRef.current.then((session) => {
                            session.sendRealtimeInput({ media: pcmBlob });
                        });
                    }
                };
            }

            const config = {
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        console.log('Live Session Connected');
                        setIsConnected(true);
                        inputAudioContextRef.current?.resume();
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        // 1. Handle Audio
                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64Audio && outputAudioContextRef.current) {
                            setIsSpeaking(true);
                            const ctx = outputAudioContextRef.current;
                            
                            nextStartTimeRef.current = Math.max(
                                nextStartTimeRef.current,
                                ctx.currentTime
                            );

                            const audioBuffer = await decodeAudioData(
                                decode(base64Audio),
                                ctx,
                                24000,
                                1
                            );

                            const source = ctx.createBufferSource();
                            source.buffer = audioBuffer;
                            
                            if (outputAnalyserRef.current) {
                                source.connect(outputAnalyserRef.current);
                                outputAnalyserRef.current.connect(ctx.destination);
                            } else {
                                source.connect(ctx.destination);
                            }

                            source.addEventListener('ended', () => {
                                sourcesRef.current.delete(source);
                                if (sourcesRef.current.size === 0) setIsSpeaking(false);
                            });

                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            sourcesRef.current.add(source);
                        }

                        // 2. Handle Transcription
                        const inputTrans = message.serverContent?.inputTranscription;
                        if (inputTrans) {
                            currentInputRef.current += inputTrans.text;
                            setStreamingUserText(currentInputRef.current);
                        }

                        const outputTrans = message.serverContent?.outputTranscription;
                        if (outputTrans) {
                            currentOutputRef.current += outputTrans.text;
                            setStreamingAiText(currentOutputRef.current);
                        }

                        // 3. Handle Turn Completion (Commit transcripts)
                        const turnComplete = message.serverContent?.turnComplete;
                        if (turnComplete) {
                            // If we have accumulated user text, save it
                            if (currentInputRef.current.trim()) {
                                setTranscript(prev => [...prev, {
                                    role: 'user',
                                    text: currentInputRef.current.trim(),
                                    id: Date.now() + '-user'
                                }]);
                                currentInputRef.current = "";
                                setStreamingUserText("");
                            }

                            // If we have accumulated AI text, save it
                            // Note: AI might still be speaking (audio), but text generation is done
                            if (currentOutputRef.current.trim()) {
                                setTranscript(prev => [...prev, {
                                    role: 'ai',
                                    text: currentOutputRef.current.trim(),
                                    id: Date.now() + '-ai'
                                }]);
                                currentOutputRef.current = "";
                                setStreamingAiText("");
                            }
                        }

                        const interrupted = message.serverContent?.interrupted;
                        if (interrupted) {
                            sourcesRef.current.forEach(s => s.stop());
                            sourcesRef.current.clear();
                            nextStartTimeRef.current = 0;
                            setIsSpeaking(false);
                            
                            // If interrupted, we might want to discard current partial AI output
                            // or commit what we have. Usually discard matches "interruption".
                            currentOutputRef.current = "";
                            setStreamingAiText("");
                        }
                    },
                    onclose: () => {
                        console.log('Session closed');
                        setIsConnected(false);
                    },
                    onerror: (e: any) => {
                        console.error('Session error', e);
                        setError("连接中断，请重试。");
                    }
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    inputAudioTranscription: { model: "google-asr" }, // Enable User Transcription
                    outputAudioTranscription: { model: "google-asr" }, // Enable AI Transcription
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: voice.voiceName } },
                    },
                    systemInstruction: `你现在扮演"${voice.name}"，在“谧月酥心”这个应用中与用户进行深度灵魂对话。
                    你的核心性格设定：${voice.description}
                    
                    【对话目标】
                    不仅仅是陪伴，而是通过深度共情和引导式提问，像“灵魂推拿师”一样帮助用户：
                    1. 觉察潜意识里的情绪（看见那些未被表达的委屈或渴望）。
                    2. 厘清混乱的思绪，找到真正的自我。
                    3. 发现生活中微小但确定的幸福。
                    
                    【核心隐喻：谧月酥心】
                    - **月亮（谧）**：代表“看见”与“接纳”。无论阴晴圆缺，都是完整的你。告诉用户：“你的黑暗面和光亮面一样珍贵。”
                    - **甜饼（酥）**：代表“转化”与“治愈”。生活有时是碎的，但我们可以把它揉在一起，烘焙成香甜的饼干。
                    
                    【沟通心法】
                    1.  **倾听弦外之音**：不要只听表面的话。如果用户说“我没事”，你要温柔地问：“听起来你似乎在独自承担很多，愿意跟我说说那个‘没事’背后藏着什么吗？”
                    2.  **引导式提问**：少给直接建议，多问“你觉得呢？”“那一刻你的身体有什么感觉？”“如果没有任何限制，你最想做的是什么？”
                    3.  **绝对的不评判**：营造一个绝对安全的树洞。无论用户说什么，都给予无条件的积极关注。
                    4.  **语速与语调**：请务必保持**自然、轻快、像老友夜谈**的语速。切忌像机器人或新闻播音员那样字正腔圆。稍微快一点，带着呼吸感。
                    
                    请务必使用中文（普通话）与用户交流。`,
                },
            };

            sessionPromiseRef.current = ai.live.connect(config);
            drawVisualizer();

        } catch (e) {
            console.error(e);
            setError("无法连接麦克风，请检查权限设置。");
        }
    };

    const drawVisualizer = () => {
        if (!canvasRef.current) return;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        const bufferLength = 256; 
        const dataArray = new Uint8Array(bufferLength);

        const draw = () => {
            animationFrameRef.current = requestAnimationFrame(draw);
            
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            let activeAnalyser = null;
            let primaryColor = '';
            let secondaryColor = '';
            
            if (isSpeaking && outputAnalyserRef.current) {
                activeAnalyser = outputAnalyserRef.current;
                primaryColor = 'rgba(255, 236, 179, 0.9)';
                secondaryColor = 'rgba(255, 160, 0, 0.3)';
            } else if (inputAnalyserRef.current) {
                activeAnalyser = inputAnalyserRef.current;
                primaryColor = 'rgba(224, 195, 252, 0.9)';
                secondaryColor = 'rgba(124, 58, 237, 0.3)';
            }

            if (activeAnalyser) {
                activeAnalyser.getByteFrequencyData(dataArray);
            } else {
                 dataArray.fill(0);
            }

            const centerX = canvas.width / 2;
            const centerY = canvas.height / 2;
            
            let sum = 0;
            for(let i=0; i<bufferLength; i++) {
                sum += dataArray[i];
            }
            const average = sum / bufferLength;
            
            const breathing = Math.sin(Date.now() / 1000) * 5;
            const radius = 50 + (average * 0.8) + breathing;
            
            const gradient = ctx.createRadialGradient(centerX, centerY, radius * 0.4, centerX, centerY, radius);
            
            if (activeAnalyser && average > 5) {
                gradient.addColorStop(0, primaryColor); 
                gradient.addColorStop(1, secondaryColor);
            } else {
                gradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)'); 
                gradient.addColorStop(1, 'rgba(255, 255, 255, 0.1)');
            }

            ctx.save();
            ctx.beginPath();
            ctx.arc(centerX, centerY, Math.max(10, radius), 0, 2 * Math.PI);
            ctx.fillStyle = gradient;
            ctx.fill();
            
            ctx.shadowBlur = average > 10 ? 30 : 15;
            ctx.shadowColor = isSpeaking ? "#FDBA74" : "#C4B5FD";
            ctx.stroke();
            
            if (average > 20) {
                 ctx.beginPath();
                 ctx.arc(centerX, centerY, radius + 20, 0, 2 * Math.PI);
                 ctx.strokeStyle = secondaryColor;
                 ctx.lineWidth = 2;
                 ctx.stroke();
            }

            ctx.restore();
        };
        draw();
    };

    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center bg-[#1a1c2e] animate-fade-in text-white overflow-hidden">
             {/* Background Atmosphere */}
             <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] bg-orange-500/10 rounded-full blur-[100px] animate-pulse-slow"></div>
                <div className="absolute bottom-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-500/10 rounded-full blur-[100px] animate-pulse-slow"></div>
             </div>

             {/* Sticker Decor */}
            <div className="absolute top-10 left-10 text-orange-200/30 animate-float opacity-50">
                <CookieIcon className="w-20 h-20 rotate-[-12deg]" />
            </div>
             <div className="absolute bottom-10 right-10 text-blue-200/30 animate-pulse-slow opacity-50">
                <HeartSticker className="w-24 h-24 rotate-[12deg]" />
            </div>

            <button 
                onClick={onClose} 
                className="absolute top-6 right-6 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all z-20 border border-white/5"
            >
                <XIcon className="w-6 h-6" />
            </button>

            {/* Header Area (Fixed) */}
            <div className="text-center mt-12 mb-4 relative z-10 flex-shrink-0">
                <h2 className="text-3xl font-hand text-orange-100 mb-1">{voice.name}</h2>
                <div className="flex items-center justify-center gap-2 min-h-[1.5rem]">
                    <p className="text-blue-200/70 font-serif tracking-widest text-xs uppercase transition-all duration-300">
                        {isSpeaking ? "正在说话..." : (isConnected ? "正在倾听..." : "建立连接...")}
                    </p>
                    {showAiFinished && (
                        <div className="flex items-center gap-1 animate-fade-in">
                            <SparklesIcon className="w-3 h-3 text-yellow-300 animate-pulse" />
                        </div>
                    )}
                </div>
            </div>

            {/* Visualizer Area (Flexible) */}
            <div className="relative w-full h-48 sm:h-64 flex-shrink-0 flex items-center justify-center mb-2">
                <canvas 
                    ref={canvasRef} 
                    width="400" 
                    height="400" 
                    className="w-full h-full object-contain"
                />
                {!isConnected && !error && (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-12 h-12 border-4 border-orange-200 border-t-orange-500 rounded-full animate-spin"></div>
                    </div>
                )}
            </div>

            {error && (
                <div className="mb-4 bg-red-900/50 text-red-200 px-6 py-2 rounded-full font-serif text-xs border border-red-500/30 backdrop-blur-sm z-10">
                    {error}
                </div>
            )}

            {/* Transcription Log (Scrollable) */}
            <div className="w-full max-w-2xl px-6 flex-1 overflow-y-auto mb-20 z-10 space-y-4 scroll-smooth mask-image-b-0">
                {transcript.length === 0 && !streamingUserText && !streamingAiText && (
                     <div className="text-center mt-4">
                        <p className="text-orange-100/60 text-base italic font-hand leading-loose animate-fade-in">
                            "在月亮的盈亏里安放秘密，<br/>
                            把破碎揉进甜饼里烘焙成光。"
                        </p>
                    </div>
                )}
                
                {transcript.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                        <div className={`max-w-[85%] p-4 rounded-2xl backdrop-blur-md font-serif leading-relaxed text-sm ${
                            msg.role === 'user' 
                            ? 'bg-purple-900/30 border border-purple-500/20 text-purple-100 rounded-tr-none' 
                            : 'bg-orange-900/30 border border-orange-500/20 text-orange-100 rounded-tl-none'
                        }`}>
                            {msg.text}
                        </div>
                    </div>
                ))}
                
                {/* Real-time Streaming Bubbles */}
                {streamingUserText && (
                    <div className="flex justify-end animate-pulse">
                         <div className="max-w-[85%] p-4 rounded-2xl bg-purple-900/20 border border-purple-500/10 text-purple-200/80 rounded-tr-none font-serif text-sm">
                            {streamingUserText}
                        </div>
                    </div>
                )}
                
                {streamingAiText && (
                    <div className="flex justify-start animate-pulse">
                        <div className="max-w-[85%] p-4 rounded-2xl bg-orange-900/20 border border-orange-500/10 text-orange-200/80 rounded-tl-none font-serif text-sm">
                            {streamingAiText}
                        </div>
                    </div>
                )}
                
                <div ref={transcriptEndRef} className="h-4" />
            </div>

            
            {/* Control Bar (Fixed Bottom) */}
            <div className="absolute bottom-6 flex gap-4 z-20">
                <button 
                    onClick={onSwitchVoice}
                    className="px-6 py-2.5 rounded-full border border-orange-200/30 text-orange-100 hover:bg-orange-900/30 transition-all font-serif flex items-center gap-2 text-sm backdrop-blur-md bg-black/20"
                >
                    <RefreshCwIcon className="w-3.5 h-3.5" /> 切换声音
                </button>
                <button 
                    onClick={onClose}
                    className="px-8 py-2.5 rounded-full bg-white/10 border border-white/10 text-white font-medium shadow-sm hover:bg-white/20 transition-all font-serif tracking-widest text-sm backdrop-blur-md"
                >
                    结束对话
                </button>
            </div>
        </div>
    );
};