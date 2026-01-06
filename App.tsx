import React, { useState, useEffect } from 'react';
import { identifyPokemonCard, detectCardBoundingBox } from './services/geminiService';
import Scanner from './components/Scanner';
import CardCard from './components/CardCard';
import Dashboard from './components/Dashboard';
import { ScannedCard, LoadingState, BoundingBox } from './types';
import { Search, Filter, CircleDot, Battery, Menu } from 'lucide-react';

const LOCAL_STORAGE_KEY = 'pokemon-collection-v1';

// Pokemon Artwork URLs (Official Art)
const ART_CHARIZARD = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/6.png";
const ART_GENGAR = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/94.png";
const ART_PIKACHU = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png";

const App: React.FC = () => {
  const [collection, setCollection] = useState<ScannedCard[]>([]);
  const [loadingState, setLoadingState] = useState<LoadingState>(LoadingState.IDLE);
  const [currentStatus, setCurrentStatus] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'sets'>('all');

  // Load from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        setCollection(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse collection", e);
      }
    }
  }, []);

  // Save to local storage on change
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(collection));
  }, [collection]);

  const cropImage = (base64Full: string, box: BoundingBox): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const w = img.width;
        const h = img.height;
        
        const startX = (box.xmin / 1000) * w;
        const startY = (box.ymin / 1000) * h;
        const boxW = ((box.xmax - box.xmin) / 1000) * w;
        const boxH = ((box.ymax - box.ymin) / 1000) * h;

        const padding = 0.05;
        const padX = boxW * padding;
        const padY = boxH * padding;

        const finalX = Math.max(0, startX - padX);
        const finalY = Math.max(0, startY - padY);
        const finalW = Math.min(w - finalX, boxW + (padX * 2));
        const finalH = Math.min(h - finalY, boxH + (padY * 2));

        canvas.width = finalW;
        canvas.height = finalH;
        
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(img, finalX, finalY, finalW, finalH, 0, 0, finalW, finalH);
            resolve(canvas.toDataURL('image/jpeg', 0.95));
        } else {
            resolve(base64Full);
        }
      };
      img.src = base64Full;
    });
  };

  const processFiles = async (files: FileList) => {
    setLoadingState(LoadingState.PROCESSING);
    setCurrentStatus('启动视觉传感器...');
    
    const fileArray = Array.from(files);
    let processedCount = 0;
    
    for (const file of fileArray) {
      try {
        processedCount++;
        setCurrentStatus(`正在处理第 ${processedCount} / ${fileArray.length} 张: 读取图像数据...`);

        // 1. Convert to Base64
        const base64Full = await convertFileToBase64(file);
        const rawBase64 = base64Full.split(',')[1];
        
        // 2. Stage 1: Detect Card Location
        setCurrentStatus(`正在处理第 ${processedCount} / ${fileArray.length} 张: 定位卡牌坐标...`);
        const boundingBox = await detectCardBoundingBox(rawBase64);
        
        let imageToAnalyze = rawBase64;
        let finalDisplayImage = base64Full;

        // 3. Stage 2: Crop if box found
        if (boundingBox) {
            setCurrentStatus(`正在处理第 ${processedCount} / ${fileArray.length} 张: 优化图像清晰度...`);
            finalDisplayImage = await cropImage(base64Full, boundingBox);
            imageToAnalyze = finalDisplayImage.split(',')[1];
        }

        // 4. Stage 3: Identify Data
        setCurrentStatus(`正在处理第 ${processedCount} / ${fileArray.length} 张: 分析图鉴数据...`);
        const cardData = await identifyPokemonCard(imageToAnalyze);
        
        // 5. Add to collection
        if (cardData.name && cardData.name !== "Unknown") {
            const newCard: ScannedCard = {
                ...cardData,
                id: crypto.randomUUID(),
                imageUrl: finalDisplayImage, 
                dateAdded: Date.now()
            };
            
            setCollection(prev => [newCard, ...prev]);
        }

      } catch (error) {
        console.error(`Failed to process file ${file.name}`, error);
      }
    }
    
    setCurrentStatus('');
    setLoadingState(LoadingState.IDLE);
  };

  const convertFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const removeCard = (id: string) => {
    if (window.confirm("确定要将这张卡片从图鉴中移除吗？")) {
      setCollection(prev => prev.filter(c => c.id !== id));
    }
  };

  // Filter Logic
  const filteredCollection = collection.filter(card => {
    const searchLower = searchTerm.toLowerCase();
    return (
      card.name.toLowerCase().includes(searchLower) ||
      card.setName.toLowerCase().includes(searchLower) ||
      card.series.toLowerCase().includes(searchLower)
    );
  });

  const groupedBySet = filteredCollection.reduce((acc, card) => {
    if (!acc[card.setName]) acc[card.setName] = [];
    acc[card.setName].push(card);
    return acc;
  }, {} as Record<string, ScannedCard[]>);

  return (
    <div className="min-h-screen bg-[#DC0A2D] font-sans selection:bg-pokeYellow selection:text-black overflow-x-hidden relative">
      
      {/* Background Decorative Pokemon */}
      {/* Charizard - Top Right */}
      <div className="fixed -top-10 -right-20 w-[400px] h-[400px] pointer-events-none z-0 opacity-20 mix-blend-screen transition-all duration-1000 ease-in-out hover:opacity-40 hover:scale-110">
        <img src={ART_CHARIZARD} alt="Charizard" className="w-full h-full object-contain grayscale-[30%] contrast-125 drop-shadow-[0_0_15px_rgba(255,100,0,0.5)]" />
      </div>

      {/* Gengar - Bottom Left */}
      <div className="fixed bottom-0 -left-10 w-[350px] h-[350px] pointer-events-none z-0 opacity-10 mix-blend-color-dodge transition-all duration-1000 ease-in-out hover:opacity-30">
        <img src={ART_GENGAR} alt="Gengar" className="w-full h-full object-contain drop-shadow-[0_0_20px_rgba(139,92,246,0.6)]" />
      </div>

       {/* Pikachu - Floating near header */}
       <div className="fixed top-28 left-10 w-[150px] h-[150px] pointer-events-none z-0 opacity-15 mix-blend-overlay rotate-12">
        <img src={ART_PIKACHU} alt="Pikachu" className="w-full h-full object-contain drop-shadow-[0_0_10px_rgba(255,203,5,0.8)]" />
      </div>

      {/* Pokedex Top Chassis */}
      <div className="bg-[#DC0A2D] border-b-8 border-[#8B0000] sticky top-0 z-50 shadow-xl relative">
        <div className="container mx-auto px-4 py-3 flex justify-between items-start">
            <div className="flex items-center gap-4">
                {/* Big Blue Light */}
                <div className="w-16 h-16 rounded-full bg-white border-4 border-white shadow-inner flex items-center justify-center relative overflow-hidden group cursor-pointer">
                    <div className="w-12 h-12 rounded-full bg-blue-500 relative overflow-hidden shadow-[inset_0_0_20px_rgba(0,0,255,0.8)] animate-pulse-fast group-hover:bg-blue-400 transition-colors">
                        <div className="absolute top-2 left-2 w-4 h-4 rounded-full bg-white opacity-40 blur-[1px]"></div>
                    </div>
                </div>
                {/* 3 Small Lights */}
                <div className="flex gap-2 self-start mt-1">
                    <div className="w-3 h-3 rounded-full bg-red-600 border border-red-800 shadow-[0_0_5px_#ff0000]"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-400 border border-yellow-600 shadow-[0_0_5px_#ffff00]"></div>
                    <div className="w-3 h-3 rounded-full bg-green-500 border border-green-700 shadow-[0_0_5px_#00ff00]"></div>
                </div>
            </div>
            
            <div className="text-right z-10">
                <h1 className="text-3xl font-black italic tracking-tighter text-white drop-shadow-md flex items-center justify-end gap-2" style={{WebkitTextStroke: '1px #8B0000'}}>
                    POKÉSCANNER <span className="text-pokeYellow">AI</span>
                </h1>
                <div className="flex justify-end gap-2 mt-1">
                   <div className="text-[10px] font-mono text-red-200 bg-black/20 px-2 py-0.5 rounded backdrop-blur-sm">
                       VER 3.0.0 // CN_EDITION
                   </div>
                </div>
            </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6 max-w-7xl relative z-10">
        {/* Main Screen Container */}
        <div className="bg-pokeDark/95 rounded-[2rem] p-4 shadow-2xl border-4 border-gray-800 relative tech-grid min-h-[80vh] backdrop-blur-sm">
            
            {/* Screen Glare decoration */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/2"></div>
            
            {/* Inner Content Area */}
            <div className="relative z-10">
                {/* Status Bar */}
                <div className="flex justify-between items-center text-gray-400 text-xs font-mono mb-6 px-2 border-b border-gray-700 pb-2">
                    <div className="flex items-center gap-2">
                        <Menu className="w-4 h-4" />
                        <span>模式: 自动图鉴识别</span>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1"><CircleDot className="w-3 h-3 text-red-500 animate-pulse" /> REC</span>
                        <span className="flex items-center gap-1"><Battery className="w-4 h-4" /> 84%</span>
                    </div>
                </div>

                {/* Scanner Section */}
                <Scanner onScan={processFiles} isProcessing={loadingState === LoadingState.PROCESSING} statusText={currentStatus} />

                {/* Dashboard */}
                <Dashboard cards={collection} />

                {/* Controls */}
                <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6 sticky top-4 z-40 bg-pokeDark/90 backdrop-blur-md p-3 rounded-xl border border-gray-700 shadow-xl">
                    <div className="flex p-1 bg-black/40 rounded-lg">
                        <button 
                        onClick={() => setActiveTab('all')}
                        className={`px-6 py-2 rounded-md text-sm font-bold transition-all ${activeTab === 'all' ? 'bg-pokeBlue text-white shadow-[0_0_15px_rgba(59,76,202,0.5)]' : 'text-gray-500 hover:text-white'}`}
                        >
                        全部卡牌
                        </button>
                        <button 
                        onClick={() => setActiveTab('sets')}
                        className={`px-6 py-2 rounded-md text-sm font-bold transition-all ${activeTab === 'sets' ? 'bg-pokeYellow text-black shadow-[0_0_15px_rgba(255,203,5,0.4)]' : 'text-gray-500 hover:text-white'}`}
                        >
                        按扩展包
                        </button>
                    </div>

                    <div className="relative w-full md:w-96 group">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-pokeRed transition-colors" />
                        <input 
                        type="text" 
                        placeholder="搜索宝可梦，系列，或属性..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-black/40 border border-gray-700 text-gray-200 pl-10 pr-4 py-2.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-pokeRed focus:border-pokeRed transition-all font-mono text-sm placeholder:text-gray-600"
                        />
                    </div>
                </div>

                {/* Grid */}
                <div className="min-h-[400px]">
                {filteredCollection.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-gray-800 rounded-3xl bg-black/20 group hover:border-pokeRed/30 transition-colors">
                        <div className="relative mb-4">
                             {/* Faint Pokeball Background */}
                            <div className="w-32 h-32 rounded-full border-8 border-gray-800 flex items-center justify-center opacity-20">
                                <div className="w-full h-2 bg-gray-800 absolute"></div>
                                <div className="w-10 h-10 bg-gray-800 rounded-full border-4 border-pokeDark z-10"></div>
                            </div>
                        </div>
                        <div className="text-gray-700 mb-2 text-xl font-bold tracking-widest">NO DATA DETECTED</div>
                        <p className="text-gray-500 text-sm font-mono">图鉴数据为空，请开始扫描卡牌。</p>
                    </div>
                ) : (
                    <>
                    {activeTab === 'all' && (
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                        {filteredCollection.map(card => (
                            <CardCard key={card.id} card={card} onRemove={removeCard} />
                        ))}
                        </div>
                    )}

                    {activeTab === 'sets' && (
                        <div className="space-y-8">
                        {Object.entries(groupedBySet).map(([setName, val]) => {
                            const cards = val as ScannedCard[];
                            return (
                            <div key={setName} className="bg-black/20 rounded-2xl p-6 border border-gray-800 hover:border-gray-700 transition-colors">
                                <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-3">
                                    <div className="h-6 w-1.5 bg-pokeYellow rounded-full shadow-[0_0_10px_#FFCB05]"></div>
                                    <h2 className="text-xl font-bold text-white tracking-wider">{setName}</h2>
                                    <span className="text-xs bg-gray-800 px-2 py-0.5 rounded text-pokeBlue border border-gray-700 font-mono">
                                        QTY: {cards.length}
                                    </span>
                                </div>
                                <div className="text-xs text-gray-500 font-mono tracking-widest uppercase">
                                    {cards[0]?.series}
                                </div>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                                {cards.map(card => (
                                    <CardCard key={card.id} card={card} onRemove={removeCard} />
                                ))}
                                </div>
                            </div>
                            );
                        })}
                        </div>
                    )}
                    </>
                )}
                </div>
            </div>
            
            {/* Decorative Bottom Vents */}
            <div className="absolute bottom-4 right-8 flex gap-2 opacity-50">
                <div className="w-16 h-2 bg-gray-800 rounded-full"></div>
                <div className="w-16 h-2 bg-gray-800 rounded-full"></div>
                <div className="w-16 h-2 bg-gray-800 rounded-full"></div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default App;