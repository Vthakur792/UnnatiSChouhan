import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { 
  Heart, 
  MessageSquare, 
  ChevronRight, 
  Upload, 
  Send, 
  Activity, 
  Image as ImageIcon,
  Loader2,
  X,
  Stethoscope,
  CheckCircle2,
  ExternalLink,
  Key,
  Terminal,
  Code2,
  BrainCircuit
} from 'lucide-react';

// --- Types ---
type Page = 'home' | 'input' | 'chatbot';

interface HeartHealthData {
  age: string;
  sex: 'male' | 'female';
  cp: string; 
  trestbps: string; 
  chol: string; 
  thalach: string; 
  ca: string; 
}

interface AnalysisResult {
  risk_score: number;
  risk_level: string;
  clinical_analysis: string;
}

interface Message {
  role: 'user' | 'model';
  text: string;
  image?: string;
}

// --- Constants & Config ---
const HABIT_POINTERS = [
  "Maintain regular physical activity: 150 mins/week.",
  "Follow a balanced Mediterranean-style diet.",
  "Ensure consistent sleep patterns (7-9 hours).",
  "Implement stress management techniques (Meditation).",
  "Regular monitoring of blood pressure and lipids."
];

const RISK_LEVEL_DETAILS: Record<string, { title: string, summary: string, advice: string[] }> = {
  Low: {
    title: "Low Risk Profile",
    summary: "Clinical data suggests a minimal probability of heart disease. Focus on maintaining current healthy habits.",
    advice: HABIT_POINTERS
  },
  Medium: {
    title: "Moderate Risk Profile",
    summary: "Elevated risk factors detected. Professional clinical consultation and diagnostic screening (ECG/Stress Test) are advised.",
    advice: HABIT_POINTERS
  },
  High: {
    title: "High Risk Profile",
    summary: "Critical clinical markers identified. Immediate medical evaluation by a cardiologist is strongly recommended.",
    advice: HABIT_POINTERS
  }
};

// --- API Service Logic ---

async function handleApiError(error: any) {
  const errorMessage = JSON.stringify(error).toLowerCase();
  console.error("Cardia Engine Error Trace:", error);
  
  if (
    errorMessage.includes("403") || 
    errorMessage.includes("permission") || 
    errorMessage.includes("not found") ||
    errorMessage.includes("permission_denied") ||
    errorMessage.includes("forbidden")
  ) {
    if (window.aistudio?.openSelectKey) {
      alert("API Permission Required: Please ensure you have selected a valid API key to use advanced diagnostic features.");
      await window.aistudio.openSelectKey();
      return true;
    }
  }
  return false;
}

const localFallback = (form: HeartHealthData): AnalysisResult => {
  const ageVal = Number(form.age) || 45;
  const cholVal = Number(form.chol) || 200;
  const thalachVal = Number(form.thalach) || 150;
  
  const ageFactor = Math.max(0, (ageVal - 30) / 50);
  const cholFactor = Math.max(0, (cholVal - 150) / 250);
  const thalachFactor = Math.max(0, (200 - thalachVal) / 200);

  const score = Math.min(100, Math.round((ageFactor * 40 + cholFactor * 30 + thalachFactor * 30) * 100));
  let level = "Low";
  if (score >= 60) level = "High";
  else if (score >= 30) level = "Medium";

  return {
    risk_score: score,
    risk_level: level,
    clinical_analysis: `Manual computation fallback: Risk identified at ${score}%. Local calculation active due to connectivity constraints.`
  };
};

