export interface EnhancedPromptResponse {
  prompt_final: string;
  variacao_1: string;
  variacao_2: string;
  suggestions: string[];
}

export type MediaType = 'IMAGE' | 'VIDEO';

export interface GenerationConfig {
  aspectRatio: string;
  resolution?: '1K' | '2K' | '4K' | '720p' | '1080p'; // Image can be 1K/2K/4K, Video 720p/1080p
  qualityMode: 'STANDARD' | 'PRO'; // Standard (Flash), Pro (Pro/Veo)
}

export interface GeneratedItem {
  id: string;
  type: MediaType;
  url: string;
  prompt: string;
  timestamp: number;
}
