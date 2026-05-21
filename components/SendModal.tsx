import React, { useState, useEffect, useRef } from 'react';
import { X, ArrowRight, Loader2, AlertCircle, ScanLine, CameraOff, ChevronRight } from 'lucide-react';
import { useWallets, usePrivy } from '@privy-io/react-auth';
import { parseEther, encodeFunctionData, parseAbi, createPublicClient, http, formatUnits, formatEther, fallback } from 'viem';
import { ALL_SUPPORTED_CHAINS, TRANSLATIONS, TOKEN_CONTRACTS, getSafeChainId, getRpcUrl, WHITELISTED_TOKENS } from '../constants';
import { Token } from '../types';
import { Scanner } from './Scanner';

interface SendModalProps {
  onClose: () => void;
  preselectedToken?: Token;
  startScanning?: boolean;
}

export const SendModal: React.FC<SendModalProps> = ({ onClose, preselectedToken, startScanning }) => {
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [gasPrice, setGasPrice] = useState<string | null>(null);
  const [estimatedCost, setEstimatedCost] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(startScanning || false);

  const { user } = usePrivy();
  const { wallets } = useWallets();
  const activeWallet = wallets.find(w => w.address.toLowerCase() === user?.wallet?.address?.toLowerCase()) || wallets[0];
  
  // Determine if native or ERC20 based on props or scanner
  const [selectedToken, setSelectedToken] = useState<Token | undefined>(preselectedToken);
  
  // If no token selected, default to native for UI, but handle logic carefully
  const effectiveToken = selectedToken || WHITELISTED_TOKENS.find(t => t.id === 'native');
  const isNative = effectiveToken?.id === 'native';
  const tokenSymbol = effectiveToken?.symbol || 'ETH';

  const currentChainId = getSafeChainId(activeWallet?.chainId);

  // Fetch Gas
  useEffect(() => {
    const fetchGas = async () => {
      if (!currentChainId || currentChainId === -1) return;
      
      const chain = ALL_SUPPORTED_CHAINS.find(c => c.id === currentChainId);
      if (!chain) return;

      try {
        const rpcUrl = getRpcUrl(chain.id);
        const transports = [];
        if (rpcUrl) transports.push(http(rpcUrl));
        transports.push(http()); 

        const publicClient = createPublicClient({
          chain: chain,
          transport: fallback(transports)
        });

        const price = await publicClient.getGasPrice();
        const priceGwei = formatUnits(price, 9);
        setGasPrice(parseFloat(priceGwei).toFixed(2));
        
        const gasLimit = isNative ? BigInt(21000) : BigInt(65000);
        const costWei = price * gasLimit;
        setEstimatedCost(formatEther(costWei)); 
      } catch (error) {
        console.error("Gas Fetch Error:", error);
        setGasPrice('?');
      }
    };
    fetchGas();
  }, [currentChainId, isNative]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!activeWallet || !recipient || !amount) return;

    setIsLoading(true);
    try {
      let txRequest: any = {
        chainId: currentChainId,
        to: recipient,
        value: parseEther('0'),
      };

      if (isNative) {
        txRequest.value = parseEther(amount);
      } else {
        const contracts = TOKEN_CONTRACTS[currentChainId];
        const tokenAddress = contracts ? contracts[tokenSymbol] : null;

        if (!tokenAddress || tokenAddress === '0x0000000000000000000000000000000000000000') {
           throw new Error(`Token ${tokenSymbol} not supported on this network yet.`);
        }

        const erc20Abi = parseAbi(['function transfer(address to, uint256 amount) returns (bool)']);
        const decimals = tokenSymbol === 'USDC' ? 6 : 18;
        
        let amountBigInt = parseEther(amount);
        if (decimals === 6) {
             amountBigInt = amountBigInt / BigInt(10**12);
        }

        const data = encodeFunctionData({
            abi: erc20Abi,
            functionName: 'transfer',
            args: [recipient, amountBigInt] 
        });

        txRequest.to = tokenAddress;
        txRequest.data = data;
      }

      const hash = await activeWallet.sendTransaction(txRequest);
      setTxHash(hash);
      
    } catch (err: any) {
      console.error("Tx Failed:", err);
      setError(err.message || "Transaction failed");
    } finally {
      setIsLoading(false);
    }
  };

  const onScanSuccess = (decodedText: string) => {
    try {
        console.log("Scanned:", decodedText);
        let address = '';
        let scanAmount = '';
        
        // Handle EIP-681
        if (decodedText.startsWith('ethereum:')) {
             const clean = decodedText.replace('ethereum:', '');
             
             if (clean.includes('/transfer')) {
                 // ERC20 Case: ethereum:TOKEN_ADDR/transfer?address=RECIPIENT&uint256=VALUE
                 const parts = clean.split('?');
                 const tokenAddr = parts[0].split('/')[0]; // Contract address
                 const params = new URLSearchParams(parts[1]);
                 
                 address = params.get('address') || '';
                 const val = params.get('uint256');
                 
                 // Try to match the scanned token contract to our whitelist
                 const contracts = TOKEN_CONTRACTS[currentChainId];
                 if (contracts) {
                     const foundSymbol = Object.keys(contracts).find(
                        sym => contracts[sym].toLowerCase() === tokenAddr.toLowerCase()
                     );
                     
                     if (foundSymbol) {
                         const t = WHITELISTED_TOKENS.find(tk => tk.symbol === foundSymbol);
                         if (t) {
                             setSelectedToken(t);
                             // Parse amount using token decimals
                             if (val) {
                                 const dec = t.symbol === 'USDC' ? 6 : 18;
                                 scanAmount = formatUnits(BigInt(val), dec);
                             }
                         }
                     }
                 }
             } else {
                 // Native Case: ethereum:ADDRESS?value=WEI
                 const parts = clean.split('?');
                 address = parts[0];
                 
                 // Handle optional prefix like 'pay-123-' if strictly following some outdated variants,
                 // but standard usually puts chainId differently. 
                 // We will trust the address part mostly.
                 if (address.includes('-')) {
                    // Try to strip prefix if it looks like `chainId-address` (e.g. 1-0xabc...)
                    const splitAddr = address.split('-');
                    if (splitAddr.length > 1 && splitAddr[splitAddr.length-1].startsWith('0x')) {
                        address = splitAddr[splitAddr.length-1];
                    }
                 }

                 if (parts[1]) {
                     const params = new URLSearchParams(parts[1]);
                     const val = params.get('value');
                     if (val) {
                         // Native is always 18 decimals (Wei)
                         // Value is in Wei
                         scanAmount = formatUnits(BigInt(val), 18);
                         
                         // Switch to native token
                         setSelectedToken(WHITELISTED_TOKENS.find(t => t.id === 'native'));
                     }
                 }
             }

        } else {
            // Raw address
            address = decodedText;
        }

        // Clean up address
        if (address.includes('@')) address = address.split('@')[0];

        // Basic validation
        if (address.match(/^0x[a-fA-F0-9]{40}$/)) {
            setRecipient(address);
            if (scanAmount) setAmount(scanAmount);
            setShowScanner(false);
            if (navigator.vibrate) navigator.vibrate(50);
        }
    } catch (e) {
        console.warn("Scan parse error", e);
        // Continue scanning if parse fails, don't close immediately
    }
  };

  if (txHash) {
    return (
      <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 animate-in fade-in">
        <div className="bg-white w-full max-w-sm rounded-3xl p-6 text-center shadow-2xl">
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
             <ArrowRight size={32} className="-rotate-45" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{TRANSLATIONS.success}!</h2>
          <p className="text-gray-500 mb-6">Sent {amount} {tokenSymbol}</p>
          
          <div className="bg-gray-50 p-3 rounded-xl mb-6 break-all text-xs text-gray-500 font-mono">
            {txHash}
          </div>

          <button 
            onClick={onClose}
            className="w-full py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl relative animate-in zoom-in-95 duration-200">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors z-10"
        >
          <X size={20} />
        </button>

        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          {TRANSLATIONS.send} {tokenSymbol}
        </h2>

        {showScanner ? (
            <Scanner onScan={onScanSuccess} onClose={() => setShowScanner(false)} />
        ) : (
            <form onSubmit={handleSend} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                {TRANSLATIONS.recipientAddress}
                </label>
                <div className="relative">
                    <input 
                    type="text" 
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="0x..." 
                    className="w-full pl-4 pr-12 py-4 rounded-xl bg-gray-50 border border-gray-100 focus:outline-none focus:ring-2 focus:ring-red-500 font-mono text-sm"
                    required
                    />
                    <button 
                        type="button"
                        onClick={() => setShowScanner(true)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-red-600 transition-colors"
                    >
                        <ScanLine size={20} />
                    </button>
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                {TRANSLATIONS.amount}
                </label>
                <div className="relative">
                <input 
                    type="number" 
                    step="0.000001"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00" 
                    className="w-full p-4 rounded-xl bg-gray-50 border border-gray-100 focus:outline-none focus:ring-2 focus:ring-red-500 text-lg font-bold"
                    required
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">{tokenSymbol}</span>
                </div>
            </div>

            {/* Gas Info */}
            <div className="bg-blue-50 p-4 rounded-xl flex items-center justify-between text-sm">
                <div className="flex items-center gap-2 text-blue-700">
                <Loader2 size={16} className={gasPrice ? "hidden" : "animate-spin"} />
                <span className="font-medium">{TRANSLATIONS.estimatedGas}</span>
                </div>
                <div className="text-right">
                <p className="font-bold text-blue-900">{estimatedCost ? `~${estimatedCost} ETH` : '-'}</p>
                <p className="text-xs text-blue-600">{gasPrice ? `${gasPrice} Gwei` : 'Fetching...'}</p>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm flex items-start gap-2">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    <p>{error}</p>
                </div>
            )}

            <div className="pt-2">
                <button 
                type="submit"
                disabled={isLoading || !gasPrice}
                className="w-full py-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                {isLoading ? (
                    <>
                    <Loader2 size={20} className="animate-spin" />
                    {TRANSLATIONS.sending}
                    </>
                ) : (
                    <>
                    {TRANSLATIONS.confirm}
                    </>
                )}
                </button>
            </div>
            </form>
        )}
      </div>
    </div>
  );
};