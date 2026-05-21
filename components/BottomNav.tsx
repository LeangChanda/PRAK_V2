import React from 'react';
import { Home, History, User, Shield } from 'lucide-react';
import { Tab } from '../types';

interface BottomNavProps {
  currentTab: Tab;
  onTabChange: (tab: Tab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentTab, onTabChange }) => {
  return (
    <div className="fixed bottom-0 max-w-md w-full bg-white border-t border-gray-100 pb-safe pt-2 px-6 flex justify-between items-center z-50 h-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
      <button 
        onClick={() => onTabChange('home')}
        className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl transition-all duration-300 ${currentTab === 'home' ? 'text-red-600 bg-red-50' : 'text-gray-400 hover:bg-gray-50'}`}
      >
        <Home size={24} strokeWidth={currentTab === 'home' ? 2.5 : 2} />
      </button>

      <button 
        onClick={() => onTabChange('vaults')}
        className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl transition-all duration-300 ${currentTab === 'vaults' ? 'text-red-600 bg-red-50' : 'text-gray-400 hover:bg-gray-50'}`}
      >
        <Shield size={24} strokeWidth={currentTab === 'vaults' ? 2.5 : 2} />
      </button>

      <button 
        onClick={() => onTabChange('history')}
        className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl transition-all duration-300 ${currentTab === 'history' ? 'text-red-600 bg-red-50' : 'text-gray-400 hover:bg-gray-50'}`}
      >
        <History size={24} strokeWidth={currentTab === 'history' ? 2.5 : 2} />
      </button>

      <button 
        onClick={() => onTabChange('profile')}
        className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl transition-all duration-300 ${currentTab === 'profile' ? 'text-red-600 bg-red-50' : 'text-gray-400 hover:bg-gray-50'}`}
      >
        <User size={24} strokeWidth={currentTab === 'profile' ? 2.5 : 2} />
      </button>
    </div>
  );
};