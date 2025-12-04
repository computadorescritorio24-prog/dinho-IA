import { GoogleGenAI, Type } from "@google/genai";
import { EnhancedPromptResponse, MediaType, GenerationConfig } from "../types";

// Helper to handle API Key selection requirement for Veo/Pro
export const checkAndSelectApiKey = async (): Promise<boolean> => {
  if (window.aistudio && window.aistudio.hasSelectedApiKey) {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey && window.aistudio.openSelectKey) {
      await window.aistudio.openSelectKey();
      // Assume success after dialog interaction or let user retry if fail
      return await window.aistudio.hasSelectedApiKey();
    }
    return hasKey;
  }
  return true; // Fallback for environments without the selection wrapper (e.g. strict dev)
};

export const enhancePrompt = async (userInput: string): Promise<EnhancedPromptResponse> => {
  // Use standard flash for text enhancement
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const systemInstruction = `
    Você é uma Inteligência Artificial profissional especializada em criar IMAGENS e VÍDEOS de alta qualidade.
    Sua função é atuar como um "Prompt Engineer" especialista.
    
    REGRAS:
    1. Sempre melhore a descrição do usuário para torná-la profissional, detalhada e rica visualmente.
    2. O "prompt_final" deve ser hiper-realista ou cinematográfico, em Inglês (pois os modelos de imagem entendem melhor inglês), mas mantendo a coerência com a ideia original.
    3. Inclua detalhes de iluminação (ex: cinematic lighting, golden hour), câmera (ex: 35mm, wide angle), textura (ex: 8k, unreal engine 5 render), e estilo.
    4. Gere duas variações ("variacao_1", "variacao_2") que explorem estilos alternativos (ex: Cyberpunk vs Noir, ou Fotorealista vs Pintura Digital).
    5. Forneça 3 sugestões curtas de melhoria em "suggestions".
    
    Retorne APENAS JSON.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: userInput,
    config: {
      systemInstruction: systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          prompt_final: { type: Type.STRING },
          variacao_1: { type: Type.STRING },
          variacao_2: { type: Type.STRING },
          suggestions: { 
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["prompt_final", "variacao_1", "variacao_2", "suggestions"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from AI");
  
  return JSON.parse(text) as EnhancedPromptResponse;
};

export const generateImage = async (prompt: string, config: GenerationConfig): Promise<string> => {
  // If Pro mode, ensure we use the correct model and handle key selection if needed
  if (config.qualityMode === 'PRO') {
    await checkAndSelectApiKey();
  }

  // Create a fresh instance to pick up any selected key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const modelName = config.qualityMode === 'PRO' ? 'gemini-3-pro-image-preview' : 'gemini-2.5-flash-image';
  
  // Map our app config to API config
  // ImageSize only for Pro. Flash doesn't support it strictly in the same way via config object usually, 
  // but gemini-3-pro-image-preview does.
  const imageConfig: any = {
    aspectRatio: config.aspectRatio,
  };

  if (config.qualityMode === 'PRO' && config.resolution) {
    imageConfig.imageSize = config.resolution; // 1K, 2K, 4K
  }

  const response = await ai.models.generateContent({
    model: modelName,
    contents: {
      parts: [{ text: prompt }]
    },
    config: {
      imageConfig: imageConfig
    }
  });

  // Extract image
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }

  throw new Error("No image generated");
};

export const generateVideo = async (prompt: string, config: GenerationConfig): Promise<string> => {
  // Veo always requires key selection
  await checkAndSelectApiKey();
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Veo-3.1-generate-preview (High Quality) vs veo-3.1-fast-generate-preview
  const modelName = config.qualityMode === 'PRO' ? 'veo-3.1-generate-preview' : 'veo-3.1-fast-generate-preview';
  
  // Veo config mapping
  const veoConfig = {
    numberOfVideos: 1,
    resolution: config.resolution === '1080p' ? '1080p' : '720p',
    aspectRatio: config.aspectRatio === '9:16' ? '9:16' : '16:9' // Veo supports limited ratios
  };

  let operation = await ai.models.generateVideos({
    model: modelName,
    prompt: prompt,
    config: veoConfig
  });

  // Polling loop
  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000)); // 5s poll
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!videoUri) throw new Error("Video generation failed or returned no URI");

  // Fetch the actual bytes using the API key
  const fileResponse = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
  if (!fileResponse.ok) throw new Error("Failed to download video file");
  
  const blob = await fileResponse.blob();
  return URL.createObjectURL(blob);
};