async function performAnalysis(features: HeartHealthData): Promise<AnalysisResult> {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analyze heart health data. Inputs: Age ${features.age}, Sex ${features.sex}, Chest Pain Type Code ${features.cp}, Resting BP ${features.trestbps}, Cholesterol ${features.chol}, Max Heart Rate ${features.thalach}, Number of vessels ${features.ca}. Provide risk assessment.`,
      config: {
        systemInstruction: "You are a specialized cardiology analyst. Respond with valid JSON only. The risk_score MUST be an integer representing a percentage (0-100).",
        responseMimeType: "application/json",
        thinkingConfig: { thinkingBudget: 0 },
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            risk_score: { 
              type: Type.INTEGER, 
              description: "Heart disease risk probability as an integer between 0 and 100." 
            },
            risk_level: { type: Type.STRING },
            clinical_analysis: { type: Type.STRING }
          },
          required: ["risk_score", "risk_level", "clinical_analysis"]
        }
      }
    });
    
    const parsed = JSON.parse(response.text || '{}') as AnalysisResult;
    return { 
      ...parsed, 
      risk_score: Math.min(100, Math.max(0, Math.round(parsed.risk_score))) 
    };
  } catch (error) {
    await handleApiError(error);
    return localFallback(features);
  }
}

// --- Shared Components ---

const DisclaimerMarquee = () => (
  <div className="fixed top-0 left-0 right-0 z-[60] bg-black text-white text-[10px] py-1 text-center font-bold uppercase tracking-widest overflow-hidden">
    <div className="flex animate-marquee whitespace-nowrap">
      {[...Array(10)].map((_, i) => (
        <span key={i} className="mx-8">!! do cross check with a professional everything that AI says is not true !!</span>
      ))}
    </div>
  </div>
);

const DeveloperSetup = () => (
  <div className="mt-12 p-6 bg-slate-900 rounded-xl text-left border border-slate-800 font-mono shadow-2xl">
    <div className="flex items-center gap-2 mb-4 text-slate-400 border-b border-slate-800 pb-2">
      <Terminal className="w-4 h-4" />
      <span className="text-xs font-bold uppercase tracking-widest">Developer Troubleshooting (Local Proxy)</span>
    </div>
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-[10px] text-emerald-500 font-bold"># Step 1: Install Proxy</p>
        <code className="block text-xs text-slate-300 bg-black/50 p-2 rounded leading-loose">
          pip install 'litellm[proxy]'
        </code>
      </div>
      <div className="space-y-1">
        <p className="text-[10px] text-emerald-500 font-bold"># Step 2: Configure Environment</p>
        <code className="block text-xs text-slate-300 bg-black/50 p-2 rounded leading-loose break-all">
          export API_KEY="your_api_key_here"
        </code>
      </div>
      <div className="space-y-1">
        <p className="text-[10px] text-emerald-500 font-bold"># Step 3: Launch Local Server</p>
        <code className="block text-xs text-slate-300 bg-black/50 p-2 rounded leading-loose">
          litellm --model gemini/gemini-3-flash-preview
        </code>
      </div>
    </div>
  </div>
);

const Navbar = ({ currentPage, setPage }: { currentPage: Page, setPage: (p: Page) => void }) => (
  <nav className="fixed top-6 left-0 right-0 z-50 h-16 bg-white/80 backdrop-blur-md border-b border-gray-100">
    <div className="max-w-6xl mx-auto px-6 h-full flex justify-between items-center">
      <div className="flex items-center gap-2 cursor-pointer" onClick={() => setPage('home')}>
        <div className="bg-pms152 p-1.5 rounded-lg">
          <Heart className="w-5 h-5 text-white fill-white" />
        </div>
        <span className="text-xl font-bold text-black tracking-tight">Cardia</span>
      </div>
      <div className="flex items-center space-x-4 md:space-x-8">
        <button onClick={() => setPage('home')} className={`text-[10px] md:text-xs font-semibold tracking-wide transition-colors ${currentPage === 'home' ? 'text-black border-b-2 border-black pb-1' : 'text-gray-600 hover:text-black'}`}>Home</button>
        <button onClick={() => setPage('input')} className={`text-[10px] md:text-xs font-semibold tracking-wide transition-colors ${currentPage === 'input' ? 'text-black border-b-2 border-black pb-1' : 'text-gray-600 hover:text-black'}`}>Risk Analysis</button>
        <button onClick={() => setPage('chatbot')} className={`text-[10px] md:text-xs font-semibold tracking-wide transition-colors ${currentPage === 'chatbot' ? 'text-black border-b-2 border-black pb-1' : 'text-gray-600 hover:text-black'}`}>Assistant</button>
      </div>
    </div>
  </nav>
);

const Footer = ({ authors }: { authors: string }) => (
  <footer className="w-full py-8 text-center mt-auto border-t border-gray-50 bg-white">
    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.4em]">{authors}</p>
  </footer>
);

// --- Pages ---

const Home = ({ setPage }: { setPage: (p: Page) => void }) => (
  <div className="pt-48 pb-12 flex flex-col min-h-screen bg-[#F8FAFC]">
    <div className="max-w-4xl mx-auto px-6 text-center flex-1">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-gray-200 text-gray-600 text-[10px] font-medium mb-8 shadow-sm">
        <Activity className="w-3 h-3 text-pms152" /> Powered by Advanced Medical AI
      </div>
      <h1 className="text-5xl md:text-7xl font-bold text-black mb-6 tracking-tight">
        Precision Cardiology <br className="hidden md:block" /> Intelligence
      </h1>
      <p className="max-w-2xl mx-auto text-base text-gray-600 mb-10 leading-relaxed font-medium">
        Harnessing clinical data and medical vision to provide instant cardiovascular risk insights and patient guidance.
      </p>
      
      <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
        <button 
          onClick={() => setPage('input')}
          className="px-8 py-3.5 bg-pms294 text-white rounded-lg font-bold hover:bg-pms152 transition-all text-sm flex items-center justify-center gap-2 shadow-lg"
        >
          Begin Risk Analysis <ChevronRight className="w-4 h-4" />
        </button>
        <button 
          onClick={() => setPage('chatbot')}
          className="px-8 py-3.5 bg-white text-black border border-gray-300 rounded-lg font-bold hover:border-pms152 hover:text-pms152 transition-all text-sm flex items-center justify-center gap-2 shadow-md"
        >
          Cardia Assistant <MessageSquare className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left max-w-5xl mx-auto mb-16">
        {[
          { icon: <Activity className="w-5 h-5 text-pms294" />, title: "Marker Analysis", desc: "Automated processing of biometric heart health indicators." },
          { icon: <ImageIcon className="w-5 h-5 text-pms152" />, title: "Medical Vision", desc: "Interpret ECGs and lab reports with high-fidelity vision models." },
          { icon: <Stethoscope className="w-5 h-5 text-pms294" />, title: "Clinical Logic", desc: "Reasoned medical guidance based on established cardiology benchmarks." }
        ].map((feat, i) => (
          <div key={i} className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:border-pms152 hover:shadow-lg transition-all">
            <div className="bg-gray-50 w-10 h-10 rounded-lg flex items-center justify-center mb-6">
              {feat.icon}
            </div>
            <h3 className="text-sm font-bold mb-3 text-black uppercase tracking-tight">{feat.title}</h3>
            <p className="text-xs text-gray-500 font-medium leading-relaxed">{feat.desc}</p>
          </div>
        ))}
      </div>
    </div>
    <Footer authors="by aashi" />
  </div>
);

const RiskAnalysis = () => {
  const [formData, setFormData] = useState<HeartHealthData>({
    age: '', sex: 'male', cp: '1', trestbps: '', chol: '', thalach: '', ca: '0'
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await performAnalysis(formData);
    setResult(res);
    setLoading(false);
  };

  return (
    <div className="pt-40 flex flex-col min-h-screen bg-[#F8FAFC]">
      <div className="max-w-5xl mx-auto px-6 flex-1 w-full">
        <div className="mb-12">
          <h2 className="text-3xl font-bold text-black mb-2">Heart Health Profiling</h2>
          <p className="text-gray-500 font-medium text-sm">Submit biometric data for AI-assisted clinical risk scoring.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-11 gap-8 mb-16">
          <div className="lg:col-span-6">
            <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-black uppercase tracking-wider">Age</label>
                  <input required type="number" placeholder="45" className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:ring-1 focus:ring-pms294" value={formData.age} onChange={e => setFormData({...formData, age: e.target.value})} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-black uppercase tracking-wider">Sex</label>
                  <select className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none cursor-pointer" value={formData.sex} onChange={e => setFormData({...formData, sex: e.target.value as 'male' | 'female'})}>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-black uppercase tracking-wider">Chest Pain Type</label>
                <select className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none cursor-pointer" value={formData.cp} onChange={e => setFormData({...formData, cp: e.target.value})}>
                  <option value="1">Typical Angina (1)</option>
                  <option value="2">Atypical Angina (2)</option>
                  <option value="3">Non-anginal Pain (3)</option>
                  <option value="4">Asymptomatic (4)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-black uppercase tracking-wider">Resting BP (mm Hg)</label>
                  <input required type="number" placeholder="120" className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:ring-1 focus:ring-pms294" value={formData.trestbps} onChange={e => setFormData({...formData, trestbps: e.target.value})} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-black uppercase tracking-wider">Cholesterol (mg/dl)</label>
                  <input required type="number" placeholder="200" className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:ring-1 focus:ring-pms294" value={formData.chol} onChange={e => setFormData({...formData, chol: e.target.value})} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-black uppercase tracking-wider">Max Heart Rate</label>
                  <input required type="number" placeholder="150" className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:ring-1 focus:ring-pms294" value={formData.thalach} onChange={e => setFormData({...formData, thalach: e.target.value})} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-black uppercase tracking-wider">Major Vessels (0-3)</label>
                  <input required type="number" min="0" max="3" className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:ring-1 focus:ring-pms294" value={formData.ca} onChange={e => setFormData({...formData, ca: e.target.value})} />
                </div>
              </div>

              <button disabled={loading} type="submit" className="w-full py-3.5 bg-pms294 text-white rounded-lg font-bold text-sm hover:bg-pms152 disabled:bg-gray-300 transition-all flex items-center justify-center gap-2 shadow-md">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Run Clinical Engine <Activity className="w-4 h-4" /></>}
              </button>
            </form>
          </div>

          <div className="lg:col-span-5">
            <div className={`h-full min-h-[400px] bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center p-8 transition-all ${result ? 'border-pms294/20' : ''}`}>
              {result ? (
                <div className="w-full animate-fadeIn">
                  <div className="flex flex-col items-center mb-8">
                    <div className="w-32 h-32 flex items-center justify-center relative mb-4">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-gray-50" />
                        <circle 
                          cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" 
                          strokeDasharray={2 * Math.PI * 58} 
                          strokeDashoffset={2 * Math.PI * 58 * (1 - result.risk_score / 100)} 
                          className={`${result.risk_level === 'High' ? 'text-red-500' : result.risk_level === 'Medium' ? 'text-pms152' : 'text-emerald-500'} transition-all duration-1000 ease-out`}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="absolute text-3xl font-bold text-black">{result.risk_score}%</span>
                    </div>
                    <div className={`px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                      result.risk_level === 'High' ? 'bg-red-50 text-red-600' : 'bg-pms152/10 text-pms152'
                    }`}>
                      {result.risk_level} Risk Category
                    </div>
                  </div>
                  <div className="text-left space-y-6">
                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                       <p className="text-xs font-bold text-gray-700 leading-relaxed italic">
                        "{result.clinical_analysis}"
                      </p>
                    </div>
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Medical Guidance</h4>
                      {(RISK_LEVEL_DETAILS[result.risk_level]?.advice || []).slice(0, 3).map((item, idx) => (
                        <div key={idx} className="flex gap-2 text-[10px] text-gray-500 font-medium items-start">
                          <CheckCircle2 className="w-3.5 h-3.5 text-pms294 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="opacity-40 flex flex-col items-center">
                  <BrainCircuit className="w-16 h-16 text-pms294 mb-4" />
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-[0.2em]">Awaiting Data Input</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer authors="by aashi and unnati" />
    </div>
  );
};

const Chatbot = () => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: 'Cardia Assistant Online. I am equipped for text inquiry and medical vision analysis. How can I assist with your cardiovascular concerns today?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showDevSetup, setShowDevSetup] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setSelectedImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async () => {
    if (!input.trim() && !selectedImage) return;

    const userMsg: Message = { role: 'user', text: input, image: selectedImage || undefined };
    setMessages(prev => [...prev, userMsg]);
    
    const imageToSend = selectedImage;
    const currentInput = input;
    
    setInput('');
    setSelectedImage(null);
    setLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const parts: any[] = [{ text: currentInput || "Analyze this medical documentation." }];
      
      let modelName = 'gemini-3-flash-preview';
      if (imageToSend) {
        modelName = 'gemini-3-pro-image-preview';
        parts.push({
          inlineData: {
            mimeType: 'image/jpeg',
            data: imageToSend.split(',')[1]
          }
        });
      }

      const response = await ai.models.generateContent({
        model: modelName,
        contents: { parts },
        config: {
          systemInstruction: "You are the Cardia Health Assistant. Provide expert-level cardiology insights. Always clarify that you are an AI. Maintain a professional, empathetic tone.",
          thinkingConfig: { thinkingBudget: 0 }
        }
      });

      setMessages(prev => [...prev, { role: 'model', text: response.text || "Diagnostic cycle completed with no response data." }]);
    } catch (error: any) {
      const triggered = await handleApiError(error);
      if (triggered) {
        setMessages(prev => [...prev, { role: 'model', text: "Access Restricted: This feature requires a higher-tier API key for vision tasks. Please use the selection dialog." }]);
      } else {
        setMessages(prev => [...prev, { role: 'model', text: "Connection Fault: Unable to reach clinical reasoning engine. Verify connectivity and try again." }]);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-40 flex flex-col h-screen bg-[#F8FAFC]">
      <div className="max-w-5xl mx-auto px-6 flex-1 flex flex-col w-full overflow-hidden pb-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 flex-1 flex flex-col overflow-hidden mb-6">
          <div className="p-6 border-b border-gray-50 flex items-center justify-between bg-white sticky top-0 z-10">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-pms294/5 rounded-lg flex items-center justify-center text-pms294">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-black text-sm tracking-tight">Diagnostic Assistant</h3>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-emerald-400 rounded-full animate-blink" />
                  <span className="text-[9px] text-gray-400 uppercase font-bold tracking-widest">Active Node</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowDevSetup(!showDevSetup)} className="p-2 text-slate-400 hover:text-pms294 transition-colors">
                <Code2 className="w-5 h-5" />
              </button>
              <button onClick={() => window.aistudio?.openSelectKey?.()} className="p-2 text-slate-400 hover:text-pms152 transition-colors" title="Manage Keys">
                <Key className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 bg-white custom-scrollbar relative">
            {showDevSetup && (
              <div className="mb-8 animate-fadeIn">
                <div className="relative">
                  <button onClick={() => setShowDevSetup(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white z-10">
                    <X className="w-4 h-4" />
                  </button>
                  <DeveloperSetup />
                </div>
              </div>
            )}
            
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-6 py-4 shadow-sm border border-gray-100 ${
                  m.role === 'user' ? 'bg-pms294 text-white' : 'bg-gray-50/50 text-black'
                }`}>
                  {m.image && (
                    <div className="mb-3 rounded-lg overflow-hidden border border-white/20 bg-black/5 p-1">
                      <img src={m.image} alt="report_visual" className="max-h-64 w-auto object-contain" />
                    </div>
                  )}
                  <p className="text-sm leading-relaxed font-medium">{m.text}</p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-50/50 rounded-2xl px-6 py-4 flex items-center gap-3 border border-gray-100">
                  <Loader2 className="w-4 h-4 animate-spin text-pms152" />
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Processing Clinical Logic...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="p-6 bg-white border-t border-gray-50">
            {selectedImage && (
              <div className="mb-4 flex items-center gap-3 bg-gray-50 p-2 rounded-lg border border-gray-100 w-fit">
                <div className="relative">
                  <img src={selectedImage} alt="preview" className="w-12 h-12 object-cover rounded-md" />
                  <button onClick={() => setSelectedImage(null)} className="absolute -top-1.5 -right-1.5 bg-black text-white p-0.5 rounded-full shadow-md">
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <span className="text-[10px] font-bold text-gray-400 uppercase">Image Staged</span>
              </div>
            )}
            <div className="flex items-center gap-3 bg-gray-50 p-1.5 rounded-xl border border-gray-200">
              <input type="file" className="hidden" ref={fileInputRef} accept="image/*" onChange={handleImageUpload} />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 bg-white text-gray-500 hover:text-pms152 hover:border-pms152 rounded-lg border border-gray-200 shadow-sm transition-all"
              >
                <Upload className="w-4 h-4" />
              </button>
              <input 
                type="text" 
                placeholder="Ask about symptoms, reports, or heart health..." 
                className="flex-1 px-3 bg-transparent text-black font-medium placeholder-gray-400 outline-none text-sm"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
              />
              <button 
                onClick={handleSend}
                disabled={loading || (!input.trim() && !selectedImage)}
                className="p-2.5 bg-pms294/10 text-pms294 rounded-lg hover:bg-pms152 hover:text-white disabled:opacity-20 transition-all"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
        <Footer authors="by aashi and unnati" />
      </div>
    </div>
  );
};

const App = () => {
  const [page, setPage] = useState<Page>('home');

  useEffect(() => {
    // Initial key selection check if available
    const checkKey = async () => {
      if (window.aistudio?.hasSelectedApiKey) {
        await window.aistudio.hasSelectedApiKey();
      }
    };
    checkKey();
  }, []);

  return (
    <div className="min-h-screen bg-white">
      <DisclaimerMarquee />
      <Navbar currentPage={page} setPage={setPage} />
      <main className="transition-all duration-300">
        {page === 'home' && <Home setPage={setPage} />}
        {page === 'input' && <RiskAnalysis />}
        {page === 'chatbot' && <Chatbot />}
      </main>
    </div>
  );
};

const rootElement = document.getElementById('root');
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(<App />);
}