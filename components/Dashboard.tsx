import React, { useMemo } from 'react';
import { ScannedCard, CardLanguage } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Layers, BarChart3, Globe2, Wallet } from 'lucide-react';

interface DashboardProps {
  cards: ScannedCard[];
}

const COLORS = ['#DC0A2D', '#3B4CCA', '#FFCB05', '#4DAD5B', '#8B5CF6'];

const Dashboard: React.FC<DashboardProps> = ({ cards }) => {
  const stats = useMemo(() => {
    const total = cards.length;
    const bySet: Record<string, number> = {};
    const byLang: Record<string, number> = {};
    const bySeries: Record<string, number> = {};

    cards.forEach(card => {
      bySet[card.setName] = (bySet[card.setName] || 0) + 1;
      // Map Lang key to Chinese display
      const langName = card.language === CardLanguage.ENGLISH ? '英文' :
                       card.language === CardLanguage.JAPANESE ? '日文' :
                       card.language === CardLanguage.CHINESE ? '中文' : '其他';
      byLang[langName] = (byLang[langName] || 0) + 1;
      bySeries[card.series] = (bySeries[card.series] || 0) + 1;
    });

    const languageData = Object.entries(byLang).map(([name, value]) => ({ name, value }));
    
    // Sort sets by count
    const topSets = Object.entries(bySet)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return { total, languageData, topSets, bySeries };
  }, [cards]);

  if (cards.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
      {/* Stat Card 1: Total & Recent */}
      <div className="bg-gray-800/80 rounded-xl p-5 border-l-4 border-pokeRed shadow-lg relative overflow-hidden backdrop-blur-sm">
        <div className="absolute top-0 right-0 p-4 opacity-5">
          <Layers className="w-24 h-24 text-white" />
        </div>
        <h3 className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-1">图鉴总数</h3>
        <p className="text-4xl font-black text-white mb-2">{stats.total}</p>
        <div className="text-xs text-gray-500 font-mono">
           覆盖 {Object.keys(stats.bySeries).length} 个系列
        </div>
      </div>

      {/* Stat Card 2: Top Sets */}
      <div className="bg-gray-800/80 rounded-xl p-5 border-l-4 border-pokeYellow shadow-lg backdrop-blur-sm md:col-span-2">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-4 h-4 text-pokeYellow" />
          <h3 className="text-gray-400 text-xs font-bold uppercase tracking-widest">热门扩展包 Top 5</h3>
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-2">
          {stats.topSets.map(([name, count], idx) => (
            <div key={name} className="relative">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-200 truncate max-w-[80%]">{name}</span>
                <span className="text-pokeYellow font-mono">{count}</span>
              </div>
              <div className="w-full bg-gray-700/50 rounded-full h-1">
                <div 
                  className="bg-pokeYellow h-1 rounded-full shadow-[0_0_10px_#FFCB05]" 
                  style={{ width: `${(count / stats.total) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stat Card 3: Language Distribution */}
      <div className="bg-gray-800/80 rounded-xl p-5 border-l-4 border-pokeBlue shadow-lg backdrop-blur-sm flex flex-col">
        <div className="flex items-center gap-2 mb-2">
          <Globe2 className="w-4 h-4 text-pokeBlue" />
          <h3 className="text-gray-400 text-xs font-bold uppercase tracking-widest">语言分布</h3>
        </div>
        <div className="flex-1 min-h-[80px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={stats.languageData}
                cx="50%"
                cy="50%"
                innerRadius={25}
                outerRadius={40}
                paddingAngle={5}
                dataKey="value"
                stroke="none"
              >
                {stats.languageData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff', fontSize: '12px' }}
                itemStyle={{ color: '#fff' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex justify-center gap-2 text-[10px] flex-wrap">
          {stats.languageData.map((d, i) => (
            <div key={d.name} className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></span>
              <span className="text-gray-400">{d.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;