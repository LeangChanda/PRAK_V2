import React from 'react';
import { TRANSLATIONS } from '../constants';
import { Plus } from 'lucide-react';
import { Token } from '../types';

interface TokenListProps {
  onSend: (token: Token) => void;
  tokens: Token[];
}

export const TokenList: React.FC<TokenListProps> = ({ onSend, tokens }) => {
  return (
    <div className="flex-1 bg-white rounded-t-3xl px-4 py-2 pb-24">
      <div className="flex justify-between items-center mb-4 mt-2">
        <h2 className="text-lg font-bold text-gray-800">{TRANSLATIONS.myWallet}</h2>
        <button className="text-red-500 hover:bg-red-50 p-1 rounded-full">
            <Plus size={20} />
        </button>
      </div>

      <div className="space-y-4">
        {tokens.map((token) => (
          <div 
            key={token.id} 
            onClick={() => onSend(token)}
            className="flex items-center justify-between p-4 rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer active:scale-[0.98]"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center bg-gray-50 overflow-hidden">
                <img src={token.logo} alt={token.symbol} className="w-8 h-8 object-contain" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                    <h3 className="font-bold text-gray-900">{token.symbol}</h3>
                    {token.isWhitelisted && <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">Verified</span>}
                </div>
                <p className="text-xs text-gray-500">{token.name}</p>
              </div>
            </div>
            
            <div className="text-right">
              <p className="font-bold text-gray-900">{token.balance.toFixed(4)} {token.symbol}</p>
              <div className="flex items-center justify-end gap-2">
                 <p className="text-xs text-gray-500">${token.price.toFixed(2)}</p>
                 <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${token.change24h >= 0 ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                    {token.change24h > 0 ? '+' : ''}{token.change24h}%
                 </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};