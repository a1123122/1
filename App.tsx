
import React, { useState, useRef } from 'react';
import { AspectRatio, GeneratedImage, ModelType } from './types';
import { generateImage } from './services/geminiService';
import ImageCard from './components/ImageCard';
import LoadingOverlay from './components/LoadingOverlay';

declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
  interface Window {
    // Remove readonly to avoid "All declarations of 'aistudio' must have identical modifiers" error
    aistudio: AIStudio;
  }
}

const App: React.FC = () => {
  const [prompt, setPrompt] = useState('隨機出貨');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [modelType, setModelType] = useState<ModelType>('flash');
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<{ message: string; type?: '403_PRO' | 'RECONNECT' } | null>(null);
  
  const [baseImage, setBaseImage] = useState<{data: string, type: string} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      setBaseImage({ data: base64String, type: file.type });
    };
    reader.readAsDataURL(file);
  };

  const openKeySelector = async () => {
    try {
      await window.aistudio.openSelectKey();
    } catch (err) {
      console.error("Failed to open key selector", err);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim() && !baseImage) return;

    if (modelType === 'pro') {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        await openKeySelector();
      }
    }

    setIsLoading(true);
    setError(null);

    try {
      const imageUrl = await generateImage({ 
        prompt, 
        aspectRatio, 
        modelType,
        base64Image: baseImage?.data,
        mimeType: baseImage?.type
      });
      
      const newImage: GeneratedImage = {
        id: Date.now().toString(),
        url: imageUrl,
        prompt: baseImage ? `潤飾: ${prompt}` : prompt,
        timestamp: Date.now(),
        model: modelType
      };
      setImages((prev) => [newImage, ...prev]);
    } catch (err: any) {
      if (err.message === "403_PRO_RESTRICTED") {
        setError({ 
          message: "Pro 模式需要付費專案權限。如果您使用的是免費金鑰，請切換至「標準」模式。", 
          type: '403_PRO' 
        });
      } else if (err.message === "ENTITY_NOT_FOUND") {
        await openKeySelector();
        setError({ message: "金鑰失效或找不到資源，請重新選擇金鑰。", type: 'RECONNECT' });
      } else {
        setError({ message: err.message || '生成失敗，請稍後再試。' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const downloadImage = (url: string, id: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `generated-image-${id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen flex flex-col items-center p-4 md:p-8">
      {isLoading && <LoadingOverlay />}

      <div className="w-full max-w-4xl flex justify-end mb-4">
        <button 
          onClick={openKeySelector}
          className="flex items-center space-x-2 px-4 py-2 bg-zinc-800/50 hover:bg-zinc-800 border border-zinc-700 rounded-full text-zinc-300 text-xs transition-all"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
          </svg>
          <span>設定 API 金鑰</span>
        </button>
      </div>

      <header className="w-full max-w-4xl text-center mb-10">
        <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-500 mb-4">
          中文影像 AI 工作室
        </h1>
        <p className="text-zinc-400 text-lg">
          您可以上傳包含文字的底圖進行潤飾，或直接由 AI 生成全新設計
        </p>
      </header>

      <main className="w-full max-w-4xl bg-zinc-900/50 border border-zinc-800 rounded-3xl p-6 md:p-10 backdrop-blur-sm shadow-2xl mb-12">
        <div className="space-y-8">
          <div className="space-y-4">
            <label className="text-sm font-medium text-zinc-400 ml-1 flex items-center">
              上傳底圖 (選填)
              <span className="ml-2 text-[10px] bg-zinc-800 px-2 py-0.5 rounded text-zinc-500">建議：包含您已打好的文字圖片</span>
            </label>
            {!baseImage ? (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-zinc-800 rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer hover:border-zinc-600 hover:bg-zinc-800/30 transition-all group"
              >
                <svg className="w-10 h-10 text-zinc-600 mb-3 group-hover:text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-zinc-500">點擊或拖放圖片至此</p>
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
              </div>
            ) : (
              <div className="relative rounded-2xl overflow-hidden border border-zinc-700 max-h-48 group bg-black">
                <img src={`data:${baseImage.type};base64,${baseImage.data}`} className="w-full h-full object-contain mx-auto" alt="Preview" />
                <button 
                  onClick={() => setBaseImage(null)}
                  className="absolute top-2 right-2 bg-red-500/80 text-white p-2 rounded-full shadow-lg hover:bg-red-600 transition-colors backdrop-blur-sm"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div>
              <div className="flex justify-between items-center mb-2 ml-1">
                <label className="text-sm font-medium text-zinc-400">
                  {baseImage ? "風格潤飾指示" : "輸入中文字"}
                </label>
                <div className="flex items-center space-x-2 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
                  <button 
                    onClick={() => setModelType('flash')}
                    className={`px-3 py-1 text-xs rounded-md transition-all ${modelType === 'flash' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                  >
                    標準
                  </button>
                  <button 
                    onClick={() => setModelType('pro')}
                    className={`px-3 py-1 text-xs rounded-md transition-all flex items-center ${modelType === 'pro' ? 'bg-indigo-600 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                  >
                    Pro (更精準)
                    {modelType === 'pro' && <span className="ml-1 w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>}
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={baseImage ? "描述優化方向..." : "例：隨機出貨、特價中..."}
                className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-4 py-4 text-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all"
                onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-3 ml-1">
                  畫面比例
                </label>
                <div className="flex flex-wrap gap-2">
                  {(['1:1', '3:4', '4:3', '9:16', '16:9'] as AspectRatio[]).map((ratio) => (
                    <button
                      key={ratio}
                      onClick={() => setAspectRatio(ratio)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                        aspectRatio === ratio
                          ? 'bg-white text-black shadow-lg'
                          : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col justify-end">
                <button
                  onClick={handleGenerate}
                  disabled={isLoading || (!prompt.trim() && !baseImage)}
                  className={`w-full font-bold py-4 rounded-xl transition-all shadow-lg active:scale-[0.98] disabled:opacity-50 text-lg ${
                    modelType === 'pro' 
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-500 hover:to-violet-500' 
                    : 'bg-white text-black hover:bg-zinc-200'
                  }`}
                >
                  {baseImage ? '開始潤飾影像' : '立即生成圖片'}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-5 bg-red-900/10 border border-red-900/40 rounded-xl text-red-400 text-sm">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <div className="flex items-center font-semibold">
                    <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    出錯了
                  </div>
                  <p className="leading-relaxed opacity-90">{error.message}</p>
                </div>
                <div className="flex flex-col gap-2">
                  {error.type === '403_PRO' && (
                    <button 
                      onClick={() => { setModelType('flash'); setError(null); }}
                      className="shrink-0 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-xs font-bold transition-colors"
                    >
                      切換至標準模式
                    </button>
                  )}
                  <button 
                    onClick={openKeySelector}
                    className="shrink-0 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-4 py-2 rounded-lg text-xs font-medium border border-zinc-700 transition-colors"
                  >
                    重新選擇金鑰
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <section className="w-full max-w-6xl">
        <div className="flex items-center justify-between mb-8 border-b border-zinc-800 pb-4">
          <h2 className="text-2xl font-semibold text-white">生成的影像集</h2>
          <span className="text-zinc-500 text-sm">{images.length} 張圖片</span>
        </div>

        {images.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-zinc-600 space-y-4 text-center">
            <svg className="w-16 h-16 opacity-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-zinc-500 max-w-sm">
              如果您擁有含文字的設計，使用「標準」模式通常能更快速穩定地生成。
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {images.map((img) => (
              <div key={img.id} className="relative">
                <ImageCard image={img} onDownload={downloadImage} />
                {img.model === 'pro' && (
                  <span className="absolute top-3 left-3 bg-indigo-600 text-[10px] font-bold px-2 py-0.5 rounded-full text-white shadow-lg z-10 border border-white/20">
                    PRO
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <footer className="mt-24 mb-8 text-zinc-600 text-sm text-center">
        <p>© 2024 Gemini AI Image Studio. All rights reserved.</p>
        <p className="mt-1">由 Gemini 3 Pro 與 2.5 Flash 技術驅動</p>
      </footer>
    </div>
  );
};

export default App;
