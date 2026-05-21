import React, { useState, useEffect } from 'react';
import { TRANSLATIONS, SAFE_SERVICE_URLS, getSafeChainId } from '../constants';
import { Plus, Loader2, Shield, Users, CheckCircle2, AlertCircle, Copy, ArrowRight, X, ScanLine } from 'lucide-react';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import SafeApiKit from '@safe-global/api-kit';
import Safe, { SafeFactory, SafeAccountConfig } from '@safe-global/protocol-kit';
import { createWalletClient, custom, formatEther, parseEther } from 'viem';
import { Vault, VaultTransaction } from '../types';
import { Scanner } from './Scanner';

export const VaultsTab: React.FC = () => {
  const [activeView, setActiveView] = useState<'list' | 'create' | 'detail'>('list');
  const [vaults, setVaults] = useState<string[]>([]); // Just addresses
  const [selectedVaultAddress, setSelectedVaultAddress] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // Safe SDK instances
  const { user } = usePrivy();
  const { wallets } = useWallets();
  const activeWallet = wallets.find(w => w.address.toLowerCase() === user?.wallet?.address?.toLowerCase()) || wallets[0];
  const chainId = getSafeChainId(activeWallet?.chainId);

  // Initialize API Kit
  const getApiKit = () => {
    const serviceUrl = SAFE_SERVICE_URLS[chainId];
    if (!serviceUrl) return null;
    return new SafeApiKit({ chainId: BigInt(chainId) });
  };

  useEffect(() => {
    fetchVaults();
  }, [chainId, activeWallet?.address]);

  const fetchVaults = async () => {
    if (!activeWallet || !SAFE_SERVICE_URLS[chainId]) {
        setVaults([]);
        return;
    }

    setIsLoading(true);
    try {
      const apiKit = getApiKit();
      if (apiKit) {
        const response = await apiKit.getSafesByOwner(activeWallet.address);
        setVaults(response.safes);
      }
    } catch (error) {
      console.error("Error fetching safes:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateVault = async (name: string, owners: string[], threshold: number) => {
    if (!activeWallet) return;
    setIsLoading(true);
    try {
        const provider = await activeWallet.getEthereumProvider();
        const safeFactory = await SafeFactory.init({ provider });
        
        const safeAccountConfig: SafeAccountConfig = {
            owners,
            threshold,
        };

        // Note: Salt ensures distinct deployment if needed, but defaults are fine
        const protocolKit = await safeFactory.deploySafe({ safeAccountConfig });
        const newSafeAddress = await protocolKit.getAddress();
        
        console.log("Deployed Safe:", newSafeAddress);
        await fetchVaults(); // Refresh list
        setActiveView('list');
    } catch (error) {
        console.error("Create Vault Failed", error);
        alert("Failed to create vault. Ensure you have enough gas.");
    } finally {
        setIsLoading(false);
    }
  };

  const handleSelectVault = (address: string) => {
    setSelectedVaultAddress(address);
    setActiveView('detail');
  };

  if (activeView === 'create') {
    return (
        <CreateVaultView 
            onCancel={() => setActiveView('list')} 
            onCreate={handleCreateVault}
            userAddress={activeWallet?.address}
            isLoading={isLoading}
        />
    );
  }

  if (activeView === 'detail' && selectedVaultAddress) {
      return (
          <VaultDetailView 
            vaultAddress={selectedVaultAddress} 
            onBack={() => setActiveView('list')}
            userAddress={activeWallet?.address || ''}
            wallet={activeWallet}
            chainId={chainId}
          />
      );
  }

  return (
    <div className="flex flex-col h-full bg-white relative">
      <div className="bg-red-600 px-6 pt-12 pb-6 text-white shadow-md flex justify-between items-center">
        <h1 className="text-xl font-bold">{TRANSLATIONS.vaults}</h1>
        <button 
            onClick={() => setActiveView('create')}
            className="bg-white/20 p-2 rounded-full hover:bg-white/30 transition-colors"
        >
            <Plus size={24} />
        </button>
      </div>

      <div className="p-4 flex-1 overflow-y-auto no-scrollbar">
        {!SAFE_SERVICE_URLS[chainId] ? (
            <div className="text-center py-10 text-gray-500">
                <AlertCircle className="mx-auto mb-2 text-orange-500" size={32} />
                <p>MultiSig Vaults are not supported on this network.</p>
                <p className="text-sm mt-2">Try Base Mainnet or Sepolia.</p>
            </div>
        ) : isLoading ? (
             <div className="flex justify-center py-10">
                 <Loader2 className="animate-spin text-red-600" size={32} />
             </div>
        ) : vaults.length === 0 ? (
            <div className="text-center py-10 text-gray-500">
                <Shield className="mx-auto mb-4 text-gray-300" size={48} />
                <p>No vaults found.</p>
                <button 
                    onClick={() => setActiveView('create')}
                    className="mt-4 text-red-600 font-bold hover:underline"
                >
                    Create your first Vault
                </button>
            </div>
        ) : (
            <div className="space-y-4 pb-20">
                {vaults.map(safeAddr => (
                    <VaultCard 
                        key={safeAddr} 
                        address={safeAddr} 
                        onClick={() => handleSelectVault(safeAddr)} 
                        apiKit={getApiKit()}
                        userAddress={activeWallet?.address}
                    />
                ))}
            </div>
        )}
      </div>
    </div>
  );
};

// --- Sub-components ---

const VaultCard: React.FC<{ address: string; onClick: () => void; apiKit: any; userAddress?: string }> = ({ address, onClick, apiKit, userAddress }) => {
    const [pendingCount, setPendingCount] = useState(0);
    const [needsSig, setNeedsSig] = useState(false);

    useEffect(() => {
        if (!apiKit) return;
        const checkPending = async () => {
            try {
                const pending = await apiKit.getPendingTransactions(address);
                setPendingCount(pending.count);
                // Check if user needs to sign any
                if (userAddress) {
                    const myPending = pending.results.some((tx: any) => 
                        !tx.confirmations?.some((c: any) => c.owner.toLowerCase() === userAddress.toLowerCase())
                    );
                    setNeedsSig(myPending);
                }
            } catch (e) {
                console.error("Error checking pending txs", e);
            }
        };
        checkPending();
    }, [address, apiKit, userAddress]);

    return (
        <div onClick={onClick} className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm hover:shadow-md transition-shadow cursor-pointer relative overflow-hidden">
             {needsSig && <div className="absolute top-0 right-0 bg-red-500 w-3 h-3 rounded-full m-2 animate-pulse" />}
             
             <div className="flex items-center gap-3 mb-2">
                 <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-600">
                     <Shield size={20} />
                 </div>
                 <div className="flex-1 overflow-hidden">
                     <h3 className="font-bold text-gray-800 truncate">Safe Vault</h3>
                     <p className="text-xs text-gray-500 truncate">{address}</p>
                 </div>
                 <ArrowRight size={16} className="text-gray-400" />
             </div>
             
             <div className="flex gap-2 mt-2">
                 {needsSig ? (
                     <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                        <AlertCircle size={10} /> Action Required
                     </span>
                 ) : (
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md">
                        {pendingCount} Pending Txs
                    </span>
                 )}
             </div>
        </div>
    );
};

const CreateVaultView: React.FC<{ onCancel: () => void; onCreate: (n: string, o: string[], t: number) => void; userAddress?: string; isLoading: boolean }> = ({ onCancel, onCreate, userAddress, isLoading }) => {
    const [name, setName] = useState('My Vault');
    const [owners, setOwners] = useState<string[]>([userAddress || '']);
    const [threshold, setThreshold] = useState(1);
    const [scanningIndex, setScanningIndex] = useState<number | null>(null);

    const addOwner = () => setOwners([...owners, '']);
    const updateOwner = (idx: number, val: string) => {
        const newOwners = [...owners];
        newOwners[idx] = val;
        setOwners(newOwners);
    };
    const removeOwner = (idx: number) => {
        if (owners.length <= 1) return;
        setOwners(owners.filter((_, i) => i !== idx));
    };

    const handleScan = (text: string) => {
        if (scanningIndex === null) return;
        let addr = text;
        if (addr.startsWith('ethereum:')) {
            const parts = addr.split('?');
            addr = parts[0].replace('ethereum:', '');
        }
        if (addr.includes('@')) addr = addr.split('@')[0];
        
        updateOwner(scanningIndex, addr);
        setScanningIndex(null);
    };

    const isValid = owners.every(o => o.length > 0) && threshold <= owners.length && threshold > 0;

    if (scanningIndex !== null) {
        return <Scanner onScan={handleScan} onClose={() => setScanningIndex(null)} />;
    }

    return (
        <div className="flex flex-col h-full bg-white">
             <div className="bg-red-600 px-6 pt-12 pb-6 text-white shadow-md flex items-center gap-4">
                <button onClick={onCancel} className="hover:bg-white/20 p-1 rounded-full"><X size={24}/></button>
                <h1 className="text-xl font-bold">{TRANSLATIONS.createVault}</h1>
            </div>
            
            <div className="p-6 space-y-6 flex-1 overflow-y-auto">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{TRANSLATIONS.vaultName}</label>
                    <input 
                        value={name} onChange={e => setName(e.target.value)}
                        className="w-full p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-red-500 outline-none"
                    />
                </div>

                <div>
                    <div className="flex justify-between items-center mb-2">
                        <label className="block text-sm font-medium text-gray-700">{TRANSLATIONS.owners}</label>
                        <button onClick={addOwner} className="text-red-600 text-sm font-bold flex items-center gap-1"><Plus size={14} /> Add</button>
                    </div>
                    <div className="space-y-2">
                        {owners.map((owner, idx) => (
                            <div key={idx} className="flex gap-2">
                                <div className="relative flex-1">
                                    <input 
                                        value={owner} onChange={e => updateOwner(idx, e.target.value)}
                                        placeholder="0x..."
                                        className="w-full p-3 pr-10 rounded-xl border border-gray-200 text-sm font-mono focus:ring-2 focus:ring-red-500 outline-none"
                                    />
                                    <button 
                                        onClick={() => setScanningIndex(idx)}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-red-500"
                                    >
                                        <ScanLine size={16} />
                                    </button>
                                </div>
                                {owners.length > 1 && (
                                    <button onClick={() => removeOwner(idx)} className="text-gray-400 hover:text-red-500 p-2"><X size={20}/></button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{TRANSLATIONS.threshold} ({threshold} of {owners.length})</label>
                    <input 
                        type="range" min="1" max={owners.length}
                        value={threshold} onChange={e => setThreshold(Number(e.target.value))}
                        className="w-full accent-red-600"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                        Any transaction requires {threshold} out of {owners.length} owners to confirm.
                    </p>
                </div>

                <button 
                    disabled={!isValid || isLoading}
                    onClick={() => onCreate(name, owners, threshold)}
                    className="w-full py-4 bg-red-600 text-white font-bold rounded-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {isLoading ? <Loader2 className="animate-spin" /> : <Shield size={20} />}
                    {TRANSLATIONS.create}
                </button>
            </div>
        </div>
    );
};

const VaultDetailView: React.FC<{ vaultAddress: string; onBack: () => void; userAddress: string; wallet: any; chainId: number }> = ({ vaultAddress, onBack, userAddress, wallet, chainId }) => {
    const [info, setInfo] = useState<any>(null);
    const [txs, setTxs] = useState<VaultTransaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [sendAmount, setSendAmount] = useState('');
    const [sendTo, setSendTo] = useState('');
    const [viewTab, setViewTab] = useState<'txs' | 'proposal'>('txs');
    const [showScanner, setShowScanner] = useState(false);

    const apiKit = new SafeApiKit({ chainId: BigInt(chainId) });

    const refresh = async () => {
        setLoading(true);
        try {
            const safeInfo = await apiKit.getSafeInfo(vaultAddress);
            // safeInfo includes balance (in wei)
            setInfo(safeInfo);

            const pending = await apiKit.getPendingTransactions(vaultAddress);
            setTxs(pending.results as any);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { refresh(); }, [vaultAddress]);

    const handlePropose = async () => {
        if (!sendAmount || !sendTo || !wallet) return;
        setActionLoading(true);
        try {
            const provider = await wallet.getEthereumProvider();
            const protocolKit = await Safe.init({ provider, safeAddress: vaultAddress });

            const safeTransactionData = {
                to: sendTo,
                data: '0x',
                value: parseEther(sendAmount).toString()
            };

            const safeTransaction = await protocolKit.createTransaction({ transactions: [safeTransactionData] });
            const safeTxHash = await protocolKit.getTransactionHash(safeTransaction);
            const signature = await protocolKit.signHash(safeTxHash);
            
            // Propose to service
            await apiKit.proposeTransaction({
                safeAddress: vaultAddress,
                safeTransactionData: safeTransaction.data,
                safeTxHash,
                senderAddress: userAddress,
                senderSignature: signature.data,
            });

            setSendAmount('');
            setSendTo('');
            setViewTab('txs');
            refresh();
        } catch (e) {
            console.error(e);
            alert("Failed to propose transaction");
        } finally {
            setActionLoading(false);
        }
    };

    const handleConfirm = async (tx: VaultTransaction) => {
        setActionLoading(true);
        try {
            const provider = await wallet.getEthereumProvider();
            const protocolKit = await Safe.init({ provider, safeAddress: vaultAddress });
            
            // Reconstruct transaction object or just sign hash
            const signature = await protocolKit.signHash(tx.safeTxHash);
            
            await apiKit.confirmTransaction(tx.safeTxHash, signature.data);
            refresh();
        } catch (e) {
            console.error(e);
            alert("Confirmation failed");
        } finally {
            setActionLoading(false);
        }
    };

    const handleExecute = async (tx: VaultTransaction) => {
        setActionLoading(true);
        try {
             const provider = await wallet.getEthereumProvider();
             const protocolKit = await Safe.init({ provider, safeAddress: vaultAddress });
             
             // To execute, we need the full SafeTransaction object. 
             // Simplification: We fetch it from API or reconstruct.
             // For this demo, we assume the connected signer executes via Protocol Kit
             
             const safeTransaction = await apiKit.getTransaction(tx.safeTxHash);
             const executeTxResponse = await protocolKit.executeTransaction(safeTransaction as any);
             
             // Wait for receipt?
             refresh();
        } catch (e) {
            console.error("Exec failed", e);
            alert("Execution failed. Ensure you have gas.");
        } finally {
            setActionLoading(false);
        }
    };

    const handleScan = (text: string) => {
        let addr = text;
        if (addr.startsWith('ethereum:')) {
            const parts = addr.split('?');
            addr = parts[0].replace('ethereum:', '');
        }
        if (addr.includes('@')) addr = addr.split('@')[0];
        setSendTo(addr);
        setShowScanner(false);
    };

    if (showScanner) {
        return <Scanner onScan={handleScan} onClose={() => setShowScanner(false)} />;
    }

    if (loading && !info) return <div className="flex justify-center items-center h-full"><Loader2 className="animate-spin text-red-600"/></div>;

    return (
         <div className="flex flex-col h-full bg-white">
             <div className="bg-red-600 px-6 pt-12 pb-6 text-white shadow-md flex items-center gap-4">
                <button onClick={onBack} className="hover:bg-white/20 p-1 rounded-full"><ArrowRight size={24} className="rotate-180"/></button>
                <div className="flex-1 overflow-hidden">
                    <h1 className="text-xl font-bold truncate">Vault</h1>
                    <p className="text-xs opacity-80 font-mono truncate">{vaultAddress}</p>
                </div>
            </div>

            <div className="p-6">
                <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl p-6 text-white mb-6 shadow-lg">
                    <p className="text-sm opacity-70 mb-1">Vault Balance</p>
                    <h2 className="text-3xl font-bold">{info ? parseFloat(formatEther(BigInt(info.balance || 0))).toFixed(4) : '0.00'} ETH</h2>
                    <div className="mt-4 flex items-center gap-2 text-sm opacity-70">
                        <Users size={16} /> {info?.owners.length} Owners
                        <span className="mx-2">•</span>
                        <CheckCircle2 size={16} /> {info?.threshold}/{info?.owners.length} Threshold
                    </div>
                </div>

                <div className="flex mb-4 bg-gray-100 p-1 rounded-xl">
                    <button 
                        onClick={() => setViewTab('txs')}
                        className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${viewTab === 'txs' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
                    >
                        Pending ({txs.length})
                    </button>
                    <button 
                        onClick={() => setViewTab('proposal')}
                        className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${viewTab === 'proposal' ? 'bg-white text-red-600 shadow-sm' : 'text-gray-500'}`}
                    >
                        New Transfer
                    </button>
                </div>

                {viewTab === 'proposal' ? (
                     <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                        <div>
                            <label className="text-sm font-bold text-gray-700">Recipient</label>
                            <div className="relative">
                                <input 
                                    value={sendTo} 
                                    onChange={e => setSendTo(e.target.value)} 
                                    className="w-full p-3 pr-10 border rounded-xl" 
                                    placeholder="0x..."
                                />
                                <button 
                                    onClick={() => setShowScanner(true)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-red-500"
                                >
                                    <ScanLine size={18} />
                                </button>
                            </div>
                        </div>
                        <div>
                            <label className="text-sm font-bold text-gray-700">Amount (ETH)</label>
                            <input type="number" value={sendAmount} onChange={e => setSendAmount(e.target.value)} className="w-full p-3 border rounded-xl" placeholder="0.0"/>
                        </div>
                        <button 
                            disabled={actionLoading}
                            onClick={handlePropose}
                            className="w-full py-3 bg-red-600 text-white font-bold rounded-xl flex justify-center"
                        >
                            {actionLoading ? <Loader2 className="animate-spin"/> : "Propose Transaction"}
                        </button>
                     </div>
                ) : (
                    <div className="space-y-3 pb-20">
                        {txs.length === 0 && <p className="text-center text-gray-500 py-4">No pending transactions</p>}
                        {txs.map((tx) => {
                            const hasSigned = tx.confirmations?.some(c => c.owner.toLowerCase() === userAddress.toLowerCase());
                            const canExecute = (tx.confirmations?.length || 0) >= tx.confirmationsRequired;

                            return (
                                <div key={tx.safeTxHash} className="border border-gray-200 p-4 rounded-xl">
                                    <div className="flex justify-between mb-2">
                                        <span className="font-bold text-sm">Transfer</span>
                                        <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                                            {tx.confirmations?.length}/{tx.confirmationsRequired} Signed
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-500 mb-2 truncate">To: {tx.to}</p>
                                    <p className="font-bold text-lg mb-4">{formatEther(BigInt(tx.value))} ETH</p>
                                    
                                    <div className="flex gap-2">
                                        {!hasSigned && (
                                            <button 
                                                onClick={() => handleConfirm(tx)}
                                                disabled={actionLoading}
                                                className="flex-1 bg-red-50 text-red-600 py-2 rounded-lg font-bold text-sm hover:bg-red-100"
                                            >
                                                {actionLoading ? "..." : "Sign"}
                                            </button>
                                        )}
                                        {canExecute && (
                                            <button 
                                                onClick={() => handleExecute(tx)}
                                                disabled={actionLoading}
                                                className="flex-1 bg-green-50 text-green-600 py-2 rounded-lg font-bold text-sm hover:bg-green-100"
                                            >
                                                {actionLoading ? "..." : "Execute"}
                                            </button>
                                        )}
                                        {hasSigned && !canExecute && (
                                            <div className="flex-1 text-center py-2 text-xs text-gray-400 italic">
                                                Waiting for others...
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
         </div>
    );
};