import { useState, useMemo } from 'react'
import { type Credential, CredentialType, CredentialStatus } from '../types'
import { CredentialCard } from './CredentialCard'
import { clsx } from 'clsx'

interface CredentialListProps {
  credentials: Credential[]
  /** Loading state */
  loading?: boolean
  /** Error message */
  error?: string | null
  /** Empty state message */
  emptyMessage?: string
  /** Selected credential */
  selectedCredential?: Credential | null
  /** Credential selection handler */
  onSelectCredential?: (credential: Credential) => void
  /** Show filters */
  showFilters?: boolean
  /** Show search */
  showSearch?: boolean
  /** Card variant */
  cardVariant?: 'compact' | 'detailed'
  /** Action handlers */
  onRefresh?: (credential: Credential) => void
  onRevoke?: (credential: Credential) => void
  onDownload?: (credential: Credential) => void
  /** Custom class name */
  className?: string
}

type FilterType = 'all' | CredentialType
type FilterStatus = 'all' | CredentialStatus

const typeFilterOptions: { value: FilterType; label: string }[] = [
  { value: 'all', label: 'All Types' },
  { value: CredentialType.KycBasic, label: 'Basic KYC' },
  { value: CredentialType.KycFull, label: 'Full KYC' },
  { value: CredentialType.AccreditedInvestor, label: 'Accredited Investor' },
  { value: CredentialType.QualifiedPurchaser, label: 'Qualified Purchaser' },
  { value: CredentialType.BrazilianCpf, label: 'CPF' },
  { value: CredentialType.BrazilianCnpj, label: 'CNPJ' },
]

const statusFilterOptions: { value: FilterStatus; label: string }[] = [
  { value: 'all', label: 'All Status' },
  { value: CredentialStatus.Active, label: 'Active' },
  { value: CredentialStatus.Expired, label: 'Expired' },
  { value: CredentialStatus.Revoked, label: 'Revoked' },
  { value: CredentialStatus.Suspended, label: 'Suspended' },
]

