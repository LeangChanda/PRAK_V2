import React, { useState, useEffect } from 'react';
import { TRANSLATIONS, MAINNET_CHAINS, TESTNET_CHAINS, CHAIN_LOGOS, ALL_SUPPORTED_CHAINS, getSafeChainId, getRpcUrl, DEFAULT_CHAIN } from '../constants';
import { User, Globe, Wallet, Shield, Edit2, LogOut, ChevronRight, Wifi, Copy, X, Check, Loader2, RefreshCw, AlertTriangle } from 'lucide-react';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { createPublicClient, http, formatUnits, fallback } from 'viem';

export const ProfileTab: React.FC = () => {
  const [showNetworkModal, setShowNetworkModal] = useState(false);
  const [isTestnetMode, setIsTestnetMode] = useState(false);
  const [gasPrice, setGasPrice] = useState<string>('...');
  const [isSwitching, setIsSwitching] = useState(false);
  
  const { logout, user } = usePrivy();
  const { wallets } = useWallets();
  
  // Robustly find the active wallet
  const userAddress = user?.wallet?.address?.toLowerCase();
  const activeWallet = wallets.find(w => w.address.toLowerCase() === userAddress) || wallets[0];
  const currentChainId = getSafeChainId(activeWallet?.chainId);

  // Determine display name and identifier
  const email = user?.email?.address;
  const walletAddr = user?.wallet?.address;
  const shortWallet = walletAddr ? `${walletAddr.slice(0, 6)}...${walletAddr.slice(-4)}` : '';
  
  const displayName = email ? email.split('@')[0] : 'User';
  const displayIdentifier = email || shortWallet || 'Guest';

  // Chain Display Logic:
  // Always default to DEFAULT_CHAIN (Base) if detection fails or is loading.
  // This ensures "Default Blockchain" is always set visually.
  const detectedChain = ALL_SUPPORTED_CHAINS.find(c => c.id === currentChainId);
  const displayChain = detectedChain || DEFAULT_CHAIN;
  
  // Flag if we are technically on a chain that isn't supported (e.g. wrong network)
  // We check if currentChainId is valid (>0) AND not found in our supported list.
  const isWrongNetwork = currentChainId > 0 && !detectedChain;

  // Fetch Gas Price
  useEffect(() => {
    let isMounted = true;
    const fetchGas = async () => {
        // Use the display chain (which defaults to Base) for gas estimation
        const targetChain = displayChain;
        
        try {
            const rpcUrl = getRpcUrl(targetChain.id);
            const transports = [];
            if (rpcUrl) transports.push(http(rpcUrl));
            transports.push(http());

            const publicClient = createPublicClient({
                chain: targetChain,
                transport: fallback(transports)
            });

            const gas = await publicClient.getGasPrice();
            const gasGwei = formatUnits(gas, 9);
            if (isMounted) setGasPrice(parseFloat(gasGwei).toFixed(2));
        } catch (e) {
            console.error("Failed to fetch gas", e);
            if (isMounted) setGasPrice('?');
        }
    };
    
    setGasPrice('...');
    fetchGas();
    
    return () => { isMounted = false; };
  }, [displayChain.id]);

  const handleSwitchNetwork = async (targetChainId: number) => {
    if (!activeWallet) {
        alert("Wallet is initializing. Please wait a moment and try again.");
        return;
    }

    const walletChainId = getSafeChainId(activeWallet.chainId);

    if (walletChainId === targetChainId) {
        // Already on this chain, just close modal or refresh
        setShowNetworkModal(false);
        return;
    }

    setIsSwitching(true);
    try {
        await activeWallet.switchChain(targetChainId);
        
        // Wait a short moment to allow the wallet state to propagate
        // before closing the modal, so the user sees the update
        await new Promise(resolve => setTimeout(resolve, 800));
        
        setShowNetworkModal(false);
    } catch (error: any) {
        console.error("Failed to switch chain:", error);
        // Show clear error to user
        alert(`Failed to switch network: ${error.message || "Please try manually in your wallet."}`);
    } finally {
        setIsSwitching(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white relative">
      <div className="px-6 pt-12 pb-4">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">{TRANSLATIONS.personalInfo}</h1>
        
        <div className="flex flex-col items-center mb-8">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-red-500 flex items-center justify-center text-white text-4xl font-bold border-4 border-white shadow-lg">
              {displayName.charAt(0).toUpperCase()}
            </div>
          </div>
          <h2 className="mt-4 text-xl font-bold text-gray-900">{displayName}</h2>
          <div className="flex items-center gap-1 mt-1 bg-gray-100 px-3 py-1 rounded-full">
            <p className="text-gray-500 text-sm">{displayIdentifier}</p>
            {walletAddr && <Copy size={12} className="text-gray-400 cursor-pointer" onClick={() => navigator.clipboard.writeText(walletAddr)} />}
          </div>
        </div>

        {/* Network Warning for Unsupported Chains */}
        {isWrongNetwork && (
            <div className="mb-6 bg-orange-50 border border-orange-100 p-4 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3 text-orange-700">
                    <AlertTriangle size={20} />
                    <span className="text-sm font-medium">Network mismatch</span>
                </div>
                <button 
                    onClick={() => handleSwitchNetwork(DEFAULT_CHAIN.id)}
                    disabled={isSwitching}
                    className="text-xs bg-orange-200 text-orange-800 px-3 py-1.5 rounded-lg font-bold hover:bg-orange-300 transition-colors"
                >
                    {isSwitching ? '...' : `Fix: Switch to ${DEFAULT_CHAIN.name}`}
                </button>
            </div>
        )}

        <div className="mb-4">
            <h3 className="text-lg font-bold text-gray-800 mb-3">{TRANSLATIONS.settings}</h3>
            
            <div className="space-y-1">
                <SettingsItem icon={<Globe size={20} className="text-green-500" />} label={TRANSLATIONS.language} value="ភាសាខ្មែរ" />
                <SettingsItem icon={<Wallet size={20} className="text-orange-500" />} label={TRANSLATIONS.currency} value="USDC" />
                
                {/* Network Selector Trigger */}
                <div 
                    className="flex items-center justify-between p-4 bg-white hover:bg-gray-50 rounded-xl cursor-pointer group border border-transparent hover:border-red-100 transition-colors"
                    onClick={() => setShowNetworkModal(true)}
                >
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center">
                            <Wifi size={20} className="text-red-500" />
                        </div>
                        <div className="flex flex-col">
                            <span className="font-medium text-gray-700">{TRANSLATIONS.network}</span>
                            <span className="text-xs text-gray-400 flex items-center gap-1">
                                Gas: {gasPrice} {gasPrice !== '?' && 'Gwei'}
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 text-gray-400">
                        <img 
                             src={displayChain ? CHAIN_LOGOS[displayChain.id] : 'https://via.placeholder.com/20'} 
                             alt="Chain" 
                             className="w-5 h-5 rounded-full" 
                        />
                        <span className="text-sm text-gray-600 font-medium truncate max-w-[100px]">
                            {displayChain.name}
                        </span>
                        <ChevronRight size={18} />
                    </div>
                </div>
            </div>
        </div>

        <button 
            onClick={logout}
            className="w-full mt-4 p-4 rounded-xl bg-red-50 text-red-600 font-bold flex items-center justify-center gap-2 hover:bg-red-100 transition-colors"
        >
            <LogOut size={20} />
            {TRANSLATIONS.logout}
        </button>
      </div>

      {/* Network Selection Modal Overlay */}
      {showNetworkModal && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-end sm:items-center justify-center animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-md h-[85%] sm:h-auto sm:rounded-3xl rounded-t-3xl p-6 flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-300">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold">{TRANSLATIONS.selectNetwork}</h2>
                    <button onClick={() => setShowNetworkModal(false)} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200">
                        <X size={20} />
                    </button>
                </div>

                {activeWallet && (
                    <div className="mb-4 px-4 py-2 bg-gray-50 rounded-lg text-xs text-gray-500 flex items-center justify-between">
                         <span>Active Wallet:</span>
                         <span className="font-mono">{activeWallet.address.slice(0,6)}...{activeWallet.address.slice(-4)}</span>
                    </div>
                )}

                {/* Mainnet/Testnet Toggle */}
                <div className="flex bg-gray-100 p-1 rounded-xl mb-6 shrink-0">
                    <button 
                        className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${!isTestnetMode ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
                        onClick={() => setIsTestnetMode(false)}
                    >
                        Mainnet
                    </button>
                    <button 
                        className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${isTestnetMode ? 'bg-white text-red-600 shadow-sm' : 'text-gray-500'}`}
                        onClick={() => setIsTestnetMode(true)}
                    >
                        Testnet
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto no-scrollbar space-y-2">
                    {isSwitching && (
                         <div className="flex flex-col items-center justify-center py-4 text-red-600 animate-pulse">
                            <Loader2 className="animate-spin mb-2" /> 
                            <span className="text-sm font-medium">Switching Network...</span>
                         </div>
                    )}
                    
                    {(isTestnetMode ? TESTNET_CHAINS : MAINNET_CHAINS).map(chain => {
                        const isActive = chain.id === currentChainId;
                        return (
                            <button
                                key={chain.id}
                                onClick={() => handleSwitchNetwork(chain.id)}
                                disabled={isSwitching}
                                className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all 
                                    ${isActive 
                                        ? 'border-red-500 bg-red-50' 
                                        : 'border-gray-100 hover:border-gray-200 hover:bg-gray-50'
                                    } 
                                    ${isSwitching ? 'opacity-50 cursor-not-allowed' : ''}
                                `}
                            >
                                <div className="flex items-center gap-3">
                                    <img 
                                        src={CHAIN_LOGOS[chain.id] || 'https://via.placeholder.com/32'} 
                                        alt={chain.name} 
                                        className="w-8 h-8 rounded-full object-contain bg-white p-0.5"
                                    />
                                    <div className="flex flex-col items-start">
                                        <span className={`font-medium ${isActive ? 'text-red-700' : 'text-gray-700'}`}>
                                            {chain.name}
                                        </span>
                                        {isActive && <span className="text-[10px] text-red-600 font-bold">Connected</span>}
                                    </div>
                                </div>
                                {isActive && <Check size={20} className="text-red-600" />}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

const SettingsItem: React.FC<{ icon: React.ReactNode; label: string; value?: string }> = ({ icon, label, value }) => (
  <div className="flex items-center justify-between p-4 bg-white hover:bg-gray-50 rounded-xl cursor-pointer group">
    <div className="flex items-center gap-4">
      <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center group-hover:bg-white transition-colors">
        {icon}
      </div>
      <span className="font-medium text-gray-700">{label}</span>
    </div>
    <div className="flex items-center gap-2 text-gray-400">
        {value && <span className="text-sm">{value}</span>}
        <ChevronRight size={18} />
    </div>
  </div>
);