
import React, { useState } from 'react';
import { Upload, RefreshCw, LayoutGrid, Sliders, MousePointer2 } from 'lucide-react';
import { PuzzleSettings } from './types';
import PuzzleBoard from './components/PuzzleBoard';

const App: React.FC = () => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [settings, setSettings] = useState<PuzzleSettings>({
    rows: 8,
    cols: 10,
    showOutline: true,
    difficulty: 'medium'
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setImageUrl(dataUrl);
        // 已移除：analyzeImage(dataUrl) API 调用
      };
      reader.readAsDataURL(file);
    }
  };

  const handleReset = () => {
    setImageUrl(null);
  };

  return (
    <div className="min-h-screen pb-20 px-4 md:px-8 bg-[#fdfbf7]">
      {/* Header */}
      <header className="max-w-[1400px] mx-auto py-6 flex flex-col md:flex-row items-center justify-between gap-6 border-b border-stone-100 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-stone-800 rounded-lg flex items-center justify-center text-white shadow-lg">
            <LayoutGrid size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-stone-800 tracking-tight">感应物理拼图</h1>
            {!imageUrl && <p className="text-stone-400 font-medium text-xs">上传图片即可开始纯粹的指尖艺术之旅</p>}
          </div>
        </div>

        {imageUrl && (
          <button 
            onClick={handleReset}
            className="px-5 py-2 rounded-xl bg-white border border-stone-200 text-stone-600 hover:bg-stone-50 transition-all font-bold flex items-center gap-2 shadow-sm text-sm"
          >
            <RefreshCw size={16} />
            更换图片
          </button>
        )}
      </header>

      <main className="max-w-[1400px] mx-auto">
        {!imageUrl ? (
          <div className="flex flex-col items-center justify-center py-24 text-center max-w-2xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="space-y-4">
              <h2 className="text-4xl font-black text-stone-900 leading-tight">
                滑动光标，<span className="text-amber-600 italic underline decoration-amber-200 underline-offset-8">唤醒</span>艺术。
              </h2>
              <p className="text-lg text-stone-500 font-medium leading-relaxed">
                上传一张图片，看它碎裂成富有质感的单色模块，等待您的磁性引导将其拼合。
              </p>
            </div>

            <div className="w-full max-w-md bg-white p-8 rounded-[2.5rem] shadow-2xl shadow-stone-200/50 border border-stone-100">
              <label className="group flex flex-col items-center justify-center w-full py-16 border-2 border-dashed border-stone-200 rounded-3xl cursor-pointer hover:border-amber-400 hover:bg-amber-50/30 transition-all">
                <div className="w-20 h-20 bg-stone-100 rounded-2xl flex items-center justify-center mb-6 text-stone-400 group-hover:text-amber-500 group-hover:bg-amber-100 transition-all">
                  <Upload size={40} />
                </div>
                <div className="space-y-1 text-center">
                  <span className="block font-bold text-stone-700 text-lg">点击选择图片文件</span>
                  <span className="block text-stone-400 text-sm">支持本地直接读取，无需上传云端</span>
                </div>
                <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
              </label>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[1fr_300px] gap-10 items-start py-4">
            <div className="flex flex-col items-center w-full overflow-hidden">
              <PuzzleBoard imageUrl={imageUrl} settings={settings} />
            </div>

            <aside className="bg-white p-6 rounded-[2rem] shadow-xl border border-stone-100 space-y-8 lg:sticky lg:top-8 animate-in slide-in-from-right-4 duration-500">
              <div className="space-y-6">
                <h4 className="font-black text-stone-900 flex items-center gap-2">
                  <Sliders size={18} className="text-amber-600" />
                  拼图设置
                </h4>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-bold text-stone-500 uppercase tracking-tighter">
                      <span>切割密度</span>
                      <span className="text-amber-600">{settings.cols}x{settings.rows}</span>
                    </div>
                    <input 
                      type="range" min="4" max="15" 
                      value={settings.cols}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        setSettings({...settings, cols: val, rows: Math.round(val * 0.8)});
                      }}
                      className="w-full accent-amber-600 h-1.5 bg-stone-100 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div className="p-5 bg-amber-50/50 rounded-2xl border border-amber-100 space-y-2">
                <h5 className="text-[10px] font-black text-amber-600 uppercase tracking-widest flex items-center gap-1">
                  <MousePointer2 size={12} />
                  交互指南
                </h5>
                <p className="text-xs text-stone-600 font-medium leading-relaxed">
                  碎片未拼合时为图片局部的主题色块。当鼠标靠近时，碎片会产生磁性吸引力并自动寻址。一旦重合度超过临界值，碎片将瞬间“咔哒”归位并恢复原图细节。
                </p>
              </div>

              <div className="p-5 bg-stone-50 rounded-2xl border border-stone-100 space-y-2">
                <h5 className="text-[10px] font-black text-stone-400 uppercase tracking-widest">渲染状态</h5>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xl font-black text-stone-800">{settings.rows * settings.cols}</p>
                    <p className="text-[9px] text-stone-500 font-bold uppercase">实时切割块</p>
                  </div>
                  <div>
                    <p className="text-xl font-black text-stone-800">Local</p>
                    <p className="text-[9px] text-stone-500 font-bold uppercase">运行模式</p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      <footer className="fixed bottom-0 left-0 w-full py-3 px-8 bg-white/60 backdrop-blur-md border-t border-stone-100/50 flex justify-between items-center text-[10px] font-black text-stone-300 uppercase tracking-widest z-10">
        <span>交互式拼图引擎 v4.0 (纯前端版)</span>
        <div className="flex gap-6">
          <span>磁感应渲染技术</span>
          <span>隐私优先 · 无需联网</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
