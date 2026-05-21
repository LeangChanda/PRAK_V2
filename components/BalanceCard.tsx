import React, { useState } from 'react';
import { Eye, EyeOff, ArrowUpRight, ArrowDownLeft, ScanLine } from 'lucide-react';
import { TRANSLATIONS, ALL_SUPPORTED_CHAINS, CHAIN_LOGOS, DEFAULT_CHAIN, getSafeChainId } from '../constants';
import { useWallets, usePrivy } from '@privy-io/react-auth';
import { Token } from '../types';

interface BalanceCardProps {
  onSend: () => void;
  onReceive: () => void;
  onScan: () => void;
  tokens?: Token[];
}

export const BalanceCard: React.FC<BalanceCardProps> = ({ onSend, onReceive, onScan, tokens }) => {
  const [showBalance, setShowBalance] = useState(true);
  
  const { user } = usePrivy();
  const { wallets } = useWallets();
  
  // Robustly find active wallet (case-insensitive)
  const activeWallet = wallets.find(w => w.address.toLowerCase() === user?.wallet?.address?.toLowerCase()) || wallets[0];
  const currentChainId = getSafeChainId(activeWallet?.chainId);
  
  // If no chain detected or loading, fallback to DEFAULT_CHAIN (Base)
  const currentChain = ALL_SUPPORTED_CHAINS.find(c => c.id === currentChainId) || DEFAULT_CHAIN;

  // Calculate Total Balance in USD
  const totalBalanceUSD = tokens?.reduce((acc, token) => {
    return acc + (token.balance * token.price);
  }, 0) || 0;

  return (
    <div className="w-full p-4">
      <div className="w-full rounded-3xl p-6 text-white shadow-xl relative overflow-hidden bg-gradient-to-br from-[#FF512F] via-[#F09819] to-[#6a11cb]">
        {/* Gradient Overlay for texture */}
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500 via-transparent to-indigo-500 opacity-80 mix-blend-overlay"></div>
        
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-2 opacity-90">
                <span className="text-sm font-medium">{TRANSLATIONS.totalBalance}</span>
                <button onClick={() => setShowBalance(!showBalance)} className="focus:outline-none">
                {showBalance ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
            </div>

            {/* Network Badge */}
            <div className="flex items-center gap-1.5 bg-black/20 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
                <img 
                    src={CHAIN_LOGOS[currentChain.id] || 'https://via.placeholder.com/20'} 
                    alt="Chain" 
                    className="w-4 h-4 rounded-full bg-white p-0.5" 
                />
                <span className="text-xs font-bold tracking-wide">{currentChain.name}</span>
            </div>
          </div>

          <h1 className="text-4xl font-bold mb-8 tracking-tight">
            {showBalance ? `$${totalBalanceUSD.toFixed(2)}` : '****'}
          </h1>

          <div className="flex justify-between px-2">
            <ActionButton 
              icon={<ArrowUpRight size={24} />} 
              label={TRANSLATIONS.send} 
              onClick={onSend}
            />
            <ActionButton 
              icon={<ScanLine size={24} />} 
              label={TRANSLATIONS.scan} 
              onClick={onScan}
            />
            <ActionButton 
              icon={<ArrowDownLeft size={24} />} 
              label={TRANSLATIONS.receive}
              onClick={onReceive}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const ActionButton: React.FC<{ icon: React.ReactNode; label: string; onClick?: () => void }> = ({ icon, label, onClick }) => (
  <div className="flex flex-col items-center gap-2">
    <button 
      onClick={onClick}
      className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center hover:bg-white/30 transition-colors border border-white/10 shadow-lg active:scale-95 transform duration-100"
    >
      {icon}
    </button>
    <span className="text-sm font-medium opacity-90">{label}</span>
  </div>
);