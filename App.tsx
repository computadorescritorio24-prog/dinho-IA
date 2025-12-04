import React, { useState, useEffect } from 'react';
import { Sparkles, Video, Image as ImageIcon, Download, Maximize2, Loader2, Wand2, Settings2, History } from 'lucide-react';
import { enhancePrompt, generateImage, generateVideo, checkAndSelectApiKey } from './services/geminiService';
import { EnhancedPromptResponse, MediaType, GenerationConfig, GeneratedItem } from './types';

// Components defined within App.tsx to keep file count low as requested, structured clearly.

export default function App() {
  // State
  const [userInput, setUserInput] = useState('');
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [enhancedData, setEnhancedData] = useState<EnhancedPromptResponse | null>(null);
  const [selectedPrompt, setSelectedPrompt] = useState<string>('');
  
  const [mediaType, setMediaType] = useState<MediaType>('IMAGE');
  const [config, setConfig] = useState<GenerationConfig>({
    aspectRatio: '16:9',
    resolution: '1K', // Default for image
    qualityMode: 'PRO' // Defaulting to pro for "Professional AI" feel
  });
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedItems, setGeneratedItems] = useState<GeneratedItem[]>([]);
  const [currentGeneration, setCurrentGeneration] = useState<GeneratedItem | null>(null);

  const handleEnhance = async () => {
    if (!userInput.trim()) return;
    setIsEnhancing(true);
    try {
      const data = await enhancePrompt(userInput);
      setEnhancedData(data);
      setSelectedPrompt(data.prompt_final); // Default selection
    } catch (e) {
      console.error(e);
      alert("Erro ao otimizar o prompt. Tente novamente.");
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedPrompt) return;
    
    // Safety check for Veo/Pro features
    if (mediaType === 'VIDEO' || config.qualityMode === 'PRO') {
       try {
         await checkAndSelectApiKey();
       } catch (e) {
         console.error("API Key selection cancelled or failed", e);
         return;
       }
    }

    setIsGenerating(true);
    setCurrentGeneration(null);
    
    try {
      let url = '';
      if (mediaType === 'IMAGE') {
        url = await generateImage(selectedPrompt, config);
      } else {
        url = await generateVideo(selectedPrompt, {
          ...config,
          resolution: config.resolution === '1080p' ? '1080p' : '720p'
        });
      }
      
      const newItem: GeneratedItem = {
        id: Date.now().toString(),
        type: mediaType,
        url,
        prompt: selectedPrompt,
        timestamp: Date.now()
      };
      
      setGeneratedItems(prev => [newItem, ...prev]);
      setCurrentGeneration(newItem);
    } catch (e) {
      console.error(e);
      alert(`Erro na geração: ${e instanceof Error ? e.message : 'Erro desconhecido'}`);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-900 text-gray-100 selection:bg-brand-500 selection:text-white">
      {/* Header */}
      <header className="border-b border-white/10 bg-dark-950/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-purple-600 flex items-center justify-center">
              <Sparkles size={18} className="text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
              Visionary AI Studio
            </h1>
          </div>
          <div className="flex items-center gap-4">
             <button 
                onClick={() => window.open('https://ai.google.dev/gemini-api/docs/billing', '_blank')}
                className="text-xs text-gray-500 hover:text-brand-400 transition-colors hidden md:block"
             >
               Billing Info
             </button>
             <div className="h-8 w-8 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
               <Settings2 size={16} className="text-gray-400" />
             </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Panel: Controls & Input */}
        <div className="lg:col-span-5 space-y-8">
          
          {/* Step 1: Input */}
          <section className="bg-dark-800 rounded-2xl p-6 border border-white/5 shadow-xl">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-brand-400">
              <Wand2 size={20} />
              1. Criação do Prompt
            </h2>
            <div className="space-y-4">
              <textarea
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="Descreva sua ideia simples... (ex: um gato samurai cyberpunk na chuva)"
                className="w-full bg-dark-900 border border-white/10 rounded-xl p-4 min-h-[120px] focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all placeholder:text-gray-600 resize-none text-sm"
              />
              <button
                onClick={handleEnhance}
                disabled={isEnhancing || !userInput}
                className={`w-full py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all ${
                  isEnhancing || !userInput 
                    ? 'bg-white/5 text-gray-500 cursor-not-allowed' 
                    : 'bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-900/20'
                }`}
              >
                {isEnhancing ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
                {isEnhancing ? 'Otimizando...' : 'Otimizar com IA'}
              </button>
            </div>
          </section>

          {/* Step 2: Selection */}
          {enhancedData && (
            <section className="bg-dark-800 rounded-2xl p-6 border border-white/5 shadow-xl animate-fade-in">
              <h2 className="text-lg font-semibold mb-4 text-brand-400">2. Selecione a Versão</h2>
              <div className="space-y-3">
                {[
                  { id: 'final', label: 'Cinematográfico (Recomendado)', text: enhancedData.prompt_final },
                  { id: 'v1', label: 'Variação Criativa 1', text: enhancedData.variacao_1 },
                  { id: 'v2', label: 'Variação Criativa 2', text: enhancedData.variacao_2 },
                ].map((opt) => (
                  <div
                    key={opt.id}
                    onClick={() => setSelectedPrompt(opt.text)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all text-sm relative group ${
                      selectedPrompt === opt.text
                        ? 'bg-brand-900/20 border-brand-500/50'
                        : 'bg-dark-900 border-white/5 hover:border-white/10'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className={`text-xs font-bold uppercase tracking-wider ${
                        selectedPrompt === opt.text ? 'text-brand-400' : 'text-gray-500'
                      }`}>
                        {opt.label}
                      </span>
                      {selectedPrompt === opt.text && <div className="w-2 h-2 rounded-full bg-brand-500 shadow-[0_0_10px_rgba(14,165,233,0.5)]"></div>}
                    </div>
                    <p className="text-gray-300 leading-relaxed line-clamp-3 group-hover:line-clamp-none transition-all">
                      {opt.text}
                    </p>
                  </div>
                ))}
              </div>
              
              {/* Suggestions Chips */}
              <div className="mt-4 flex flex-wrap gap-2">
                 {enhancedData.suggestions.map((s, i) => (
                   <span key={i} className="text-xs px-2 py-1 rounded-md bg-white/5 text-gray-400 border border-white/5">
                     💡 {s}
                   </span>
                 ))}
              </div>
            </section>
          )}

          {/* Step 3: Config & Generate */}
          <section className={`bg-dark-800 rounded-2xl p-6 border border-white/5 shadow-xl transition-opacity ${!selectedPrompt ? 'opacity-50 pointer-events-none' : ''}`}>
             <h2 className="text-lg font-semibold mb-4 text-brand-400">3. Configuração de Saída</h2>
             
             {/* Media Type Toggle */}
             <div className="grid grid-cols-2 gap-2 p-1 bg-dark-900 rounded-xl mb-6">
                <button
                  onClick={() => setMediaType('IMAGE')}
                  className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
                    mediaType === 'IMAGE' ? 'bg-brand-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <ImageIcon size={16} /> Imagem
                </button>
                <button
                  onClick={() => setMediaType('VIDEO')}
                  className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
                    mediaType === 'VIDEO' ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Video size={16} /> Vídeo (Veo)
                </button>
             </div>

             <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                   <label className="text-xs text-gray-500 mb-2 block uppercase tracking-wider">Proporção</label>
                   <select 
                     value={config.aspectRatio}
                     onChange={(e) => setConfig({...config, aspectRatio: e.target.value})}
                     className="w-full bg-dark-900 text-gray-200 text-sm rounded-lg border border-white/10 p-2.5 outline-none focus:border-brand-500"
                   >
                     <option value="16:9">16:9 (Cinema)</option>
                     <option value="9:16">9:16 (Stories)</option>
                     <option value="1:1">1:1 (Square)</option>
                     {mediaType === 'IMAGE' && <option value="4:3">4:3 (Photo)</option>}
                     {mediaType === 'IMAGE' && <option value="3:4">3:4 (Portrait)</option>}
                   </select>
                </div>
                <div>
                   <label className="text-xs text-gray-500 mb-2 block uppercase tracking-wider">Qualidade</label>
                   <select 
                      value={config.qualityMode}
                      onChange={(e) => setConfig({...config, qualityMode: e.target.value as any})}
                      className="w-full bg-dark-900 text-gray-200 text-sm rounded-lg border border-white/10 p-2.5 outline-none focus:border-brand-500"
                   >
                     <option value="STANDARD">Standard (Rápido)</option>
                     <option value="PRO">Pro (Alta Definição)</option>
                   </select>
                </div>
             </div>

             <button
                onClick={handleGenerate}
                disabled={isGenerating}
                className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-3 transition-all relative overflow-hidden ${
                  mediaType === 'VIDEO' 
                   ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500' 
                   : 'bg-gradient-to-r from-brand-600 to-cyan-600 hover:from-brand-500 hover:to-cyan-500'
                } text-white shadow-xl disabled:opacity-70 disabled:cursor-not-allowed`}
             >
                {isGenerating ? (
                  <>
                    <Loader2 className="animate-spin" />
                    <span className="animate-pulse">Gerando {mediaType === 'VIDEO' ? 'Vídeo (Veo)' : 'Imagem'}...</span>
                  </>
                ) : (
                   <>
                     {mediaType === 'VIDEO' ? <Video /> : <ImageIcon />}
                     Gerar {mediaType === 'VIDEO' ? 'Cena' : 'Arte'}
                   </>
                )}
             </button>
             {mediaType === 'VIDEO' && (
               <p className="text-center text-xs text-gray-500 mt-3">
                 A geração de vídeo com Veo pode levar 1-2 minutos.
               </p>
             )}
          </section>

        </div>

        {/* Right Panel: Preview & History */}
        <div className="lg:col-span-7 space-y-8">
           
           {/* Main Display */}
           <div className="bg-dark-800 rounded-2xl border border-white/5 shadow-2xl overflow-hidden min-h-[500px] flex flex-col relative">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-500 to-transparent opacity-20"></div>
              
              {isGenerating ? (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-6">
                   <div className="relative">
                     <div className="w-20 h-20 rounded-full border-2 border-brand-500/20 animate-ping absolute"></div>
                     <div className="w-20 h-20 rounded-full border-2 border-t-brand-500 border-r-brand-500 border-b-transparent border-l-transparent animate-spin"></div>
                     <div className="w-20 h-20 rounded-full flex items-center justify-center absolute inset-0">
                        {mediaType === 'VIDEO' ? <Video className="text-brand-500" /> : <ImageIcon className="text-brand-500" />}
                     </div>
                   </div>
                   <div>
                     <h3 className="text-xl font-medium text-white mb-2">Criando sua obra de arte</h3>
                     <p className="text-gray-400 max-w-sm mx-auto">
                       A IA está processando pixels, luzes e texturas para materializar seu prompt:
                     </p>
                     <p className="text-sm text-brand-400 mt-2 italic">"{selectedPrompt.slice(0, 60)}..."</p>
                   </div>
                </div>
              ) : currentGeneration ? (
                <div className="flex-1 flex flex-col h-full">
                  <div className="flex-1 bg-black flex items-center justify-center relative group">
                     {currentGeneration.type === 'IMAGE' ? (
                       <img 
                         src={currentGeneration.url} 
                         alt="Generated" 
                         className="max-h-[600px] w-auto object-contain shadow-2xl"
                       />
                     ) : (
                       <video 
                         src={currentGeneration.url} 
                         controls 
                         autoPlay 
                         loop
                         className="max-h-[600px] w-auto object-contain shadow-2xl"
                       />
                     )}
                     
                     <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <a 
                          href={currentGeneration.url} 
                          download={`visionary_ai_${Date.now()}.${currentGeneration.type === 'IMAGE' ? 'png' : 'mp4'}`}
                          className="p-2 bg-black/50 backdrop-blur text-white rounded-lg hover:bg-brand-600 transition-colors"
                          title="Download"
                        >
                          <Download size={20} />
                        </a>
                        <button className="p-2 bg-black/50 backdrop-blur text-white rounded-lg hover:bg-brand-600 transition-colors">
                          <Maximize2 size={20} />
                        </button>
                     </div>
                  </div>
                  <div className="p-4 bg-dark-900 border-t border-white/5">
                     <p className="text-sm text-gray-400 font-mono">
                        <span className="text-brand-500 font-bold">PROMPT:</span> {currentGeneration.prompt}
                     </p>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-gray-600 space-y-4">
                  <div className="w-24 h-24 rounded-2xl bg-white/5 flex items-center justify-center">
                    <Sparkles size={40} className="opacity-20" />
                  </div>
                  <p>Sua criação aparecerá aqui</p>
                </div>
              )}
           </div>

           {/* History Grid */}
           {generatedItems.length > 0 && (
             <div className="space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500 flex items-center gap-2">
                  <History size={16} /> Galeria Recente
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                   {generatedItems.map((item) => (
                     <div 
                       key={item.id} 
                       onClick={() => setCurrentGeneration(item)}
                       className={`aspect-square rounded-xl bg-dark-800 border border-white/5 overflow-hidden cursor-pointer relative group transition-all hover:border-brand-500/50 ${
                         currentGeneration?.id === item.id ? 'ring-2 ring-brand-500' : ''
                       }`}
                     >
                        {item.type === 'IMAGE' ? (
                          <img src={item.url} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" alt="" />
                        ) : (
                          <video src={item.url} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2">
                           <div className="flex justify-between items-center">
                              <span className="text-[10px] font-bold bg-brand-600 px-1.5 py-0.5 rounded text-white">
                                {item.type}
                              </span>
                           </div>
                        </div>
                     </div>
                   ))}
                </div>
             </div>
           )}

        </div>
      </main>
    </div>
  );
}

// Add global type for window.aistudio
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}
