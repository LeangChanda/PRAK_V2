import { Token, Transaction } from './types';
import { 
  mainnet, 
  polygon, 
  optimism, 
  arbitrum, 
  base, 
  sepolia, 
  polygonAmoy, 
  optimismSepolia, 
  arbitrumSepolia, 
  baseSepolia 
} from 'viem/chains';
import { Network } from 'alchemy-sdk';

// Privy Configuration
export const PRIVY_APP_ID = 'cmcvmlf3j012dl50n3hw99h9a';
export const PRIVY_CLIENT_ID = 'client-WY6N6b8FDk41tL5sGvNbGKJMoL9AnnAdRc1aBP7UthUDP';

// Alchemy Configuration
export const ALCHEMY_API_KEY = 'oKi2oDPJ4TxpmpvhOTyXX-31pckXwR26';

// Configured Chains
export const BASE_MAINNET = base;
export const BASE_SEPOLIA = baseSepolia;
export const ETH_MAINNET = mainnet;
export const ETH_SEPOLIA = sepolia;

// Blockchain Configuration
export const MAINNET_CHAINS = [BASE_MAINNET, ETH_MAINNET, polygon, optimism, arbitrum];
export const TESTNET_CHAINS = [BASE_SEPOLIA, ETH_SEPOLIA, polygonAmoy, optimismSepolia, arbitrumSepolia];
export const ALL_SUPPORTED_CHAINS = [...MAINNET_CHAINS, ...TESTNET_CHAINS];
export const DEFAULT_CHAIN = BASE_MAINNET;

// Safe Transaction Service URLs
export const SAFE_SERVICE_URLS: Record<number, string> = {
  [base.id]: 'https://safe-transaction-base.safe.global',
  [baseSepolia.id]: 'https://safe-transaction-base-sepolia.safe.global',
  [mainnet.id]: 'https://safe-transaction-mainnet.safe.global',
  [sepolia.id]: 'https://safe-transaction-sepolia.safe.global',
  [polygon.id]: 'https://safe-transaction-polygon.safe.global',
  [optimism.id]: 'https://safe-transaction-optimism.safe.global',
  [arbitrum.id]: 'https://safe-transaction-arbitrum.safe.global',
};

// Helper to reliably parse chain ID
export const getSafeChainId = (chainIdInput: string | number | undefined): number => {
  // Return -1 if undefined to differentiate between "Default Chain" and "Unknown/Initializing"
  if (chainIdInput === undefined || chainIdInput === null || chainIdInput === '') return -1;
  
  const str = chainIdInput.toString();
  if (str.startsWith('eip155:')) {
    return Number(str.split(':')[1]);
  }
  return Number(str);
};

// Helper to get reliable RPC URL using Alchemy
export const getRpcUrl = (chainId: number): string | undefined => {
  const apiKey = ALCHEMY_API_KEY;
  switch (chainId) {
    case base.id: return `https://base-mainnet.g.alchemy.com/v2/${apiKey}`;
    case baseSepolia.id: return `https://base-sepolia.g.alchemy.com/v2/${apiKey}`;
    case mainnet.id: return `https://eth-mainnet.g.alchemy.com/v2/${apiKey}`;
    case sepolia.id: return `https://eth-sepolia.g.alchemy.com/v2/${apiKey}`;
    case polygon.id: return `https://polygon-mainnet.g.alchemy.com/v2/${apiKey}`;
    case polygonAmoy.id: return `https://polygon-amoy.g.alchemy.com/v2/${apiKey}`;
    case optimism.id: return `https://opt-mainnet.g.alchemy.com/v2/${apiKey}`;
    case optimismSepolia.id: return `https://opt-sepolia.g.alchemy.com/v2/${apiKey}`;
    case arbitrum.id: return `https://arb-mainnet.g.alchemy.com/v2/${apiKey}`;
    case arbitrumSepolia.id: return `https://arb-sepolia.g.alchemy.com/v2/${apiKey}`;
    default: return undefined; // Will fall back to public RPC if undefined
  }
};

// Helper to map chain ID to logo
export const CHAIN_LOGOS: Record<number, string> = {
  [mainnet.id]: 'https://cryptologos.cc/logos/ethereum-eth-logo.png',
  [polygon.id]: 'https://cryptologos.cc/logos/polygon-matic-logo.png',
  [optimism.id]: 'https://cryptologos.cc/logos/optimism-ethereum-op-logo.png',
  [arbitrum.id]: 'https://cryptologos.cc/logos/arbitrum-arb-logo.png',
  [base.id]: 'https://avatars.githubusercontent.com/u/108554348?s=200&v=4',
  
  [sepolia.id]: 'https://cryptologos.cc/logos/ethereum-eth-logo.png',
  [polygonAmoy.id]: 'https://cryptologos.cc/logos/polygon-matic-logo.png',
  [optimismSepolia.id]: 'https://cryptologos.cc/logos/optimism-ethereum-op-logo.png',
  [arbitrumSepolia.id]: 'https://cryptologos.cc/logos/arbitrum-arb-logo.png',
  [baseSepolia.id]: 'https://avatars.githubusercontent.com/u/108554348?s=200&v=4',
};