export function CredentialList({
  credentials,
  loading = false,
  error = null,
  emptyMessage = 'No credentials found',
  selectedCredential,
  onSelectCredential,
  showFilters = true,
  showSearch = true,
  cardVariant = 'compact',
  onRefresh,
  onRevoke,
  onDownload,
  className,
}: CredentialListProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<FilterType>('all')
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'expiring'>('newest')

  const filteredCredentials = useMemo(() => {
    let result = [...credentials]

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(
        (cred) =>
          cred.did.toLowerCase().includes(query) ||
          cred.holder.toBase58().toLowerCase().includes(query) ||
          cred.issuer.toBase58().toLowerCase().includes(query)
      )
    }

    // Apply type filter
    if (typeFilter !== 'all') {
      result = result.filter((cred) => cred.credentialType === typeFilter)
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      result = result.filter((cred) => cred.status === statusFilter)
    }

    // Apply sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return b.issuedAt.toNumber() - a.issuedAt.toNumber()
        case 'oldest':
          return a.issuedAt.toNumber() - b.issuedAt.toNumber()
        case 'expiring':
          return a.expiresAt.toNumber() - b.expiresAt.toNumber()
        default:
          return 0
      }
    })

    return result
  }, [credentials, searchQuery, typeFilter, statusFilter, sortBy])

  const stats = useMemo(() => {
    return {
      total: credentials.length,
      active: credentials.filter((c) => c.status === CredentialStatus.Active).length,
      expired: credentials.filter((c) => c.status === CredentialStatus.Expired).length,
      revoked: credentials.filter((c) => c.status === CredentialStatus.Revoked).length,
    }
  }, [credentials])

  if (loading) {
    return (
      <div className={clsx('cid-credential-list', 'cid-credential-list--loading', className)}>
        <div className="cid-credential-list__skeleton">
          {[1, 2, 3].map((i) => (
            <div key={i} className="cid-credential-list__skeleton-item">
              <div className="cid-credential-list__skeleton-icon" />
              <div className="cid-credential-list__skeleton-content">
                <div className="cid-credential-list__skeleton-line" />
                <div className="cid-credential-list__skeleton-line cid-credential-list__skeleton-line--short" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={clsx('cid-credential-list', 'cid-credential-list--error', className)}>
        <div className="cid-credential-list__error">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="24" cy="24" r="20" />
            <path d="M24 16v8" />
            <circle cx="24" cy="32" r="1" fill="currentColor" />
          </svg>
          <h3>Error Loading Credentials</h3>
          <p>{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={clsx('cid-credential-list', className)}>
      {/* Stats Bar */}
      <div className="cid-credential-list__stats">
        <div className="cid-credential-list__stat">
          <span className="cid-credential-list__stat-value">{stats.total}</span>
          <span className="cid-credential-list__stat-label">Total</span>
        </div>
        <div className="cid-credential-list__stat cid-credential-list__stat--active">
          <span className="cid-credential-list__stat-value">{stats.active}</span>
          <span className="cid-credential-list__stat-label">Active</span>
        </div>
        <div className="cid-credential-list__stat cid-credential-list__stat--expired">
          <span className="cid-credential-list__stat-value">{stats.expired}</span>
          <span className="cid-credential-list__stat-label">Expired</span>
        </div>
        <div className="cid-credential-list__stat cid-credential-list__stat--revoked">
          <span className="cid-credential-list__stat-value">{stats.revoked}</span>
          <span className="cid-credential-list__stat-label">Revoked</span>
        </div>
      </div>

      {/* Filters */}
      {(showFilters || showSearch) && (
        <div className="cid-credential-list__filters">
          {showSearch && (
            <div className="cid-credential-list__search">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="7" cy="7" r="5" />
                <path d="M14 14l-3-3" />
              </svg>
              <input
                type="text"
                placeholder="Search by DID, holder, or issuer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="cid-credential-list__search-input"
              />
              {searchQuery && (
                <button
                  className="cid-credential-list__search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M10 4L4 10M4 4l6 6" />
                  </svg>
                </button>
              )}
            </div>
          )}

          {showFilters && (
            <div className="cid-credential-list__filter-row">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as FilterType)}
                className="cid-credential-list__select"
              >
                {typeFilterOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
                className="cid-credential-list__select"
              >
                {statusFilterOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'expiring')}
                className="cid-credential-list__select"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="expiring">Expiring Soon</option>
              </select>
            </div>
          )}
        </div>
      )}

      {/* Results Count */}
      {(searchQuery || typeFilter !== 'all' || statusFilter !== 'all') && (
        <div className="cid-credential-list__results">
          Showing {filteredCredentials.length} of {credentials.length} credentials
          {(searchQuery || typeFilter !== 'all' || statusFilter !== 'all') && (
            <button
              className="cid-credential-list__clear-filters"
              onClick={() => {
                setSearchQuery('')
                setTypeFilter('all')
                setStatusFilter('all')
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Credential Cards */}
      <div className="cid-credential-list__items">
        {filteredCredentials.length === 0 ? (
          <div className="cid-credential-list__empty">
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="8" y="16" width="48" height="32" rx="4" />
              <path d="M8 24h48" />
              <path d="M16 32h16" />
              <path d="M16 38h8" />
              <circle cx="44" cy="36" r="4" />
            </svg>
            <h3>{emptyMessage}</h3>
            <p>
              {searchQuery || typeFilter !== 'all' || statusFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'Get started by verifying your identity'}
            </p>
          </div>
        ) : (
          filteredCredentials.map((credential) => (
            <CredentialCard
              key={credential.did}
              credential={credential}
              variant={cardVariant}
              selected={selectedCredential?.did === credential.did}
              onClick={onSelectCredential ? () => onSelectCredential(credential) : undefined}
              showActions={cardVariant === 'detailed'}
              onRefresh={onRefresh ? () => onRefresh(credential) : undefined}
              onRevoke={onRevoke ? () => onRevoke(credential) : undefined}
              onDownload={onDownload ? () => onDownload(credential) : undefined}
            />
          ))
        )}
      </div>
    </div>
  )
}
