import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Share2, ChevronDown } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { TRANSLATIONS, WHITELISTED_TOKENS, TOKEN_CONTRACTS, getSafeChainId } from '../constants';
import { parseUnits } from 'viem';
import { Token } from '../types';

interface ReceiveModalProps {
  onClose: () => void;
}

export const ReceiveModal: React.FC<ReceiveModalProps> = ({ onClose }) => {
  const { user } = usePrivy();
  const { wallets } = useWallets();
  const [copied, setCopied] = useState(false);
  const [amount, setAmount] = useState('');
  const [selectedToken, setSelectedToken] = useState<Token>(WHITELISTED_TOKENS[0]);
  const [qrValue, setQrValue] = useState('');

  const activeWallet = wallets.find(w => w.address.toLowerCase() === user?.wallet?.address?.toLowerCase()) || wallets[0];
  const address = user?.wallet?.address || activeWallet?.address || '';
  const chainId = getSafeChainId(activeWallet?.chainId);

  useEffect(() => {
    // Generate EIP-681 URI
    if (!address) return;

    if (!amount || parseFloat(amount) === 0) {
      setQrValue(address);
      return;
    }

    try {
      if (selectedToken.id === 'native') {
        // Native EIP-681: ethereum:<address>?value=<wei>
        const wei = parseUnits(amount, 18);
        setQrValue(`ethereum:${address}?value=${wei.toString()}`);
      } else {
        // ERC20 EIP-681: ethereum:<contract_address>/transfer?address=<recipient_address>&uint256=<wei>
        const contracts = TOKEN_CONTRACTS[chainId] || {};
        const tokenAddress = contracts[selectedToken.symbol];
        
        if (tokenAddress) {
          const decimals = selectedToken.symbol === 'USDC' ? 6 : 18;
          const tokenAmount = parseUnits(amount, decimals);
          setQrValue(`ethereum:${tokenAddress}/transfer?address=${address}&uint256=${tokenAmount.toString()}`);
        } else {
          // Fallback if contract not found on this chain: just address
          setQrValue(address);
        }
      }
    } catch (e) {
      console.error("Error generating QR", e);
      setQrValue(address);
    }
  }, [address, amount, selectedToken, chainId]);

  const handleCopy = () => {
    // UX: Copying the address is safer for text sharing. 
    // The URI is primarily for the QR code scan.
    navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My Wallet Address',
          text: `Send ${amount ? amount + ' ' + selectedToken.symbol : 'crypto'} to me! My address: ${address}`,
          url: qrValue // Some apps might use this URL
        });
      } catch (err) {
        console.error("Share failed", err);
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        <div className="flex justify-between items-center mb-4 shrink-0">
          <h2 className="text-xl font-bold text-gray-900">{TRANSLATIONS.receive}</h2>
          <button 
            onClick={onClose}
            className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar">
            <div className="flex flex-col items-center justify-center space-y-6">
            <div className="p-4 bg-white border-2 border-dashed border-gray-200 rounded-2xl shadow-sm relative group">
                {qrValue ? (
                    <QRCodeSVG value={qrValue} size={200} level={"H"} />
                ) : (
                    <div className="w-[200px] h-[200px] bg-gray-100 animate-pulse rounded-xl" />
                )}
                {/* Visual indicator of what is encoded */}
                {amount && (
                  <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-red-100 text-red-600 px-2 py-0.5 rounded-md text-[10px] font-bold border border-white shadow-sm whitespace-nowrap">
                    Requesting: {amount} {selectedToken.symbol}
                  </div>
                )}
            </div>
            
            <div className="text-center w-full">
                <p className="text-sm text-gray-500 mb-2">{TRANSLATIONS.myWallet}</p>
                <div 
                    className="bg-gray-50 p-4 rounded-xl flex items-center justify-between group cursor-pointer active:scale-95 transition-transform"
                    onClick={handleCopy}
                >
                    <code className="text-xs sm:text-sm font-mono text-gray-700 truncate mr-2">
                        {address}
                    </code>
                    {copied ? <Check size={18} className="text-green-500" /> : <Copy size={18} className="text-gray-400 group-hover:text-gray-600" />}
                </div>
                {copied && <p className="text-xs text-green-500 mt-2 font-medium">{TRANSLATIONS.copied}!</p>}
            </div>

            {/* Amount Input Section */}
            <div className="w-full space-y-3 bg-gray-50 p-4 rounded-2xl">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Request Specific Amount</label>
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <input 
                            type="number" 
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="0.00"
                            className="w-full p-3 rounded-xl bg-white border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-500 shadow-sm"
                        />
                    </div>
                    <div className="relative">
                        <select 
                            value={selectedToken.id}
                            onChange={(e) => {
                                const t = WHITELISTED_TOKENS.find(tk => tk.id === e.target.value);
                                if (t) setSelectedToken(t);
                            }}
                            className="appearance-none w-28 p-3 pr-8 rounded-xl bg-white border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-500 font-bold text-sm shadow-sm"
                        >
                            {WHITELISTED_TOKENS.map(t => (
                                <option key={t.id} value={t.id}>{t.symbol}</option>
                            ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                    </div>
                </div>
            </div>

            <div className="flex w-full gap-3 pt-2">
                <button 
                    onClick={handleCopy}
                    className="flex-1 py-3 bg-red-50 text-red-600 font-bold rounded-xl hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
                >
                    <Copy size={18} />
                    {TRANSLATIONS.copy}
                </button>
                <button 
                    onClick={handleShare}
                    className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
                >
                    <Share2 size={18} />
                    {TRANSLATIONS.share}
                </button>
            </div>
            </div>
        </div>
      </div>
    </div>
  );
};