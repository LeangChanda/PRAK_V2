export type SupportedChain = 'Mainnet' | 'Polygon' | 'Optimism' | 'Arbitrum';

export interface Token {
  id: string;
  symbol: string;
  name: string;
  logo: string; // URL or icon component
  balance: number;
  price: number;
  change24h: number;
  isWhitelisted: boolean;
  color?: string;
}

export interface Transaction {
  id: string;
  type: 'send' | 'receive';
  amount: number;
  symbol: string;
  address: string;
  date: string; // ISO string
  status: 'pending' | 'success' | 'failed';
}

export interface UserProfile {
  name: string;
  email: string;
  avatar: string;
}

export type Tab = 'home' | 'history' | 'profile' | 'vaults';

export interface Vault {
  address: string;
  threshold: number;
  owners: string[];
  balance: string; // ETH
}

export interface VaultTransaction {
  safeTxHash: string;
  to: string;
  value: string;
  data: string | null;
  operation: number;
  gasToken: string;
  safeTxGas: number;
  baseGas: number;
  gasPrice: number;
  refundReceiver: string;
  nonce: number;
  executionDate: string | null;
  submissionDate: string;
  isExecuted: boolean;
  isSuccessful: boolean;
  confirmations: {
    owner: string;
    submissionDate: string;
    signature: string;
  }[];
  confirmationsRequired: number;
}