// --- Smart Contract Addresses for Whitelisted Tokens ---
// Format: [ChainID]: { [Symbol]: Address }
export const TOKEN_CONTRACTS: Record<number, Record<string, string>> = {
  // Base Mainnet
  [base.id]: {
    'USDC': '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
    'DAI': '0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb',
  },
  // Base Sepolia (Testnet) - Using mocks or testnet versions
  [baseSepolia.id]: {
    'USDC': '0x036CbD53842c5426634e7929541eC2318f3dCF7e', // Example Testnet USDC
    'DAI': '0x0000000000000000000000000000000000000000', // Placeholder
  },
  // Ethereum Mainnet
  [mainnet.id]: {
    'USDC': '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
    'DAI': '0x6B175474E89094C44Da98b954EedeAC495271d0F',
  },
  // Ethereum Sepolia
  [sepolia.id]: {
    'USDC': '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', // USDC faucet address
    'DAI': '0x0000000000000000000000000000000000000000',
  }
};

export const WHITELISTED_TOKENS: Token[] = [
  {
    id: 'native',
    symbol: 'ETH', // Will change display based on network (e.g., MATIC on Polygon)
    name: 'Gas Token',
    logo: 'https://cryptologos.cc/logos/ethereum-eth-logo.png',
    balance: 0.00, // This should ideally be fetched from RPC
    price: 2959.33,
    change24h: 1.11,
    isWhitelisted: true,
    color: '#627EEA'
  },
  {
    id: 'usdc',
    symbol: 'USDC',
    name: 'USD Coin',
    logo: 'https://cryptologos.cc/logos/usd-coin-usdc-logo.png',
    balance: 2.00,
    price: 0.9996,
    change24h: -0.02,
    isWhitelisted: true,
    color: '#2775CA'
  },
  {
    id: 'dai',
    symbol: 'DAI',
    name: 'Dai Stablecoin',
    logo: 'https://cryptologos.cc/logos/multi-collateral-dai-dai-logo.png',
    balance: 0.00,
    price: 1.00,
    change24h: 0.01,
    isWhitelisted: true,
    color: '#F5AC37'
  }
];

export const MOCK_HISTORY: Transaction[] = [
  { id: '1', type: 'receive', amount: 0.5, symbol: 'USDC', address: '0xc52d...7e87', date: '2025-04-10T11:26:00', status: 'success' },
  { id: '2', type: 'send', amount: 1.0, symbol: 'USDC', address: '0xc52d...7e87', date: '2025-04-10T11:23:00', status: 'success' },
];

export const TRANSLATIONS = {
  totalBalance: 'សមតុល្យសរុប', 
  send: 'ផ្ញើ', 
  receive: 'ទទួល', 
  scan: 'ស្កេន', 
  myWallet: 'កាបូបរបស់ខ្ញុំ', 
  transactions: 'ប្រតិបត្តិការថ្មីៗ', 
  history: 'ប្រវត្តិប្រតិបត្តិការ', 
  all: 'ទាំងអស់', 
  sent: 'បានផ្ញើ', 
  received: 'បានទទួល', 
  profile: 'គណនី', 
  settings: 'ការកំណត់', 
  personalInfo: 'ព័ត៌មានផ្ទាល់ខ្លួន', 
  language: 'ភាសា', 
  currency: 'រូបិយប័ណ្ណ', 
  network: 'បណ្តាញ', 
  security: 'សុវត្ថិភាព', 
  logout: 'ចាកចេញ', 
  home: 'ដើម', 
  welcome: 'សូមស្វាគមន៍',
  connectWallet: 'ភ្ជាប់កាបូប',
  continueWith: 'បន្តជាមួយ',
  appTagline: 'កាបូបទ្រព្យឌីជីថល', 
  enterEmail: 'បញ្ចូលអ៊ីមែល', 
  loginWithEmail: 'ចូលដោយប្រើអ៊ីមែល', 
  enterCode: 'បញ្ចូលលេខកូដ', 
  verify: 'ផ្ទៀងផ្ទាត់', 
  codeSentTo: 'លេខកូដបានផ្ញើទៅកាន់', 
  resend: 'ផ្ញើម្ដងទៀត', 
  sending: 'កំពុងផ្ញើ...', 
  verifying: 'កំពុងផ្ទៀងផ្ទាត់...', 
  invalidEmail: 'អ៊ីមែលមិនត្រឹមត្រូវ', 
  testnetMode: 'Testnet', 
  switchNetwork: 'ប្តូរបណ្តាញ', 
  selectNetwork: 'ជ្រើសរើសបណ្តាញ', 
  amount: 'ចំនួន', 
  recipientAddress: 'អាសយដ្ឋានអ្នកទទួល', 
  gasFee: 'ថ្លៃសេវា (Gas)', 
  confirm: 'បញ្ជាក់', 
  cancel: 'បោះបង់', 
  success: 'ជោគជ័យ', 
  failed: 'បរាជ័យ', 
  estimatedGas: 'ប៉ាន់ស្មានថ្លៃសេវា', 
  copy: 'ចម្លង',
  copied: 'បានចម្លង',
  share: 'ចែករំលែក',
  vaults: 'កាបូបពហុហត្ថលេខា',
  createVault: 'បង្កើតកាបូបពហុម្ចាស់ថ្មី',
  vaultName: 'ឈ្មោះកាបូបពហុម្ចាស់',
  owners: 'ម្ចាស់',
  threshold: 'ចំនួនហត្ថលេខា',
  create: 'បង្កើត',
  pendingTxs: 'ប្រតិបត្តិការរង់ចាំ',
  sign: 'ចុះហត្ថលេខា',
  execute: 'អនុវត្ត',
  needsSignature: 'ត្រូវការហត្ថលេខា',
};