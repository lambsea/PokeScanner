import React, { useRef, useState } from 'react';
import { ScannedCard, CardLanguage } from '../types';
import { Trash2, Sparkles, Database, Zap, Coins } from 'lucide-react';

interface CardCardProps {
  card: ScannedCard;
  onRemove: (id: string) => void;
}

const CardCard: React.FC<CardCardProps> = ({ card, onRemove }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotate, setRotate] = useState({ x: 0, y: 0 });
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const getLangBadge = (lang: CardLanguage) => {
    switch (lang) {
      case CardLanguage.JAPANESE: return 'bg-pink-900/80 text-pink-200 border-pink-700';
      case CardLanguage.CHINESE: return 'bg-yellow-900/80 text-yellow-200 border-yellow-700';
      default: return 'bg-blue-900/80 text-blue-200 border-blue-700';
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    // Calculate rotation (max 15 degrees)
    const rotateX = ((y - centerY) / centerY) * -15;
    const rotateY = ((x - centerX) / centerX) * 15;
    
    setRotate({ x: rotateX, y: rotateY });
    setGlare({ 
      x: (x / rect.width) * 100, 
      y: (y / rect.height) * 100,
      opacity: 1
    });
  };

  const handleMouseLeave = () => {
    setRotate({ x: 0, y: 0 });
    setGlare(prev => ({ ...prev, opacity: 0 }));
  };

  // Chinese translations for display
  const displayLang = {
    [CardLanguage.ENGLISH]: "英文",
    [CardLanguage.JAPANESE]: "日文",
    [CardLanguage.CHINESE]: "中文",
    [CardLanguage.OTHER]: "其他"
  }[card.language] || card.language;

  return (
    <div 
      className="card-container-3d group relative h-full animate-reveal"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div 
        ref={cardRef}
        className="card-inner-3d relative bg-gray-900 rounded-xl overflow-hidden border border-gray-700 hover:border-pokeYellow transition-colors duration-300 shadow-lg hover:shadow-2xl hover:shadow-pokeYellow/20 h-full flex flex-col"
        style={{
          transform: `rotateX(${rotate.x}deg) rotateY(${rotate.y}deg)`,
        }}
      >
        {/* Holographic Glare Overlay */}
        <div 
          className="absolute inset-0 z-20 pointer-events-none mix-blend-soft-light transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.8) 0%, transparent 50%)`,
            opacity: glare.opacity * 0.6
          }}
        />

        {/* Remove Button */}
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onRemove(card.id);
          }}
          className="absolute top-2 right-2 z-30 p-2 bg-black/60 hover:bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-all backdrop-blur-sm transform hover:scale-110"
          title="删除卡片"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        {/* Image Aspect Ratio Container */}
        <div className="aspect-[2.5/3.5] relative overflow-hidden bg-gray-950 p-2">
          <div className="w-full h-full rounded-lg overflow-hidden relative">
            <img 
              src={card.imageUrl} 
              alt={card.name} 
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
            />
            {/* Rarity Tag */}
            {card.rarity && (
              <div className="absolute bottom-0 right-0 bg-black/70 backdrop-blur-sm px-2 py-1 rounded-tl-lg text-[10px] text-pokeYellow font-bold border-l border-t border-pokeYellow/30">
                {card.rarity}
              </div>
            )}
          </div>
        </div>

        {/* Details Body */}
        <div className="p-3 bg-gray-800/80 flex-1 flex flex-col border-t border-gray-700">
          <div className="flex justify-between items-start mb-2">
             <h4 className="text-white font-bold text-md leading-tight truncate flex-1" title={card.name}>
               {card.name}
             </h4>
             {card.hp && (
               <span className="ml-2 text-xs font-bold text-red-400 whitespace-nowrap">
                 HP {card.hp}
               </span>
             )}
          </div>
          
          <div className="flex items-center gap-2 mb-3">
             <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${getLangBadge(card.language)}`}>
               {displayLang}
             </span>
             {card.types && card.types.length > 0 && (
               <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border bg-gray-700 text-gray-200 border-gray-600 flex items-center gap-1">
                 <Zap className="w-3 h-3 text-pokeYellow" /> {card.types[0]}
               </span>
             )}
          </div>

          <div className="mt-auto space-y-1">
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-500">系列</span>
              <span className="text-gray-300 truncate max-w-[60%] text-right">{card.series}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-500">扩展包</span>
              <span className="text-gray-300 truncate max-w-[60%] text-right">{card.setName}</span>
            </div>
            
            <div className="pt-2 mt-2 border-t border-gray-700 flex justify-between items-center text-[10px] text-gray-500 font-mono">
              <span className="bg-gray-900 px-1 rounded">{card.cardNumber}</span>
              {card.marketPriceEstimate && (
                 <span className="text-yellow-400 font-bold flex items-center gap-1 bg-yellow-900/30 px-1.5 py-0.5 rounded border border-yellow-700/50 shadow-[0_0_5px_rgba(250,204,21,0.2)]">
                    <Coins className="w-3 h-3" />
                    {card.marketPriceEstimate}
                 </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CardCard;