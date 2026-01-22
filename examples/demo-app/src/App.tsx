import { useMemo, useCallback, useState } from 'react'
import { ConnectionProvider, WalletProvider, useConnection, useWallet } from '@solana/wallet-adapter-react'
import { WalletModalProvider, WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import { clusterApiUrl } from '@solana/web3.js'
import type { WalletError } from '@solana/wallet-adapter-base'

import {
  CredentialProvider,
  CredentialModal,
  CredentialGate,
  CredentialButton,
  CredentialBadge,
  CredentialDashboard,
  CredentialType,
  useCredential,
} from '@credential-id/react'
import '@credential-id/react/styles.css'
import '@solana/wallet-adapter-react-ui/styles.css'
import './App.css'
import { KYCForm } from './KYCForm'

// Configuration from environment
// Use relative path for API when running behind nginx proxy on HTTPS
const CONFIG = {
  network: (import.meta.env.VITE_SOLANA_NETWORK || 'devnet') as 'devnet' | 'mainnet-beta',
  programId: import.meta.env.VITE_PROGRAM_ID || 'FaJ4XGCLeu7eZiMjBEkANko3TRhpjns3cv6R1vZK94Wt',
  apiEndpoint: import.meta.env.VITE_API_ENDPOINT || '',  // Empty means same origin (relative /api/)
}

// Icons
const ShieldIcon = () => (
  <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
    <path
      d="M20 4L6 10v8c0 9.5 6.5 18 14 20 7.5-2 14-10.5 14-20v-8L20 4z"
      stroke="currentColor"
      strokeWidth="2"
      fill="none"
    />
    <path
      d="M14 20l4 4 8-8"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const ChainIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" strokeLinecap="round" />
    <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" strokeLinecap="round" />
  </svg>
)

const LockIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0110 0v4" />
  </svg>
)

const CheckCircleIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10" />
    <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const GlobeIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10" />
    <path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
  </svg>
)

const CodeIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="16,18 22,12 16,6" strokeLinecap="round" strokeLinejoin="round" />
    <polyline points="8,6 2,12 8,18" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

function Header() {
  return (
    <header className="header">
      <div className="header-content">
        <a href="/" className="logo">
          <div className="logo-icon">
            <ShieldIcon />
          </div>
          <div className="logo-text">
            <span className="logo-name">Credential ID</span>
            <span className="logo-badge">Devnet</span>
          </div>
        </a>
        <nav className="nav">
          <a href="#features" className="nav-link">Features</a>
          <a href="#credentials" className="nav-link">Credentials</a>
          <a href="#demo" className="nav-link">Demo</a>
          <a href="#integration" className="nav-link">Integration</a>
        </nav>
        <div className="header-actions">
          <CredentialBadge showType compact />
          <WalletMultiButton />
        </div>
      </div>
    </header>
  )
}

