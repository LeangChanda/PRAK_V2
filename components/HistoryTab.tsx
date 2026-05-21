import React, { useState } from 'react';
import { MOCK_HISTORY, TRANSLATIONS } from '../constants';
import { ArrowUpRight, ArrowDownLeft, Calendar } from 'lucide-react';

type FilterType = 'all' | 'sent' | 'received';

export const HistoryTab: React.FC = () => {
  const [filter, setFilter] = useState<FilterType>('all');

  const filteredHistory = MOCK_HISTORY.filter(tx => {
    if (filter === 'all') return true;
    return tx.type === filter;
  });

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="bg-red-600 px-6 pt-12 pb-6 text-white shadow-md">
        <h1 className="text-xl font-bold">{TRANSLATIONS.history}</h1>
      </div>

      <div className="px-4 py-4">
        <div className="flex gap-2 mb-6">
          <FilterButton 
            active={filter === 'all'} 
            onClick={() => setFilter('all')} 
            label={TRANSLATIONS.all} 
          />
          <FilterButton 
            active={filter === 'sent'} 
            onClick={() => setFilter('send' as any)} 
            label={TRANSLATIONS.sent} 
          />
          <FilterButton 
            active={filter === 'received'} 
            onClick={() => setFilter('receive' as any)} 
            label={TRANSLATIONS.received} 
          />
        </div>

        <div className="space-y-4 pb-24 overflow-y-auto h-full no-scrollbar">
          {filteredHistory.map((tx) => (
            <div key={tx.id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  tx.type === 'receive' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                }`}>
                  {tx.type === 'receive' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 font-khmer">
                    {tx.type === 'receive' ? 'បានទទួល' : 'បានផ្ញើ'}
                  </h3>
                  <p className="text-xs text-gray-500">{tx.address}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    {new Date(tx.date).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className={`font-bold ${
                  tx.type === 'receive' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {tx.type === 'receive' ? '+' : '-'}{tx.amount} {tx.symbol}
                </p>
                <div className="flex items-center justify-end gap-1 text-gray-400">
                    <Calendar size={10} />
                    <span className="text-[10px]">
                    {new Date(tx.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const FilterButton: React.FC<{ active: boolean; label: string; onClick: () => void }> = ({ active, label, onClick }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
      active ? 'bg-red-600 text-white shadow-md' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
    }`}
  >
    {label}
  </button>
);