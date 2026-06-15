import React, { useState, useEffect, useRef } from 'react';
import { RobotCanvas } from './components/RobotCanvas';
import { 
  Volume2, 
  VolumeX, 
  Settings, 
  Sun, 
  Moon, 
  Sparkles,
  HelpCircle,
  RefreshCw,
  Sliders,
  Radio,
  Play,
  RotateCcw,
  Square,
  Send,
  Mic,
  MicOff,
  MessageSquare,
  Bot,
  User,
  Loader2,
  Key
} from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export default function App() {
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'assistant',
      text: "Halo Muhamad! Selamat datang di Laboratorium Robotika Xenon. Saya sudah siap mendengar suara Anda dan mengobrol lewat menu chat ini. Silakan kirim pesan atau klik tombol Mikrofon untuk mulai berbicara!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputValue, setInputValue] = useState<string>('');
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [pitch, setPitch] = useState<number>(1.0);
  const [rate, setRate] = useState<number>(1.05);
  const [mouthIntensity, setMouthIntensity] = useState<number>(1.1);
  const [lightTheme, setLightTheme] = useState<'studio' | 'sunset' | 'neon'>('studio');
  const [characterType, setCharacterType] = useState<'robot' | 'executive'>('robot');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>('');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [listeningStatus, setListeningStatus] = useState<string>('');

  // Continuous Conversation and auto microphone toggle states
  const [isContinuousMode, setIsContinuousMode] = useState<boolean>(false);

  const isContinuousModeRef = useRef<boolean>(false);
  const isSpeakingRef = useRef<boolean>(false);
  const isThinkingRef = useRef<boolean>(false);
  const isListeningRef = useRef<boolean>(false);

  useEffect(() => {
    isContinuousModeRef.current = isContinuousMode;
  }, [isContinuousMode]);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    isThinkingRef.current = isThinking;
  }, [isThinking]);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  // Fetches server-side config to see if default API key is present
  const [hasServerKey, setHasServerKey] = useState<boolean>(true);

  useEffect(() => {
    fetch('/api/config')
      .then(res => res.json())
      .then(data => {
        if (data && typeof data.hasServerKey === 'boolean') {
          setHasServerKey(data.hasServerKey);
        }
      })
      .catch(err => {
        console.error('Failed to load server config:', err);
      });
  }, []);

  // State guardian for continuous mode (ensures mic turns back on)
  useEffect(() => {
    let intervalId: any;
    if (isContinuousMode) {
      intervalId = setInterval(() => {
        if (!isThinkingRef.current && !isSpeakingRef.current && !isListeningRef.current) {
          console.log("State guardian: restarting voice listening dynamically...");
          startVoiceListening();
        }
      }, 1500);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isContinuousMode]);

  // AI Connection UI local states
  const [userApiKey, setUserApiKey] = useState<string>(() => {
    return typeof window !== 'undefined' ? (localStorage.getItem('XENON_GEMINI_API_KEY') || '') : '';
  });
  const [showApiKeyModal, setShowApiKeyModal] = useState<boolean>(false);
  const [tempApiKey, setTempApiKey] = useState<string>('');
  const [isValidatingKey, setIsValidatingKey] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Audio equalizer waveform simulation
  const [volBars, setVolBars] = useState<number[]>([15, 10, 25, 40, 10, 18, 32, 20, 12, 16]);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const recognitionRef = useRef<any>(null);

  // Helper function to trigger speech listening securely
  const startVoiceListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (err) {
        // Catch gracefully since Web Speech Recognition throws if called twice
      }
    }
  };

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'id-ID'; // Set to Indonesian

      rec.onstart = () => {
        setIsListening(true);
        setListeningStatus('Mendengarkan...');
      };

      rec.onend = () => {
        setIsListening(false);
        setListeningStatus('');

        // Automatically resume listening if absolute continuous mode is enabled and robot is not busy
        setTimeout(() => {
          if (isContinuousModeRef.current && !isThinkingRef.current && !isSpeakingRef.current && !isListeningRef.current) {
            startVoiceListening();
          }
        }, 300);
      };

      rec.onerror = (e: any) => {
        console.error("Speech Recognition Error:", e);
        setIsListening(false);
        if (e.error === 'no-speech') {
          setListeningStatus('Hening...');
        } else {
          setListeningStatus('Koneksi mic terputus.');
        }
        setTimeout(() => setListeningStatus(''), 1500);

        // Resume automatically if error fires in continuous interaction
        setTimeout(() => {
          if (isContinuousModeRef.current && !isThinkingRef.current && !isSpeakingRef.current && !isListeningRef.current) {
            startVoiceListening();
          }
        }, 1200);
      };

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript && transcript.trim()) {
          handleSendMessage(transcript);
        }
      };

      recognitionRef.current = rec;
    }
  }, []);

  // Load and order voices targeting Indonesian then English high quality
  useEffect(() => {
    const loadVoices = () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        const allVoices = window.speechSynthesis.getVoices();
        
        const prioritized = allVoices.sort((a, b) => {
          const aId = a.lang.toLowerCase().startsWith('id') || a.lang.toLowerCase().startsWith('in');
          const bId = b.lang.toLowerCase().startsWith('id') || b.lang.toLowerCase().startsWith('in');
          if (aId && !bId) return -1;
          if (!aId && bId) return 1;

          const aLower = a.name.toLowerCase();
          const bLower = b.name.toLowerCase();
          if (aLower.includes('google') || aLower.includes('natural')) return -1;
          if (bLower.includes('google') || bLower.includes('natural')) return 1;
          
          if (a.lang.startsWith('en') && !b.lang.startsWith('en')) return -1;
          if (!a.lang.startsWith('en') && b.lang.startsWith('en')) return 1;
          return 0;
        });

        setVoices(prioritized);

        if (prioritized.length > 0) {
          const indonesianVoice = prioritized.find(v => v.lang.toLowerCase().startsWith('id') || v.lang.toLowerCase().startsWith('in'));
          const defaultVoice = indonesianVoice || prioritized.find(v => v.lang.includes('en') || v.default) || prioritized[0];
          setSelectedVoiceName(defaultVoice.name);
        }
      }
    };

    loadVoices();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Scroll chat messages to bottom
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isThinking]);

  // Animating equalizers
  useEffect(() => {
    let animId: number;
    if (isSpeaking) {
      const updateWave = () => {
        setVolBars(prev => prev.map(() => Math.floor(Math.random() * 45) + 5));
        animId = requestAnimationFrame(updateWave);
      };
      updateWave();
    } else if (isListening) {
      const updateWaveMic = () => {
        setVolBars(prev => prev.map(() => Math.floor(Math.random() * 30) + 15));
        animId = requestAnimationFrame(updateWaveMic);
      };
      updateWaveMic();
    } else {
      setVolBars([10, 10, 10, 10, 10, 10, 10, 10, 10, 10]);
    }

    return () => cancelAnimationFrame(animId);
  }, [isSpeaking, isListening]);

  // Handle Speech synthesis output in browser
  const handleSpeak = (targetText: string) => {
    if (!targetText.trim()) return;

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(targetText);
      utterance.pitch = pitch;
      utterance.rate = rate;

      if (isMuted) {
        utterance.volume = 0;
      }

      // Automatically pair with selected voice or an Indonesian voice
      const activeVoice = voices.find(v => v.name === selectedVoiceName);
      if (activeVoice) {
        utterance.voice = activeVoice;
      } else {
        const idVoice = voices.find(v => v.lang.toLowerCase().startsWith('id') || v.lang.toLowerCase().startsWith('in'));
        if (idVoice) utterance.voice = idVoice;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
        isSpeakingRef.current = true;
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        isSpeakingRef.current = false;

        // Auto restart microphone if continuous conversation is enabled
        if (isContinuousModeRef.current && !isThinkingRef.current) {
          setTimeout(() => {
            if (isContinuousModeRef.current && !isListeningRef.current) {
              startVoiceListening();
            }
          }, 600);
        }
      };

      utterance.onerror = (e) => {
        console.error("Speech Synthesis failure:", e);
        setIsSpeaking(false);
        isSpeakingRef.current = false;

        if (isContinuousModeRef.current && !isThinkingRef.current) {
          setTimeout(() => {
            if (isContinuousModeRef.current && !isListeningRef.current) {
              startVoiceListening();
            }
          }, 600);
        }
      };

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleStop = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      isSpeakingRef.current = false;
    }
  };

  // Toggle voice listening manually
  const toggleListening = () => {
    // If user clicks manually, disable continuous auto-mode to prevent conflict
    if (isContinuousMode) {
      setIsContinuousMode(false);
      isContinuousModeRef.current = false;
    }

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    } else {
      if (recognitionRef.current) {
        handleStop(); // Interrupt any standing voice output before listening
        startVoiceListening();
      } else {
        alert("Perekam suara tidak didukung di browser ini. Gunakan Chrome atau Edge!");
      }
    }
  };

  // Toggle continuous auto voice mode (Gemini Live Session)
  const toggleContinuousMode = () => {
    const nextState = !isContinuousMode;
    setIsContinuousMode(nextState);
    isContinuousModeRef.current = nextState;

    if (nextState) {
      handleStop();
      const infoMsg: ChatMessage = {
        id: 'mic-mode-' + Date.now(),
        role: 'assistant',
        text: "🎙️ Mode Gemini Live Aktif! Silakan berbicara langsung tanpa klik tombol mic lagi. Katakan apa saja bebas, Xenon akan menyimak, memikirkan jawaban, menuliskannya di layar teks, dan melantunkan suaranya serentak lewat audio speaker.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, infoMsg]);
      handleSpeak("Sesi Gemini Live aktif! Silakan bicara langsung Muhamad, saya siap menyimak Anda.");

      setTimeout(() => {
        if (!isSpeakingRef.current && !isListeningRef.current) {
          startVoiceListening();
        }
      }, 1000);
    } else {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      const infoMsg: ChatMessage = {
        id: 'mic-mode-' + Date.now(),
        role: 'assistant',
        text: "🔇 Sesi Gemini Live dinonaktifkan. Anda bisa kembali mengetik pesan secara manual.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, infoMsg]);
      handleSpeak("Sesi Gemini Live dinonaktifkan.");
    }
  };

  // Trigger Personalized Greet Me ("Menyapa Saya") Actions
  const handleGreetUser = () => {
    handleStop();
    const greetText = "Halo Muhamad! Selamat datang kembali di laboratorium robotika Xenon. Saya sudah siap mendengarkan suara Anda dan melayani Anda dengan cerdas hari ini. Silakan ajak saya mengobrol!";
    
    const newMsg: ChatMessage = {
      id: 'greet-' + Date.now(),
      role: 'assistant',
      text: greetText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, newMsg]);
    handleSpeak(greetText);
  };

  // Main messenger dispatch function
  const handleSendMessage = async (customMessageText?: string) => {
    const textToSend = customMessageText || inputValue;
    if (!textToSend.trim() || isThinking) return;

    // Check if keys are missing Entirely
    if (!hasServerKey && !userApiKey.trim()) {
      setShowApiKeyModal(true);
      const helperMsg: ChatMessage = {
        id: 'helper-no-key-' + Date.now(),
        role: 'assistant',
        text: "⚠️ Kunci API Gemini belum dihubungkan. Klik tombol 'KONEKSI AI' di kanan atas untuk memasukkan Kunci API Gemini Anda agar robot Xenon bisa berpikir, berbicara, dan merespon Anda dengan lancar!",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, helperMsg]);
      handleSpeak("Kunci API Gemini belum dihubungkan. Silakan hubungkan Kunci API Anda di menu koneksi.");
      return;
    }

    if (!customMessageText) {
      setInputValue('');
    }

    // Add user message to history
    const userMessage: ChatMessage = {
      id: 'msg-' + Date.now(),
      role: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, userMessage]);
    setIsThinking(true);

    try {
      // Map current list to basic role structure for the Gemini server-side controller
      const mappedHistory = chatMessages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        text: m.text
      }));

      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (userApiKey.trim()) {
        headers['x-api-key'] = userApiKey.trim();
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: textToSend,
          history: mappedHistory
        })
      });

      let replyText = "";
      const contentType = res.headers.get("content-type");
      if (res.ok && contentType && contentType.includes("application/json")) {
        const data = await res.json();
        replyText = data.text || "Saya mendengarnya, namun sistem saya mengalami kendala formulasi.";
      } else {
        const errText = await res.text().catch(() => "");
        console.warn("Non-JSON or error response:", res.status, errText);
        replyText = "Maaf Muhamad, layanan AI Gemini kami saat ini sedang sangat sibuk dan mengalami lonjakan permintaan. Silakan coba sesaat lagi, atau hubungkan kunci API Anda sendiri di menu pengaturan.";
      }

      const assistantMessage: ChatMessage = {
        id: 'reply-' + Date.now(),
        role: 'assistant',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setChatMessages(prev => [...prev, assistantMessage]);
      setIsThinking(false);

      // Speak result out loud!
      handleSpeak(replyText);

    } catch (error) {
      console.error(error);
      setIsThinking(false);

      const errorMessage: ChatMessage = {
        id: 'err-' + Date.now(),
        role: 'assistant',
        text: "Koneksi terputus. Pastikan server aktif dan kunci API valid.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, errorMessage]);
      handleSpeak("Koneksi terputus. Pastikan server aktif dan kunci API Anda valid.");
    }
  };

  return (
    <div className={`min-h-screen w-full transition-colors duration-700 font-sans p-4 md:p-6 lg:p-8 flex flex-col justify-between ${
      lightTheme === 'studio' 
        ? 'studio-floor-bg text-slate-900 border-slate-100' 
        : lightTheme === 'sunset' 
          ? 'bg-slate-950 text-orange-100/90' 
          : 'bg-[#090514] text-pink-50/90'
    }`}>
      
      {/* HEADER SECTION - Clean Minimalism styling */}
      <header className="max-w-7xl w-full mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 md:mb-8">
        <div>
          <div className="flex items-center gap-2.5">
            <span className={`p-2 rounded-xl text-white ${
              lightTheme === 'studio' 
                ? 'bg-[#1a1a1a]' 
                : lightTheme === 'sunset' 
                  ? 'bg-orange-600' 
                  : 'bg-pink-600'
            }`}>
              <Sparkles className="w-5 h-5 animate-pulse" />
            </span>
            <div className="flex flex-col">
              <h1 className="text-xl md:text-2xl font-display font-light tracking-tight">
                XENON <span className="font-bold">OS</span> <span className="text-xs font-mono tracking-widest text-slate-400 font-medium ml-2">LABORATORY</span>
              </h1>
            </div>
          </div>
          <p className="text-[9px] uppercase tracking-[0.35em] text-gray-500 font-bold mt-1.5 font-mono">
            Vocal Synthesis Synthesis & Lip-Sync Interface
          </p>
        </div>
        
        {/* Responsive status panel - Minimalist design */}
        <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
          {/* AI Connection Menu Button */}
          <button
            onClick={() => {
              setTempApiKey(userApiKey);
              setValidationError(null);
              setIsValidatingKey(false);
              setShowApiKeyModal(true);
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[10px] font-mono font-bold tracking-wider uppercase border shadow-xs transition-all cursor-pointer ${
              userApiKey 
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20' 
                : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/20'
            }`}
            title="Klik untuk memasukkan API Key Gemini Anda"
          >
            <Key className="w-3.5 h-3.5" />
            <span>KONEKSI AI: {userApiKey ? "KUSTOM" : "DEFAULT"}</span>
          </button>

          <div className={`flex items-center gap-4 px-4 py-2 rounded-2xl text-xs font-mono shadow-xs border ${
            lightTheme === 'studio' 
              ? 'glass text-slate-800' 
              : 'dark-glass text-slate-300'
          }`}>
            <div className="flex items-center gap-2">
              <div className={`w-24 h-5 flex gap-0.5 items-end px-2 mr-2 border-r border-slate-500/20`} title="Audio Equalizer">
                {volBars.map((val, idx) => (
                  <span 
                    key={idx} 
                    className={`w-0.5 rounded-full transition-all duration-75 flex-grow ${
                      isListening 
                        ? 'bg-red-500'
                        : lightTheme === 'studio' 
                          ? 'bg-[#1a1a1a]' 
                          : 'bg-blue-400'
                    }`}
                    style={{ height: `${val}%` }}
                  />
                ))}
              </div>
              <div className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-green-500 eye-glow-indicator animate-pulse' : isListening ? 'bg-red-500 animate-ping' : 'bg-blue-500'}`} />
              <span className="font-bold tracking-wider text-[10px]">
                SYNAPSE: {isSpeaking ? "SPEAKING" : isListening ? "LISTENING" : "STANDBY"}
              </span>
            </div>
            <span className="opacity-20">|</span>
            <span className="text-[10px] tracking-wider font-semibold">
              V.2.50-STABLE
            </span>
          </div>
        </div>
      </header>

      {/* WORKSPACE GRID */}
      <main className="max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 items-stretch flex-grow">
        
        {/* LEFT COLUMN: 3D THREE.JS WORKSPACE (lg:col-span-7) */}
        <section className={`lg:col-span-7 xl:col-span-8 flex flex-col relative rounded-3xl p-3 shadow-md min-h-[480px] md:min-h-[550px] lg:min-h-0 border transition-all ${
          lightTheme === 'studio' 
            ? 'glass' 
            : 'dark-glass'
        }`}>
          
          {/* Top workspace controls bar */}
          <div className="absolute top-6 left-6 right-6 z-20 flex items-center justify-between pointer-events-none">
            
            {/* Visual Instruction Banner */}
            <div className={`px-3 py-1.5 rounded-xl text-[10px] font-mono shadow-md flex items-center gap-2 pointer-events-auto border uppercase tracking-wider ${
              lightTheme === 'studio' 
                ? 'bg-slate-900/90 text-white border-slate-800' 
                : 'bg-white/10 text-white border-white/5 backdrop-blur-md'
            }`}>
              <HelpCircle className="w-3.5 h-3.5 text-blue-400" />
              <span>Gaze: Mouse Guided • Orbit: Drag Canvas</span>
            </div>

            {/* Quick Toggle Controls */}
            <div className="flex items-center gap-2 pointer-events-auto">
              
              {/* Character Selector Pill - Versi 1 vs Versi 2 (Muhamad) */}
              <div className={`p-1 rounded-xl flex items-center border shadow-md backdrop-blur-md ${
                lightTheme === 'studio'
                  ? 'bg-white/90 border-slate-200'
                  : 'bg-black/60 border-white/10'
              }`}>
                <button
                  type="button"
                  onClick={() => {
                    setCharacterType('robot');
                    handleSpeak("Sistem beralih ke mode robot Xenon.");
                  }}
                  className={`px-3 py-1 rounded-lg text-[9px] font-mono font-black tracking-wider uppercase transition-all cursor-pointer ${
                    characterType === 'robot'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Versi 1: Robot Humanoid Xenon"
                >
                  🤖 Robot
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCharacterType('executive');
                    handleSpeak("Halo Muhamad, mode presentasi eksekutif aktif!");
                  }}
                  className={`px-3 py-1 rounded-lg text-[9px] font-mono font-black tracking-wider uppercase transition-all cursor-pointer ${
                    characterType === 'executive'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Versi 2: Presenter Eksekutif (Muhamad)"
                >
                  👔 Muhamad
                </button>
              </div>

              <button 
                onClick={() => setShowGrid(!showGrid)}
                title="Toggle Technical Backdrop Grid"
                className={`px-3 py-1.5 rounded-xl backdrop-blur-md border shadow-md transition-all text-[10px] uppercase font-bold tracking-widest flex items-center gap-1.5 cursor-pointer ${
                  showGrid 
                    ? 'bg-[#1a1a1a] text-white border-slate-700' 
                    : lightTheme === 'studio'
                      ? 'bg-white/90 text-slate-600 border-slate-200 hover:bg-white'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>GRID</span>
              </button>
            </div>

          </div>

          {/* Three.js interactive Canvas Component */}
          <div className="w-full h-full flex-grow relative rounded-2xl overflow-hidden shadow-inner bg-black/5">
            <RobotCanvas 
              isSpeaking={isSpeaking}
              speakingRate={rate}
              lightTheme={lightTheme}
              mouthIntensity={mouthIntensity}
              showGrid={showGrid}
              characterType={characterType}
            />

            {/* Glowing Gemini Live Wave & Session Status overlay */}
            {isContinuousMode && (
              <div className="absolute inset-x-0 bottom-6 z-20 flex flex-col items-center justify-center pointer-events-none px-4 animate-fade-in">
                <div className={`p-4 rounded-3xl border shadow-2xl flex flex-col items-center gap-3.5 backdrop-blur-md pointer-events-auto transition-all max-w-sm w-full ${
                  lightTheme === 'studio'
                    ? 'bg-white/90 border-slate-200/60 text-slate-900 shadow-slate-900/10'
                    : 'bg-black/80 border-white/10 text-white shadow-black/80'
                }`}>
                  <div className="flex items-center justify-between w-full border-b border-white/5 pb-2">
                    <div className="flex items-center gap-1.5">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500 animate-pulse"></span>
                      </span>
                      <span className="text-[9px] font-mono tracking-widest font-extrabold text-rose-400 uppercase">
                        Gemini Live Sesi Aktif
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={toggleContinuousMode}
                      className="text-[9px] font-mono font-bold bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 px-2.5 py-1 rounded-lg transition-all uppercase cursor-pointer"
                    >
                      Matikan ✕
                    </button>
                  </div>

                  {/* High Fidelity Gemini Live style equalizer bar waves */}
                  <div className="flex gap-1.5 items-end h-14 justify-center px-4 w-full">
                    {volBars.map((val, idx) => {
                      const waveHeight = Math.max(10, val);
                      let gradientClasses = 'bg-slate-500/30';

                      if (isSpeaking) {
                        gradientClasses = 'bg-gradient-to-t from-orange-400 via-pink-500 to-rose-500 shadow-md shadow-pink-500/20';
                      } else if (isThinking) {
                        gradientClasses = 'bg-gradient-to-t from-blue-400 via-indigo-500 to-purple-500 shadow-md shadow-indigo-500/20 animate-pulse';
                      } else if (isListening) {
                        gradientClasses = 'bg-gradient-to-t from-cyan-400 via-emerald-400 to-green-400 shadow-md shadow-emerald-400/20';
                      }

                      return (
                        <div 
                          key={idx}
                          className={`w-1 rounded-full transition-all duration-75 flex-grow ${gradientClasses}`}
                          style={{ height: `${waveHeight}%` }}
                        />
                      );
                    })}
                  </div>

                  <div className="text-center">
                    <p className="text-[11px] font-bold tracking-wide transition-all uppercase font-mono">
                      {isSpeaking 
                        ? '🔥 XENON SEDANG BERBICARA...' 
                        : isThinking 
                          ? '⚡ MENCERNA & MEMIKIRKAN...' 
                          : isListening 
                            ? '🎙️ SILAKAN BICARA, MENYIMAK...' 
                            : '⚡ SALURAN SINKRONISASI AKTIF'}
                    </p>
                    <p className="text-[9px] opacity-60 leading-relaxed mt-1">
                      {isSpeaking 
                        ? 'Dengarkan suara instruksi kustom dan saksikan sinkronisasi mulut robot.' 
                        : isThinking 
                          ? 'Gemini 3.5 sedang merumuskan respons verbal & tertulis...' 
                          : 'Katakan apa saja, robot akan membalas dengan tulisan dan audio suara.'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Core Interactive lighting studio buttons at bottom */}
          <div className={`mt-3 p-2.5 rounded-2xl flex items-center justify-between flex-wrap gap-2 text-xs border ${
            lightTheme === 'studio'
              ? 'bg-slate-50/80 border-slate-200/50 text-slate-600'
              : 'bg-black/40 border-white/5 text-slate-400'
          }`}>
            <span className="font-mono tracking-widest text-[10px] font-bold uppercase pl-2">
              Atmosphere:
            </span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setLightTheme('studio')}
                className={`px-3 py-1.5 rounded-xl border text-[10px] font-mono tracking-widest uppercase transition-all flex items-center gap-1.5 cursor-pointer ${
                  lightTheme === 'studio'
                    ? 'bg-[#1a1a1a] text-white border-slate-900 shadow-sm font-semibold'
                    : 'bg-transparent text-slate-400 border-transparent hover:bg-slate-200/50'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                STUDIO
              </button>

              <button
                onClick={() => setLightTheme('sunset')}
                className={`px-3 py-1.5 rounded-xl border text-[10px] font-mono tracking-widest uppercase transition-all flex items-center gap-1.5 cursor-pointer ${
                  lightTheme === 'sunset'
                    ? 'bg-orange-600 text-white border-orange-500 shadow-sm font-semibold'
                    : 'bg-transparent text-slate-400 border-transparent hover:bg-white/5'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-orange-200" />
                SUNSET
              </button>

              <button
                onClick={() => setLightTheme('neon')}
                className={`px-3 py-1.5 rounded-xl border text-[10px] font-mono tracking-widest uppercase transition-all flex items-center gap-1.5 cursor-pointer ${
                  lightTheme === 'neon'
                    ? 'bg-pink-600 text-white border-pink-500 shadow-sm font-semibold'
                    : 'bg-transparent text-slate-400 border-transparent hover:bg-white/5'
                }`}
              >
                <Sliders className="w-3.5 h-3.5 text-pink-200 animate-spin-slow" />
                NEON
              </button>
            </div>
          </div>

        </section>

        {/* RIGHT COLUMN: INTERACTIVE CHAT PANEL & VOCAL CONTROLS */}
        <section className="lg:col-span-5 xl:col-span-4 flex flex-col gap-6 h-full justify-between">
          
          {/* A. MENU CHAT CONTAINER */}
          <div className={`border rounded-3xl p-5 shadow-lg flex flex-col flex-grow min-h-[400px] h-[480px] justify-between transition-all ${
            lightTheme === 'studio' ? 'glass' : 'dark-glass'
          }`}>
            
            {/* Chat Title bar */}
            <div className="flex justify-between items-center border-b border-slate-500/10 pb-3">
              <span className="font-display font-semibold text-xs tracking-wider uppercase flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-500 animate-pulse" />
                Menu Chat Xenon
              </span>
              
              {/* Quick interrupt command */}
              {isSpeaking && (
                <button
                  onClick={handleStop}
                  title="Stop Synthesizer Audio"
                  className="px-2 py-1 text-[9px] font-bold font-mono tracking-wider text-red-500 border border-red-500/25 bg-red-500/10 rounded-lg hover:bg-red-500/20 uppercase cursor-pointer"
                >
                  Diam ✕
                </button>
              )}
            </div>

            {/* Warning banner if Gemini API key is missing */}
            {!hasServerKey && !userApiKey && (
              <div className="my-2.5 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-500 font-mono leading-relaxed flex items-start gap-2">
                <span className="text-sm">⚠️</span>
                <div>
                  <strong className="block uppercase tracking-widest mb-0.5">Kunci API Gemini Belum Dihubungkan!</strong>
                  Hubungkan API Key Anda sendiri agar robot Xenon dapat berpikir & merespon. Klik <button type="button" onClick={() => setShowApiKeyModal(true)} className="underline font-extrabold text-amber-400 hover:text-amber-350 cursor-pointer">KONEKSI AI</button> di kanan atas untuk mengonfigurasi.
                </div>
              </div>
            )}

            {/* Chat Messages Feed */}
            <div className="flex-grow overflow-y-auto my-4 space-y-3.5 pr-1.5 text-sm scroll-smooth">
              {chatMessages.map((msg) => (
                <div 
                  key={msg.id} 
                  className={`flex items-start gap-2.5 ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.role !== 'user' && (
                    <div className="w-7 h-7 rounded-xl bg-blue-500/15 flex items-center justify-center text-blue-500 shrink-0">
                      <Bot className="w-4.5 h-4.5" />
                    </div>
                  )}

                  <div className={`flex flex-col max-w-[82%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className={`px-4 py-2.5 rounded-2xl leading-relaxed text-sm ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white rounded-tr-xs shadow-md'
                        : lightTheme === 'studio'
                          ? 'bg-slate-100 text-slate-800 border border-slate-200/50 rounded-tl-xs'
                          : 'bg-white/5 text-slate-100 border border-white/5 rounded-tl-xs'
                    }`}>
                      {msg.text}
                    </div>
                    <span className="text-[9px] font-mono opacity-40 mt-1 uppercase tracking-wider block">
                      {msg.timestamp}
                    </span>
                  </div>

                  {msg.role === 'user' && (
                    <div className="w-7 h-7 rounded-xl bg-[#1a1a1a] text-white flex items-center justify-center shrink-0">
                      <User className="w-4.5 h-4.5" />
                    </div>
                  )}
                </div>
              ))}

              {isThinking && (
                <div className="flex items-start gap-2.5 justify-start">
                  <div className="w-7 h-7 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 animate-spin">
                    <Loader2 className="w-4.5 h-4.5" />
                  </div>
                  <div className="flex flex-col">
                    <div className={`px-4 py-2.5 rounded-2xl ${
                      lightTheme === 'studio' ? 'bg-slate-50' : 'bg-white/5 text-slate-300'
                    }`}>
                      <span className="text-xs font-mono tracking-widest uppercase opacity-60 animate-pulse">
                        Xenon sedang berpikir...
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Chat Controller area (Microphone, text input, custom Greet button) */}
            <div className="space-y-3 pt-3 border-t border-slate-500/10">
              
              {/* Quick Action: "SAPA SAYA" Greeting trigger and Continuous voice mode toggle */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleGreetUser}
                  className="flex-grow py-1.5 px-3 rounded-xl text-[10px] font-bold font-mono tracking-widest uppercase border bg-blue-500/10 border-blue-500/25 hover:bg-blue-500/20 text-blue-400 flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-all"
                  title="Xenon will greet you dynamically using your name"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                  👋 Sapa Saya
                </button>

                <button
                  type="button"
                  onClick={toggleContinuousMode}
                  className={`flex-grow py-1.5 px-3 rounded-xl text-[10px] font-bold font-mono tracking-widest uppercase border flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-all ${
                    isContinuousMode 
                      ? 'bg-rose-500/20 border-rose-500/40 text-rose-400 animate-pulse font-extrabold shadow-inner'
                      : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400 hover:bg-emerald-500/20 font-bold'
                  }`}
                  title="Klik untuk menyalakan Mic terus-menerus (Gemini Live Session) - AI akan merespons lewat teks dan suara sekaligus!"
                >
                  <Radio className={`w-3.5 h-3.5 ${isContinuousMode ? 'animate-pulse' : ''}`} />
                  🎙️ Gemini Live: {isContinuousMode ? "AKTIF" : "OFF"}
                </button>
              </div>

              {/* Message inputs form */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                {/* Voice Listener Microphone trigger */}
                <button
                  type="button"
                  onClick={toggleListening}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer border ${
                    isListening 
                      ? 'bg-red-500 text-white border-red-600 animate-pulse shadow-md shadow-red-500/20' 
                      : lightTheme === 'studio'
                        ? 'border-slate-200 text-slate-700 hover:bg-slate-50 bg-white'
                        : 'border-white/10 text-slate-300 hover:bg-white/5 bg-black/40'
                  }`}
                  title={isListening ? "Hentikan mendengarkan suara" : "Dengar suara saya kustom (Speech-to-Text)"}
                >
                  {isListening ? <MicOff className="w-4.5 h-4.5" /> : <Mic className="w-4.5 h-4.5" />}
                </button>

                {/* Text prompt query input */}
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={isContinuousMode ? "Sesi Gemini Live aktif... Silakan bicara!" : isListening ? "Mendengarkan..." : "Ketik pesan..."}
                  disabled={isListening || isContinuousMode}
                  className={`flex-grow h-11 px-3.5 rounded-xl text-xs font-sans outline-none transition-all ${
                    lightTheme === 'studio'
                      ? 'bg-white/60 border border-slate-200 focus:border-slate-400 focus:bg-white'
                      : 'bg-black/30 border border-white/10 focus:border-white/20 focus:bg-black/85 text-white'
                  }`}
                />

                {/* Submit trigger button */}
                <button
                  type="submit"
                  disabled={!inputValue.trim() || isThinking || isListening || isContinuousMode}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                    inputValue.trim() && !isThinking && !isListening && !isContinuousMode
                      ? lightTheme === 'studio'
                        ? 'bg-[#1a1a1a] text-white hover:bg-black'
                        : lightTheme === 'sunset'
                          ? 'bg-orange-600 text-white hover:bg-orange-700'
                          : 'bg-pink-600 text-white hover:bg-pink-700'
                      : 'bg-slate-500/10 text-slate-400 border border-transparent opacity-40 cursor-not-allowed'
                  }`}
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>

              {/* Status Listening text indicator */}
              {listeningStatus && (
                <div className="text-[10px] text-red-500 font-mono font-bold uppercase tracking-wider text-center animate-pulse">
                  🎙️ {listeningStatus}
                </div>
              )}
            </div>

          </div>

          {/* B. PARAMETRIC VOCAL CONTROLS */}
          <div className={`border rounded-3xl p-4 shadow-md flex flex-col gap-3.5 ${
            lightTheme === 'studio' ? 'glass' : 'dark-glass'
          }`}>
            <span className="font-display font-semibold text-[10px] tracking-wider uppercase flex items-center gap-2 border-b border-slate-500/10 pb-2">
              <Settings className="w-3.5 h-3.5 text-blue-500" />
              Matriks Kalibrasi Suara (Voice Calibration)
            </span>

            {/* Voice dropdown selector */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between items-center text-[9px] font-mono font-bold tracking-widest text-slate-400 uppercase">
                <span>Pilihan Suara (TTS Speaker):</span>
                {isMuted && <span className="text-red-500 font-bold">MUTED</span>}
              </div>
              
              {voices.length === 0 ? (
                <div className="text-[10px] text-amber-500 font-mono">
                  Loading browser voice engines...
                </div>
              ) : (
                <select
                  id="voice-select-box"
                  value={selectedVoiceName}
                  onChange={(e) => {
                    setSelectedVoiceName(e.target.value);
                    setInputValue('');
                  }}
                  className={`w-full p-2 rounded-xl text-xs outline-none cursor-pointer ${
                    lightTheme === 'studio'
                      ? 'border border-slate-200 bg-slate-50 text-slate-700 focus:bg-white'
                      : 'border border-white/10 bg-black/40 text-slate-300 focus:bg-black/80'
                  }`}
                >
                  {voices.map((voice) => (
                    <option key={voice.name} value={voice.name} className="text-slate-800">
                      {voice.name} ({voice.lang})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Speaking parameters speed, pitch, mouth amp */}
            <div className="grid grid-cols-2 gap-3.5">
              
              {/* Speaking speed rate slider */}
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center text-[9px] font-mono tracking-wider text-slate-400 uppercase">
                  <span>Kecepatan:</span>
                  <span className="text-blue-500 font-bold">{rate.toFixed(2)}x</span>
                </div>
                <input
                  id="speed-multiplier-rate"
                  type="range"
                  min="0.6"
                  max="1.8"
                  step="0.05"
                  value={rate}
                  onChange={(e) => setRate(parseFloat(e.target.value))}
                  className="w-full accent-blue-500 h-1 rounded-lg bg-slate-200/50 cursor-pointer"
                />
              </div>

              {/* Mouth Intensity slider */}
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center text-[9px] font-mono tracking-wider text-slate-400 uppercase">
                  <span>Gerak Mulut (Jaw):</span>
                  <span className="text-blue-500 font-bold">{mouthIntensity.toFixed(1)}x</span>
                </div>
                <input
                  id="jaw-motion-multiplier"
                  type="range"
                  min="0.3"
                  max="1.8"
                  step="0.1"
                  value={mouthIntensity}
                  onChange={(e) => setMouthIntensity(parseFloat(e.target.value))}
                  className="w-full accent-blue-500 h-1 rounded-lg bg-slate-200/50 cursor-pointer"
                />
              </div>

            </div>

            {/* Quick controller footer reset & mute toggles */}
            <div className="flex items-center justify-between pt-1 border-t border-slate-500/5">
              <button
                type="button"
                onClick={() => {
                  setPitch(1.0);
                  setRate(1.05);
                  setMouthIntensity(1.1);
                }}
                className="text-[9px] text-blue-500 hover:text-blue-600 font-mono font-bold tracking-widest uppercase flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Matriks
              </button>

              <button
                type="button"
                onClick={() => setIsMuted(!isMuted)}
                className={`text-[9px] font-mono font-bold tracking-widest uppercase flex items-center gap-1 cursor-pointer ${
                  isMuted ? 'text-red-500' : 'text-slate-400 hover:text-slate-500'
                }`}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                {isMuted ? "Suara: Mati (MUTE)" : "Suara: Aktif"}
              </button>
            </div>
          </div>

        </section>

      </main>

      {/* FOOTER */}
      <footer className="max-w-7xl w-full mx-auto mt-8 border-t border-slate-500/10 pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] tracking-widest text-slate-400 font-mono font-bold uppercase">
        <div>
          AUDIO SYNTHESIS: HQ-33 • RESPONDER: GEMINI-3.5-FLASH
        </div>
        <div>
          © 2026 HUMAN INTERACTIVE GRAPHICS
        </div>
      </footer>

      {/* AI KEY MODAL DIALOGUE */}
      {showApiKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in transition-all">
          <div className={`w-full max-w-sm p-6 rounded-3xl border shadow-2xl transition-all ${
            lightTheme === 'studio' 
              ? 'bg-white text-slate-900 border-slate-200' 
              : 'bg-[#121218] text-white border-white/10'
          }`}>
            {/* Modal Heading */}
            <div className="flex justify-between items-center border-b border-slate-500/10 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-blue-500 animate-pulse" />
                <h3 className="font-display font-bold text-xs uppercase tracking-widest">
                  Koneksi AI (Settings)
                </h3>
              </div>
              <button 
                type="button"
                disabled={isValidatingKey}
                onClick={() => setShowApiKeyModal(false)}
                className="text-xs font-mono font-bold hover:opacity-75 uppercase tracking-wider cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Tutup ✕
              </button>
            </div>

            {/* Modal Body content */}
            <div className="space-y-4">
              <p className="text-xs opacity-75 leading-relaxed">
                Secara default, robot menggunakan kunci server publik kami. Jika Anda memiliki <strong>Gemini API Key</strong> sendiri, masukkan di bawah ini untuk koneksi pribadi berkecepatan tinggi tanpa batasan kuota.
              </p>

              <div className="space-y-1.5">
                <label className="text-[9px] font-mono tracking-wider text-slate-400 uppercase font-bold block">
                  Gemini API Key Anda:
                </label>
                <input
                  type="password"
                  value={tempApiKey}
                  disabled={isValidatingKey}
                  onChange={(e) => {
                    setTempApiKey(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="Masukkan API Key (AIzaSy...)"
                  className={`w-full p-3 rounded-2xl text-xs font-mono outline-none border transition-all ${
                    isValidatingKey ? 'opacity-50 cursor-not-allowed' : ''
                  } ${
                    lightTheme === 'studio'
                      ? 'bg-slate-50 border-slate-200 focus:border-slate-400 focus:bg-white text-slate-850'
                      : 'bg-black/30 border-white/10 focus:border-white/20 focus:bg-black/60 text-white'
                  }`}
                />
              </div>

              {/* Live validation error status box */}
              {validationError && (
                <div className="rounded-2xl p-3 bg-red-500/10 border border-red-500/20 text-[10px] text-red-400 leading-relaxed font-mono">
                  ⚠️ <strong>Gagal memverifikasi Kunci API:</strong>
                  <div className="mt-1 opacity-90 break-words">{validationError}</div>
                </div>
              )}

              {/* Validating indicator */}
              {isValidatingKey && (
                <div className="flex items-center gap-2 justify-center py-2 text-blue-400 text-[10px] font-mono font-bold animate-pulse">
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-blue-400 border-t-transparent animate-spin"></div>
                  <span>Sedang memverifikasi Kunci API dengan server Gemini...</span>
                </div>
              )}

              <div className="rounded-2xl p-3 bg-blue-500/10 border border-blue-500/15 text-[10px] text-blue-400 leading-relaxed font-mono">
                💡 API Key Anda disimpan dengan aman secara lokal di browser Anda (localStorage) dan dikirim langsung ke server proxy sandboxed kami untuk memanggil Google Gemini.
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 justify-end pt-2">
                {userApiKey && (
                  <button
                    type="button"
                    disabled={isValidatingKey}
                    onClick={() => {
                      localStorage.removeItem('XENON_GEMINI_API_KEY');
                      setUserApiKey('');
                      setTempApiKey('');
                      setValidationError(null);
                      setShowApiKeyModal(false);
                      const confirmText = "Koneksi kustom di-reset. Menggunakan Server Default.";
                      const helperMsg: ChatMessage = {
                        id: 'helper-' + Date.now(),
                        role: 'assistant',
                        text: confirmText,
                        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      };
                      setChatMessages(prev => [...prev, helperMsg]);
                      handleSpeak(confirmText);
                    }}
                    className="px-3.5 py-2.5 rounded-xl text-[9px] font-mono font-bold uppercase tracking-widest bg-red-500/10 hover:bg-red-500/20 text-red-400 cursor-pointer border border-red-500/20 transition-all mr-auto disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    Reset Key
                  </button>
                )}

                <button
                  type="button"
                  disabled={isValidatingKey}
                  onClick={async () => {
                    const trimmed = tempApiKey.trim();
                    
                    // Clear custom key and use default
                    if (!trimmed) {
                      localStorage.removeItem('XENON_GEMINI_API_KEY');
                      setUserApiKey('');
                      setTempApiKey('');
                      setValidationError(null);
                      setShowApiKeyModal(false);
                      const confirmText = "Menggunakan Kunci API Default Server kembali.";
                      const helperMsg: ChatMessage = {
                        id: 'helper-' + Date.now(),
                        role: 'assistant',
                        text: confirmText,
                        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      };
                      setChatMessages(prev => [...prev, helperMsg]);
                      handleSpeak(confirmText);
                      return;
                    }

                    // Validate custom API key
                    setIsValidatingKey(true);
                    setValidationError(null);

                    try {
                      const resVal = await fetch('/api/validate-key', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ apiKey: trimmed })
                      });

                      if (resVal.ok) {
                        const parsed = await resVal.json();
                        if (parsed.valid) {
                          localStorage.setItem('XENON_GEMINI_API_KEY', trimmed);
                          setUserApiKey(trimmed);
                          setShowApiKeyModal(false);
                          
                          const confirmText = "Koneksi kustom sukses divalidasi dan dikonfigurasi! Xenon siap merespon menggunakan Kunci API Anda.";
                          const helperMsg: ChatMessage = {
                            id: 'helper-' + Date.now(),
                            role: 'assistant',
                            text: confirmText,
                            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          };
                          setChatMessages(prev => [...prev, helperMsg]);
                          handleSpeak(confirmText);
                        } else {
                          setValidationError(parsed.error || "Kunci API ditolak oleh Google Gemini. Hubungkan Kunci API yang valid.");
                        }
                      } else {
                        setValidationError(`Kesalahan respon server (Status: ${resVal.status})`);
                      }
                    } catch (err: any) {
                      console.error("Validation error:", err);
                      setValidationError("Terganggu masalah jaringan, tidak dapat berkomunikasi ke Server.");
                    } finally {
                      setIsValidatingKey(false);
                    }
                  }}
                  className={`px-4.5 py-2.5 rounded-xl text-[9px] font-mono font-bold uppercase tracking-widest text-white cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                    lightTheme === 'studio' ? 'bg-[#1a1a1a] hover:bg-black' : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {isValidatingKey ? "Validasi..." : "Simpan & Verifikasi"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
