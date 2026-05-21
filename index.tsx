import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { PrivyProvider } from '@privy-io/react-auth';
import { PRIVY_APP_ID, PRIVY_CLIENT_ID, ALL_SUPPORTED_CHAINS, DEFAULT_CHAIN } from './constants';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <PrivyProvider
      appId={PRIVY_APP_ID}
      clientId={PRIVY_CLIENT_ID}
      config={{
        loginMethods: ['email'],
        appearance: {
          theme: 'light',
          accentColor: '#DC2626',
          logo: 'https://cdn-icons-png.flaticon.com/512/2953/2953363.png', 
          showWalletLoginFirst: false,
        },
        embeddedWallets: {
          createOnLogin: 'users-without-wallets',
        },
        supportedChains: ALL_SUPPORTED_CHAINS,
        defaultChain: DEFAULT_CHAIN,
      }}
    >
      <App />
    </PrivyProvider>
  </React.StrictMode>
);