function Hero() {
  const { state, getCredentialDID } = useCredential()
  const did = getCredentialDID()

  return (
    <section className="hero">
      <div className="hero-content">
        <div className="hero-badge">
          <ChainIcon />
          <span>Built on Solana</span>
        </div>
        <h1 className="hero-title">
          Decentralized Identity
          <br />
          <span className="gradient-text">Verification Protocol</span>
        </h1>
        <p className="hero-description">
          W3C DID-compliant verifiable credentials for Web3 applications.
          Secure, private, and fully on-chain identity verification.
        </p>
        <div className="hero-actions">
          <CredentialButton variant="primary" showStatus />
          <a href="#demo" className="btn btn-secondary">
            View Demo
          </a>
        </div>
        {did && (
          <div className="hero-did">
            <span className="did-label">Your DID</span>
            <code className="did-value">{did}</code>
          </div>
        )}
      </div>
      <div className="hero-visual">
        <div className="credential-preview">
          <div className="credential-card">
            <div className="credential-header">
              <ShieldIcon />
              <span>Verifiable Credential</span>
            </div>
            <div className="credential-body">
              <div className="credential-field">
                <span className="field-label">Type</span>
                <span className="field-value">KYC Basic</span>
              </div>
              <div className="credential-field">
                <span className="field-label">Status</span>
                <span className={`field-value status ${state.isVerified ? 'active' : 'pending'}`}>
                  {state.isVerified ? 'Active' : 'Not Verified'}
                </span>
              </div>
              <div className="credential-field">
                <span className="field-label">Network</span>
                <span className="field-value">Solana Devnet</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Features() {
  const features = [
    {
      icon: <LockIcon />,
      title: 'Privacy Preserving',
      description: 'Your personal data stays off-chain. Only cryptographic proofs are stored on Solana.',
    },
    {
      icon: <CheckCircleIcon />,
      title: 'W3C DID Compliant',
      description: 'Full support for did:sol method and Verifiable Credentials standard.',
    },
    {
      icon: <ChainIcon />,
      title: 'On-Chain Verification',
      description: 'Credentials verified directly on Solana blockchain in milliseconds.',
    },
    {
      icon: <GlobeIcon />,
      title: 'Cross-Platform',
      description: 'Use your credential across multiple dApps and marketplaces.',
    },
  ]

  return (
    <section id="features" className="features">
      <div className="section-header">
        <h2 className="section-title">Why Credential ID?</h2>
        <p className="section-description">
          A complete identity verification solution designed for the decentralized web.
        </p>
      </div>
      <div className="features-grid">
        {features.map((feature, index) => (
          <div key={index} className="feature-card">
            <div className="feature-icon">{feature.icon}</div>
            <h3 className="feature-title">{feature.title}</h3>
            <p className="feature-description">{feature.description}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function MyCredentials() {
  const [showCreateForm, setShowCreateForm] = useState(false)
  const { wallet, fetchCredential } = useCredential()

  return (
    <section id="credentials" className="credentials-section">
      <div className="section-header">
        <h2 className="section-title">My Credentials</h2>
        <p className="section-description">
          View and manage your verifiable credentials in one place.
        </p>
      </div>

      {/* Create Credential Button */}
      {wallet?.publicKey && !showCreateForm && (
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateForm(true)}
          >
            + Create New Credential
          </button>
        </div>
      )}

      {/* KYC Form Modal */}
      {showCreateForm && (
        <div className="create-credential-modal-overlay" onClick={() => setShowCreateForm(false)}>
          <div className="create-credential-modal" onClick={(e) => e.stopPropagation()}>
            <KYCForm
              onSuccess={() => {
                setShowCreateForm(false)
                fetchCredential()
              }}
              onCancel={() => setShowCreateForm(false)}
            />
          </div>
        </div>
      )}

      <div className="dashboard-container">
        <CredentialDashboard
          title="Credential Dashboard"
          description="Your verifiable credentials on Solana blockchain"
          layout="full"
          showAddButton
        />
      </div>
    </section>
  )
}

function ProtectedDemo() {
  const { state } = useCredential()

  return (
    <section id="demo" className="demo-section">
      <div className="section-header">
        <h2 className="section-title">Protected Content Demo</h2>
        <p className="section-description">
          See how CredentialGate protects content that requires verification.
        </p>
      </div>
      <div className="demo-container">
        <CredentialGate
          requiredType={CredentialType.KycBasic}
          fallback={
            <div className="demo-locked">
              <div className="demo-locked-icon">
                <LockIcon />
              </div>
              <h3>Verification Required</h3>
              <p>Complete KYC verification to access premium investment opportunities.</p>
              <CredentialButton variant="primary" label="Start Verification" />
            </div>
          }
        >
          <div className="demo-unlocked">
            <div className="demo-unlocked-header">
              <CheckCircleIcon />
              <span>Access Granted</span>
            </div>
            <h3>Welcome, Verified Investor</h3>
            <p>You now have access to exclusive investment opportunities.</p>
            <div className="investment-cards">
              <div className="investment-card">
                <div className="investment-header">
                  <span className="investment-name">Luxury Apartment - São Paulo</span>
                  <span className="investment-badge">New</span>
                </div>
                <div className="investment-details">
                  <div className="investment-stat">
                    <span className="stat-label">Token Price</span>
                    <span className="stat-value">$100 USDC</span>
                  </div>
                  <div className="investment-stat">
                    <span className="stat-label">Expected APY</span>
                    <span className="stat-value highlight">12%</span>
                  </div>
                </div>
                <button className="btn btn-primary btn-full">Invest Now</button>
              </div>
              <div className="investment-card">
                <div className="investment-header">
                  <span className="investment-name">Commercial Plaza - Miami</span>
                  <span className="investment-badge">Popular</span>
                </div>
                <div className="investment-details">
                  <div className="investment-stat">
                    <span className="stat-label">Token Price</span>
                    <span className="stat-value">$250 USDC</span>
                  </div>
                  <div className="investment-stat">
                    <span className="stat-label">Expected APY</span>
                    <span className="stat-value highlight">8.5%</span>
                  </div>
                </div>
                <button className="btn btn-primary btn-full">Invest Now</button>
              </div>
            </div>
            <div className="credential-info-box">
              <h4>Your Credential</h4>
              <div className="info-row">
                <span>Status</span>
                <span className="status active">{state.credential?.status}</span>
              </div>
              <div className="info-row">
                <span>Type</span>
                <span>{state.credential?.credentialType}</span>
              </div>
              <div className="info-row">
                <span>Expires</span>
                <span>
                  {state.credential?.expiresAt
                    ? new Date(Number(state.credential.expiresAt) * 1000).toLocaleDateString()
                    : 'Never'}
                </span>
              </div>
            </div>
          </div>
        </CredentialGate>
      </div>
    </section>
  )
}

function Integration() {
  const code = `import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import {
  CredentialProvider,
  CredentialModal,
  CredentialGate,
  CredentialType
} from '@credential-id/react'
import '@credential-id/react/styles.css'

function CredentialWrapper({ children }) {
  const { connection } = useConnection()
  const wallet = useWallet()

  return (
    <CredentialProvider
      config={{
        network: 'devnet',
        programId: '${CONFIG.programId}',
        apiEndpoint: '${CONFIG.apiEndpoint}',
        requiredCredentialType: CredentialType.KycBasic,
      }}
      wallet={wallet}
      connection={connection}
    >
      {children}
      <CredentialModal />
    </CredentialProvider>
  )
}`

  return (
    <section id="integration" className="integration">
      <div className="section-header">
        <h2 className="section-title">Easy Integration</h2>
        <p className="section-description">
          Add identity verification to your dApp in minutes with our React SDK.
        </p>
      </div>
      <div className="code-container">
        <div className="code-header">
          <CodeIcon />
          <span>Quick Start</span>
        </div>
        <pre className="code-block">
          <code>{code}</code>
        </pre>
      </div>
      <div className="integration-cta">
        <a href="https://github.com/credential-id" className="btn btn-secondary" target="_blank" rel="noopener noreferrer">
          View Documentation
        </a>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-brand">
          <div className="logo">
            <div className="logo-icon small">
              <ShieldIcon />
            </div>
            <span className="logo-name">Credential ID</span>
          </div>
          <p className="footer-tagline">Decentralized identity for the new web.</p>
        </div>
        <div className="footer-links">
          <div className="footer-column">
            <h4>Protocol</h4>
            <a href="#">Documentation</a>
            <a href="#">GitHub</a>
            <a href="#">NPM Package</a>
          </div>
          <div className="footer-column">
            <h4>Network</h4>
            <a href="#">Program: {CONFIG.programId.slice(0, 8)}...</a>
            <a href="#">Network: {CONFIG.network}</a>
            <a href="#">API: {CONFIG.apiEndpoint}</a>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <p>Powered by Credential ID Protocol on Solana</p>
      </div>
    </footer>
  )
}

function AppContent() {
  return (
    <div className="app">
      <Header />
      <main className="main">
        <Hero />
        <Features />
        <MyCredentials />
        <ProtectedDemo />
        <Integration />
      </main>
      <Footer />
      <CredentialModal />
    </div>
  )
}

// Wrapper component that passes wallet and connection to CredentialProvider
function CredentialWrapper({ children }: { children: React.ReactNode }) {
  const { connection } = useConnection()
  const wallet = useWallet()

  return (
    <CredentialProvider
      config={{
        network: CONFIG.network,
        programId: CONFIG.programId,
        apiEndpoint: CONFIG.apiEndpoint,
        requiredCredentialType: CredentialType.KycBasic,
        theme: 'dark',
        branding: {
          companyName: 'Credential ID',
          primaryColor: '#6366f1',
        },
        onSuccess: (credential) => {
          console.log('Credential verified:', credential)
        },
        onError: (error) => {
          console.error('Credential error:', error)
        },
      }}
      wallet={wallet}
      connection={connection}
    >
      {children}
    </CredentialProvider>
  )
}

function App() {
  const endpoint = useMemo(() => clusterApiUrl(CONFIG.network), [])

  // Empty array = use wallet-standard auto-detection
  const wallets = useMemo(() => [], [])

  const onError = useCallback((error: WalletError) => {
    console.error('Wallet error:', error.message)
  }, [])

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect={false} onError={onError}>
        <WalletModalProvider>
          <CredentialWrapper>
            <AppContent />
          </CredentialWrapper>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  )
}

export default App
