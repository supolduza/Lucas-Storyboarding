import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from '@google/genai';
import { 
  Upload, Image as ImageIcon, FileText, Settings, Play, 
  ChevronRight, Loader2, Sparkles, Film, AlignLeft, 
  Camera, Sun, Info, ArrowLeft, Download, CheckCircle2
} from 'lucide-react';

// --- Types ---
interface StoryboardSegment {
  segmentNumber: number;
  voiceover: string;
  visualDescription: string;
  imagePrompt: string;
  cameraAngle: string;
  lighting: string;
}

interface CreativeDirection {
  audience: string;
  tone: string;
  pacing: string;
  dialogue: boolean;
  aspectRatio: string;
  format: string;
  segments: string;
}

// --- Main App Component ---
export default function App() {
  const [step, setStep] = useState<number>(1);
  
  // Step 1 State
  const [script, setScript] = useState<string>('');
  const [referenceImage, setReferenceImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  
  // Step 2 State
  const [direction, setDirection] = useState<CreativeDirection>({
    audience: '',
    tone: '',
    pacing: 'Cinematic',
    dialogue: false,
    aspectRatio: '16:9',
    format: 'YouTube Long-form',
    segments: '15',
  });

  // Step 3 & 4 State
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [storyboard, setStoryboard] = useState<StoryboardSegment[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // --- Handlers ---
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setReferenceImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!script) {
      setError("Please provide a voiceover script.");
      return;
    }
    
    setStep(3);
    setIsGenerating(true);
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      let imagePart = null;
      if (referenceImage && imagePreview) {
        // Extract base64 data without the data:image/...;base64, prefix
        const base64Data = imagePreview.split(',')[1];
        imagePart = {
          inlineData: {
            mimeType: referenceImage.type,
            data: base64Data
          }
        };
      }

      const promptText = `You are an expert AI Storyboard Architect. Your task is to analyze the provided voiceover script and reference image, and generate a highly detailed, cinematically consistent storyboard.
      
      Creative Direction:
      - Target Audience: ${direction.audience || 'General'}
      - Emotional Tone: ${direction.tone || 'Neutral'}
      - Pacing: ${direction.pacing}
      - Dialogue in Visuals: ${direction.dialogue ? 'Yes' : 'No'}
      - Aspect Ratio: ${direction.aspectRatio}
      - Format: ${direction.format}
      - Requested Number of Segments: ${direction.segments || '10'}
      
      Instructions:
      1. Deeply analyze the script's structure, emotional beats, and narrative arcs.
      2. Break the script into approximately ${direction.segments || '10'} meaningful segments based on the pacing (${direction.pacing}).
      3. Study the provided reference image (if any) for art style, lighting, color grading, texture, mood, and composition.
      4. Generate highly detailed AI image prompts for each segment that preserve the stylistic coherence of the reference image.
      5. Return the storyboard as a JSON array of segments.
      
      Voiceover Script:
      ${script}`;

      const parts: any[] = [{ text: promptText }];
      if (imagePart) {
        parts.push(imagePart);
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                segmentNumber: { type: Type.INTEGER },
                voiceover: { type: Type.STRING, description: "The specific portion of the voiceover script for this segment." },
                visualDescription: { type: Type.STRING, description: "A detailed description of what is happening visually in this scene." },
                imagePrompt: { type: Type.STRING, description: "A highly detailed AI image generation prompt, incorporating the style from the reference image." },
                cameraAngle: { type: Type.STRING, description: "e.g., Wide Shot, Close-up, Low Angle" },
                lighting: { type: Type.STRING, description: "e.g., Cinematic, Moody, Bright, High Contrast" },
              },
              required: ["segmentNumber", "voiceover", "visualDescription", "imagePrompt", "cameraAngle", "lighting"]
            }
          }
        }
      });

      if (response.text) {
        const parsed = JSON.parse(response.text);
        setStoryboard(parsed);
        setStep(4);
      } else {
        throw new Error("No response generated.");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred during generation.");
      setStep(2); // Go back to step 2 on error
    } finally {
      setIsGenerating(false);
    }
  };

  const exportStoryboard = () => {
    if (!storyboard) return;
    const content = JSON.stringify(storyboard, null, 2);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'storyboard.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 font-sans selection:bg-indigo-500/30">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-zinc-800/50 bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30">
              <Film className="w-4 h-4 text-indigo-400" />
            </div>
            <h1 className="font-semibold tracking-tight text-zinc-100">AI Storyboard Architect</h1>
          </div>
          
          {/* Progress Steps */}
          <div className="hidden md:flex items-center gap-2 text-sm font-medium">
            {[
              { num: 1, label: 'Script & Style' },
              { num: 2, label: 'Direction' },
              { num: 3, label: 'Generate' },
              { num: 4, label: 'Storyboard' }
            ].map((s, i) => (
              <React.Fragment key={s.num}>
                <div className={`flex items-center gap-2 ${step >= s.num ? 'text-indigo-400' : 'text-zinc-600'}`}>
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= s.num ? 'bg-indigo-500/20 border border-indigo-500/30' : 'bg-zinc-800 border border-zinc-700'}`}>
                    {s.num}
                  </span>
                  <span className={step === s.num ? 'text-zinc-200' : ''}>{s.label}</span>
                </div>
                {i < 3 && <ChevronRight className="w-4 h-4 text-zinc-700" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          
          {/* STEP 1: Script & Reference Image */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto space-y-8"
            >
              <div className="space-y-2">
                <h2 className="text-3xl font-semibold tracking-tight">Let's build your narrative.</h2>
                <p className="text-zinc-400">Provide your voiceover script and a reference image to lock in your visual style.</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Script Input */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-sm font-medium text-zinc-300">
                      <FileText className="w-4 h-4 text-indigo-400" />
                      Voiceover Script
                    </label>
                    <span className="text-xs text-zinc-500">{script.length} chars</span>
                  </div>
                  <textarea
                    value={script}
                    onChange={(e) => setScript(e.target.value)}
                    placeholder="Paste your full voiceover script here..."
                    className="w-full h-[400px] bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 resize-none placeholder:text-zinc-600"
                  />
                </div>

                {/* Reference Image Input */}
                <div className="space-y-4">
                  <label className="flex items-center gap-2 text-sm font-medium text-zinc-300">
                    <ImageIcon className="w-4 h-4 text-indigo-400" />
                    Reference Image (Optional)
                  </label>
                  
                  <div className="relative w-full h-[400px] bg-zinc-900/50 border border-zinc-800 border-dashed rounded-xl overflow-hidden group transition-colors hover:bg-zinc-900">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    
                    {imagePreview ? (
                      <div className="absolute inset-0">
                        <img src={imagePreview} alt="Reference" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 to-transparent flex items-end p-4">
                          <div className="flex items-center gap-2 text-sm text-zinc-200 bg-zinc-900/80 backdrop-blur px-3 py-1.5 rounded-lg border border-zinc-700/50">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            Style Locked
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-500 p-6 text-center">
                        <div className="w-16 h-16 rounded-full bg-zinc-800/50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                          <Upload className="w-6 h-6 text-zinc-400" />
                        </div>
                        <p className="text-sm font-medium text-zinc-300 mb-1">Click or drag to upload</p>
                        <p className="text-xs text-zinc-500">Upload a frame that represents your desired lighting, color grading, and art style.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  onClick={() => setStep(2)}
                  disabled={!script.trim()}
                  className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 disabled:bg-zinc-800 disabled:text-zinc-500 text-white px-6 py-3 rounded-xl font-medium transition-colors"
                >
                  Next: Creative Direction
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Creative Direction */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-3xl mx-auto space-y-8"
            >
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setStep(1)}
                  className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="space-y-1">
                  <h2 className="text-3xl font-semibold tracking-tight">Creative Direction</h2>
                  <p className="text-zinc-400">Refine the parameters before we generate the storyboard.</p>
                </div>
              </div>

              <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-8 space-y-8">
                
                {/* Audience & Tone */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-zinc-300">Target Audience</label>
                    <input
                      type="text"
                      value={direction.audience}
                      onChange={(e) => setDirection({...direction, audience: e.target.value})}
                      placeholder="e.g., Tech enthusiasts, Kids 8-12..."
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-zinc-300 focus:outline-none focus:border-indigo-500/50"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-zinc-300">Emotional Tone</label>
                    <input
                      type="text"
                      value={direction.tone}
                      onChange={(e) => setDirection({...direction, tone: e.target.value})}
                      placeholder="e.g., Suspenseful, Uplifting, Educational..."
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-zinc-300 focus:outline-none focus:border-indigo-500/50"
                    />
                  </div>
                </div>

                {/* Pacing & Format */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-zinc-300">Pacing</label>
                    <select
                      value={direction.pacing}
                      onChange={(e) => setDirection({...direction, pacing: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-zinc-300 focus:outline-none focus:border-indigo-500/50 appearance-none"
                    >
                      <option>Slow & Atmospheric</option>
                      <option>Cinematic</option>
                      <option>Fast-cut / High Retention</option>
                    </select>
                  </div>
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-zinc-300">Format</label>
                    <select
                      value={direction.format}
                      onChange={(e) => setDirection({...direction, format: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-zinc-300 focus:outline-none focus:border-indigo-500/50 appearance-none"
                    >
                      <option>YouTube Long-form</option>
                      <option>Reels / Shorts / TikTok</option>
                      <option>Film / Documentary</option>
                      <option>Commercial</option>
                    </select>
                  </div>
                </div>

                {/* Aspect Ratio & Segments */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-zinc-300">Aspect Ratio</label>
                    <select
                      value={direction.aspectRatio}
                      onChange={(e) => setDirection({...direction, aspectRatio: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-zinc-300 focus:outline-none focus:border-indigo-500/50 appearance-none"
                    >
                      <option>16:9 (Widescreen)</option>
                      <option>9:16 (Vertical)</option>
                      <option>1:1 (Square)</option>
                      <option>2.35:1 (Cinematic Widescreen)</option>
                    </select>
                  </div>
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-zinc-300">Target Number of Segments</label>
                    <input
                      type="number"
                      value={direction.segments}
                      onChange={(e) => setDirection({...direction, segments: e.target.value})}
                      placeholder="e.g., 15"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-zinc-300 focus:outline-none focus:border-indigo-500/50"
                    />
                  </div>
                </div>

                {/* Toggles */}
                <div className="flex items-center justify-between p-4 bg-zinc-950 border border-zinc-800 rounded-lg">
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-zinc-300">Include Dialogue in Visuals?</label>
                    <p className="text-xs text-zinc-500">Should the AI prompts include text overlays or speech bubbles?</p>
                  </div>
                  <button
                    onClick={() => setDirection({...direction, dialogue: !direction.dialogue})}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${direction.dialogue ? 'bg-indigo-500' : 'bg-zinc-700'}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${direction.dialogue ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>

              </div>

              {error && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
                  {error}
                </div>
              )}

              <div className="flex justify-end pt-4">
                <button
                  onClick={handleGenerate}
                  className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white px-8 py-3 rounded-xl font-medium transition-colors shadow-lg shadow-indigo-500/20"
                >
                  <Sparkles className="w-4 h-4" />
                  Generate Storyboard
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: Generating */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-md mx-auto mt-20 text-center space-y-8"
            >
              <div className="relative w-24 h-24 mx-auto">
                <div className="absolute inset-0 border-4 border-indigo-500/20 rounded-full"></div>
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 border-4 border-indigo-500 border-t-transparent rounded-full"
                ></motion.div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Sparkles className="w-8 h-8 text-indigo-400" />
                </div>
              </div>
              
              <div className="space-y-2">
                <h3 className="text-2xl font-semibold">Architecting Storyboard...</h3>
                <p className="text-zinc-400 text-sm">Analyzing narrative arcs, extracting emotional beats, and crafting cinematically consistent prompts.</p>
              </div>

              <div className="space-y-3 text-left bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
                <div className="flex items-center gap-3 text-sm text-zinc-400">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                  <span>Structuring narrative segments...</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-zinc-400">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                  <span>Analyzing reference style...</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-zinc-400">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                  <span>Generating visual prompts...</span>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 4: Storyboard */}
          {step === 4 && storyboard && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-2">
                  <h2 className="text-3xl font-semibold tracking-tight">Your Storyboard</h2>
                  <p className="text-zinc-400">Generated {storyboard.length} segments based on your creative direction.</p>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setStep(1)}
                    className="px-4 py-2 rounded-lg border border-zinc-800 hover:bg-zinc-900 text-sm font-medium transition-colors"
                  >
                    Start Over
                  </button>
                  <button 
                    onClick={exportStoryboard}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-medium transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Export JSON
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6">
                {storyboard.map((segment, idx) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    key={idx} 
                    className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl overflow-hidden flex flex-col lg:flex-row"
                  >
                    {/* Left Column: Script & Context */}
                    <div className="lg:w-1/3 p-6 border-b lg:border-b-0 lg:border-r border-zinc-800/80 bg-zinc-900/20 space-y-6">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-sm font-bold text-zinc-300">
                          {segment.segmentNumber}
                        </span>
                        <h3 className="font-medium text-zinc-200">Voiceover</h3>
                      </div>
                      
                      <div className="relative">
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500/20 rounded-full"></div>
                        <p className="pl-4 text-zinc-300 italic leading-relaxed text-sm">
                          "{segment.voiceover}"
                        </p>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-zinc-800/50">
                        <div className="flex items-start gap-2 text-sm">
                          <Camera className="w-4 h-4 text-zinc-500 mt-0.5 shrink-0" />
                          <div>
                            <span className="text-zinc-500 block text-xs uppercase tracking-wider font-semibold mb-0.5">Camera</span>
                            <span className="text-zinc-300">{segment.cameraAngle}</span>
                          </div>
                        </div>
                        <div className="flex items-start gap-2 text-sm">
                          <Sun className="w-4 h-4 text-zinc-500 mt-0.5 shrink-0" />
                          <div>
                            <span className="text-zinc-500 block text-xs uppercase tracking-wider font-semibold mb-0.5">Lighting</span>
                            <span className="text-zinc-300">{segment.lighting}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Visuals & Prompts */}
                    <div className="lg:w-2/3 p-6 space-y-6">
                      <div className="space-y-2">
                        <h4 className="flex items-center gap-2 text-sm font-semibold text-zinc-400 uppercase tracking-wider">
                          <AlignLeft className="w-4 h-4" />
                          Visual Description
                        </h4>
                        <p className="text-zinc-200 text-sm leading-relaxed">
                          {segment.visualDescription}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <h4 className="flex items-center gap-2 text-sm font-semibold text-indigo-400 uppercase tracking-wider">
                          <Sparkles className="w-4 h-4" />
                          AI Image Prompt
                        </h4>
                        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 relative group">
                          <p className="text-zinc-300 text-sm font-mono leading-relaxed">
                            {segment.imagePrompt}
                          </p>
                          <button 
                            onClick={() => navigator.clipboard.writeText(segment.imagePrompt)}
                            className="absolute top-3 right-3 p-2 rounded-lg bg-zinc-800 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity hover:text-white hover:bg-zinc-700"
                            title="Copy Prompt"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  );
}

