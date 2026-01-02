
export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
export type ModelType = 'flash' | 'pro';

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: number;
  model: ModelType;
}

export interface GenerationConfig {
  aspectRatio: AspectRatio;
  prompt: string;
  modelType: ModelType;
  base64Image?: string;
  mimeType?: string;
}
