import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { BalanceCard } from './components/BalanceCard';
import { TokenList } from './components/TokenList';
import { BottomNav } from './components/BottomNav';
import { HistoryTab } from './components/HistoryTab';
import { ProfileTab } from './components/ProfileTab';
import { VaultsTab } from './components/VaultsTab';
import { SendModal } from './components/SendModal';
import { ReceiveModal } from './components/ReceiveModal';
import { Tab, Token } from './types';
import { Settings, Bell, Loader2, LogIn, Mail, KeyRound, QrCode } from 'lucide-react';
import { usePrivy, useLoginWithEmail, useWallets } from '@privy-io/react-auth';
import { TRANSLATIONS, WHITELISTED_TOKENS, ALL_SUPPORTED_CHAINS, getSafeChainId, getRpcUrl, TOKEN_CONTRACTS } from './constants';
import { createPublicClient, http, formatUnits, parseAbi, fallback } from 'viem';

const Header: React.FC<{ onReceiveClick: () => void }> = ({ onReceiveClick }) => (
  <div className="px-6 pt-12 pb-2 flex justify-between items-center bg-white z-10">
    <div className="flex items-center gap-2">
      <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center shadow-md">
        <span className="text-white font-bold italic font-serif">P</span>
      </div>
       <span className="font-bold text-xl tracking-tight text-red-600">PRAK</span>
    </div>
    <div className="flex gap-4">
        <button 
          onClick={onReceiveClick}
          className="text-gray-400 hover:text-red-600 transition-colors"
          title="Receive / QR Code"
        >
            <QrCode size={24} />
        </button>
        <button className="text-gray-400 hover:text-red-600 transition-colors">
            <Bell size={24} />
        </button>
        <button className="text-gray-400 hover:text-red-600 transition-colors">
            <Settings size={24} />
        </button>
    </div>
  </div>
);

const LoginScreen: React.FC = () => {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  
  const { sendCode, loginWithCode, state } = useLoginWithEmail({
    onLoginSuccess: () => {
      // Login success handled by main App authenticated state
    },
    onError: (error) => {
      console.error('Login error', error);
      alert('Login failed: ' + error.message);
      setStep('email');
    }
  });

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    try {
      await sendCode({ email });
      setStep('otp');
    } catch (err) {
      console.error(err);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) return;
    try {
      await loginWithCode({ code: otp, email });
    } catch (err) {
      console.error(err);
    }
  };

  const isLoading = state?.status === 'sending-code' || state?.status === 'logging-in' || state?.status === 'initial-checking';

  return (
    <div className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-red-600 to-orange-500 text-white p-6">
      <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-2xl mb-8">
        <span className="text-red-600 text-6xl font-bold italic font-serif">P</span>
      </div>
      
      <h1 className="text-4xl font-bold mb-2">PRAK</h1>
      <p className="text-lg opacity-90 mb-12">{TRANSLATIONS.appTagline}</p>
      
      <div className="w-full max-w-xs space-y-4">
        {step === 'email' ? (
          <form onSubmit={handleSendCode} className="w-full space-y-4">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                 <Mail size={20} />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={TRANSLATIONS.enterEmail}
                className="w-full pl-10 pr-4 py-4 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-300 shadow-lg"
                required
                disabled={isLoading}
              />
            </div>

            <button 
              type="submit"
              className="w-full bg-white text-red-600 py-4 rounded-xl font-bold text-lg shadow-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
              disabled={!email || isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  {TRANSLATIONS.sending}
                </>
              ) : (
                <>
                  <LogIn size={20} />
                  {TRANSLATIONS.loginWithEmail}
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="w-full space-y-4 animate-in fade-in slide-in-from-right duration-300">
            <div className="text-center mb-4">
              <p className="text-sm opacity-90">{TRANSLATIONS.codeSentTo}</p>
              <p className="font-bold">{email}</p>
            </div>
            
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                 <KeyRound size={20} />
              </div>
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder={TRANSLATIONS.enterCode}
                className="w-full pl-10 pr-4 py-4 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-300 shadow-lg tracking-widest text-center text-xl font-bold"
                required
                disabled={isLoading}
              />
            </div>

            <button 
              type="submit"
              className="w-full bg-white text-red-600 py-4 rounded-xl font-bold text-lg shadow-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
              disabled={!otp || isLoading}
            >
               {isLoading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  {TRANSLATIONS.verifying}
                </>
              ) : (
                <>
                  <LogIn size={20} />
                  {TRANSLATIONS.verify}
                </>
              )}
            </button>
            
            <button
              type="button"
              onClick={() => setStep('email')}
              className="w-full text-center text-sm opacity-80 hover:underline"
            >
              {TRANSLATIONS.resend} / Change Email
            </button>
          </form>
        )}
        
        <p className="text-center text-xs opacity-70 mt-8">
          By connecting, you agree to our Terms of Service.
        </p>
      </div>
    </div>
  );
};

const LoadingScreen: React.FC = () => (
    <div className="flex flex-col items-center justify-center h-full bg-white text-red-600">
        <Loader2 size={48} className="animate-spin mb-4" />
        <p className="font-medium">Loading PRAK...</p>
    </div>
);

