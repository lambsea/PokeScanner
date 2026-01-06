import React, { useCallback, useState } from 'react';
import { Upload, Camera, Loader2, ImagePlus, ScanLine } from 'lucide-react';

interface ScannerProps {
  onScan: (files: FileList) => void;
  isProcessing: boolean;
  statusText?: string;
}

const Scanner: React.FC<ScannerProps> = ({ onScan, isProcessing, statusText }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, [onScan]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  };

  const handleFiles = (files: FileList) => {
    // Show preview of first file for effect
    const file = files[0];
    const reader = new FileReader();
    reader.onload = (e) => setPreviewImage(e.target?.result as string);
    reader.readAsDataURL(file);
    
    onScan(files);
  };

  return (
    <div className="w-full max-w-2xl mx-auto mb-8 relative z-10">
      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-pokeDark border-2 border-pokeRed px-4 py-1 rounded-full text-xs font-mono text-pokeRed uppercase tracking-widest z-20">
        Vision System Online
      </div>
      
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative border-4 rounded-3xl p-8 transition-all duration-300 flex flex-col items-center justify-center text-center overflow-hidden min-h-[300px] bg-black/40 backdrop-blur-sm
          ${isDragging 
            ? 'border-pokeYellow bg-pokeYellow/10 scale-[1.02]' 
            : 'border-pokeDark hover:border-pokeRed/60'
          }
        `}
      >
        {/* Corner Accents */}
        <div className="absolute top-4 left-4 w-4 h-4 border-t-4 border-l-4 border-pokeRed rounded-tl-lg"></div>
        <div className="absolute top-4 right-4 w-4 h-4 border-t-4 border-r-4 border-pokeRed rounded-tr-lg"></div>
        <div className="absolute bottom-4 left-4 w-4 h-4 border-b-4 border-l-4 border-pokeRed rounded-bl-lg"></div>
        <div className="absolute bottom-4 right-4 w-4 h-4 border-b-4 border-r-4 border-pokeRed rounded-br-lg"></div>

        {isProcessing ? (
          <div className="flex flex-col items-center justify-center w-full h-full relative">
             {/* Background Image being scanned */}
             {previewImage && (
               <div className="absolute inset-0 opacity-30 blur-sm pointer-events-none">
                 <img src={previewImage} className="w-full h-full object-cover" alt="Scanning" />
               </div>
             )}
            
            {/* Laser Scan Animation */}
            <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden">
                <div className="absolute w-full h-1 bg-pokeRed shadow-[0_0_15px_#EE1515] animate-scan-beam top-0"></div>
            </div>

            <div className="relative z-10 bg-black/80 p-6 rounded-xl border border-pokeRed/30 backdrop-blur-md">
              <Loader2 className="w-12 h-12 text-pokeRed animate-spin mb-4 mx-auto" />
              <h3 className="text-xl font-bold text-white mb-2 tracking-wider">正在分析图鉴数据...</h3>
              <p className="text-pokeYellow font-mono text-sm animate-pulse">{statusText || "连接至 Gemini 卫星..."}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="bg-pokeDark/80 p-5 rounded-full mb-6 group-hover:bg-pokeDark transition-colors border border-gray-700 shadow-xl">
              <ScanLine className="w-10 h-10 text-pokeRed" />
            </div>
            
            <h3 className="text-2xl font-bold text-white mb-2 tracking-tight">
              启动卡牌识别
            </h3>
            <p className="text-gray-400 mb-8 max-w-md">
              拖拽图片到此处，或使用下方按钮。<br/>
              支持 <span className="text-pokeYellow font-bold">批量上传</span> 自动整理图鉴。
            </p>

            <div className="flex flex-wrap gap-4 justify-center relative z-20">
              <label className="cursor-pointer bg-pokeRed hover:bg-red-600 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shadow-[0_4px_0_#990000] active:translate-y-1 active:shadow-none hover:brightness-110">
                <ImagePlus className="w-5 h-5" />
                <span>上传图片</span>
                <input 
                  type="file" 
                  className="hidden" 
                  multiple 
                  accept="image/*"
                  onChange={handleFileInput}
                />
              </label>

              <label className="cursor-pointer bg-pokeBlue hover:bg-blue-600 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shadow-[0_4px_0_#2a3b8f] active:translate-y-1 active:shadow-none hover:brightness-110">
                <Camera className="w-5 h-5" />
                <span>拍摄照片</span>
                <input 
                  type="file" 
                  className="hidden" 
                  capture="environment"
                  accept="image/*"
                  onChange={handleFileInput}
                />
              </label>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Scanner;