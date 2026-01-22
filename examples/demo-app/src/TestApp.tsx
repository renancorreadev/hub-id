// Minimal test app - no custom SDK, just wallet adapter
import { useMemo, useCallback } from 'react'
import { ConnectionProvider, WalletProvider, useWallet } from '@solana/wallet-adapter-react'
import { WalletModalProvider, WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import { clusterApiUrl } from '@solana/web3.js'
import '@solana/wallet-adapter-react-ui/styles.css'

function WalletStatus() {
  const { connected, publicKey, connecting } = useWallet()

  return (
    <div style={{ padding: '20px', textAlign: 'center' }}>
      <h1>Minimal Wallet Test</h1>
      <p>Connected: {connected ? 'Yes' : 'No'}</p>
      <p>Connecting: {connecting ? 'Yes' : 'No'}</p>
      <p>Public Key: {publicKey?.toString() || 'None'}</p>
      <WalletMultiButton />
    </div>
  )
}

export default function TestApp() {
  const endpoint = useMemo(() => clusterApiUrl('devnet'), [])

  // Empty wallets array = use only wallet-standard auto-detection
  const wallets = useMemo(() => [], [])

  const onError = useCallback((error: any) => {
    console.error('Wallet error:', error)
  }, [])

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect={false} onError={onError}>
        <WalletModalProvider>
          <WalletStatus />
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  )
}