const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<Tab>('home');
  const [isSendOpen, setIsSendOpen] = useState(false);
  const [isReceiveOpen, setIsReceiveOpen] = useState(false);
  const [startScanning, setStartScanning] = useState(false);
  const [preselectedToken, setPreselectedToken] = useState<Token | undefined>(undefined);
  const [tokens, setTokens] = useState<Token[]>(WHITELISTED_TOKENS);
  
  const { authenticated, ready, user } = usePrivy();
  const { wallets } = useWallets();

  // Calculate active wallet and chain strictly
  const activeWallet = wallets.find(w => w.address.toLowerCase() === user?.wallet?.address?.toLowerCase()) || wallets[0];
  const chainId = getSafeChainId(activeWallet?.chainId);

  // Fetch Balances Effect
  useEffect(() => {
    let isMounted = true;

    const fetchBalances = async () => {
        if (!activeWallet || !chainId) return;
        
        const chainConfig = ALL_SUPPORTED_CHAINS.find(c => c.id === chainId);
        // If chain is not supported, reset balances to 0 or keep cache? Let's zero out for clarity.
        if (!chainConfig) {
            if (isMounted) {
                setTokens(prev => prev.map(t => ({...t, balance: 0})));
            }
            return;
        }

        try {
            const rpcUrl = getRpcUrl(chainId);
            const transport = rpcUrl ? fallback([http(rpcUrl), http()]) : http();
            
            const publicClient = createPublicClient({
                chain: chainConfig,
                transport
            });

            // Prepare contracts map
            const contracts = TOKEN_CONTRACTS[chainId] || {};

            const updatedTokens = await Promise.all(tokens.map(async (token) => {
                try {
                    // Native Token (ETH, MATIC, etc)
                    if (token.id === 'native') {
                        const bal = await publicClient.getBalance({ address: activeWallet.address as `0x${string}` });
                        return { ...token, balance: parseFloat(formatUnits(bal, 18)) };
                    } 
                    // ERC20 Tokens
                    else {
                        const tokenAddress = contracts[token.symbol];
                        if (!tokenAddress || tokenAddress === '0x0000000000000000000000000000000000000000') {
                            return { ...token, balance: 0 };
                        }
                        
                        // Basic ERC20 ABI
                        const abi = parseAbi(['function balanceOf(address) view returns (uint256)']);
                        const bal = await publicClient.readContract({
                            address: tokenAddress as `0x${string}`,
                            abi,
                            functionName: 'balanceOf',
                            args: [activeWallet.address as `0x${string}`]
                        }) as bigint;
                        
                        const decimals = token.symbol === 'USDC' ? 6 : 18;
                        return { ...token, balance: parseFloat(formatUnits(bal, decimals)) };
                    }
                } catch (e) {
                    console.warn(`Failed to fetch balance for ${token.symbol}`, e);
                    return { ...token, balance: 0 };
                }
            }));

            if (isMounted) setTokens(updatedTokens);
        } catch (err) {
            console.error("Balance fetch error", err);
        }
    };

    fetchBalances();
    
    // Set up polling interval for balances
    const interval = setInterval(fetchBalances, 10000); 

    return () => {
        isMounted = false;
        clearInterval(interval);
    };
  }, [chainId, activeWallet?.address, authenticated]);

  const handleOpenSend = (token?: Token) => {
    setPreselectedToken(token);
    setStartScanning(false);
    setIsSendOpen(true);
  };

  const handleOpenScan = () => {
    setPreselectedToken(undefined);
    setStartScanning(true);
    setIsSendOpen(true);
  };

  const renderContent = () => {
    switch (currentTab) {
      case 'home':
        return (
          <div className="flex flex-col h-full bg-white">
            <Header onReceiveClick={() => setIsReceiveOpen(true)} />
            <BalanceCard 
              onSend={() => handleOpenSend()} 
              onScan={handleOpenScan}
              onReceive={() => setIsReceiveOpen(true)}
              tokens={tokens}
            />
            <TokenList onSend={handleOpenSend} tokens={tokens} />
          </div>
        );
      case 'history':
        return <HistoryTab />;
      case 'profile':
        return <ProfileTab />;
      case 'vaults':
        return <VaultsTab />;
      default:
        return null;
    }
  };

  if (!ready) {
    return (
      <Layout>
        <LoadingScreen />
      </Layout>
    );
  }

  if (!authenticated) {
    return (
      <Layout>
        <LoginScreen />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex-1 overflow-y-auto no-scrollbar pb-20 bg-white">
        {renderContent()}
      </div>
      <BottomNav currentTab={currentTab} onTabChange={setCurrentTab} />

      {isSendOpen && (
        <SendModal 
          onClose={() => {
            setIsSendOpen(false);
            setPreselectedToken(undefined);
            setStartScanning(false);
          }} 
          preselectedToken={preselectedToken}
          startScanning={startScanning}
        />
      )}
      {isReceiveOpen && (
        <ReceiveModal onClose={() => setIsReceiveOpen(false)} />
      )}
    </Layout>
  );
};

export default App;