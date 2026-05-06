'use client'

import { useEffect, useState, useCallback } from 'react'
import type { StatusResult } from '@/lib/checkBalances'

const POLL_INTERVAL_MS = 60_000

function StatusBadge({ status }: { status: 'ok' | 'alert' | 'error' }) {
  const styles: Record<string, React.CSSProperties> = {
    ok: { background: '#16a34a', color: '#fff' },
    alert: { background: '#dc2626', color: '#fff' },
    error: { background: '#d97706', color: '#fff' },
  }
  return (
    <span
      style={{
        padding: '2px 10px',
        borderRadius: 12,
        fontSize: 13,
        fontWeight: 600,
        letterSpacing: '0.03em',
        textTransform: 'uppercase',
        ...styles[status],
      }}
    >
      {status}
    </span>
  )
}

function CopyableAddress({ address, dim }: { address: string; dim?: boolean }) {
  const [copied, setCopied] = useState(false)

  const copy = useCallback(() => {
    navigator.clipboard.writeText(address).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }, [address])

  return (
    <div
      onClick={copy}
      title="Click to copy"
      style={{
        fontSize: 12,
        color: copied ? '#22d3ee' : dim ? '#475569' : '#64748b',
        fontFamily: 'monospace',
        wordBreak: 'break-all',
        cursor: 'pointer',
        transition: 'color 0.15s',
        marginTop: dim ? 3 : 0,
      }}
    >
      {address}
      <span style={{ marginLeft: 6, fontSize: 11, opacity: 0.7 }}>
        {copied ? 'copied!' : '⧉'}
      </span>
    </div>
  )
}

export default function Dashboard() {
  const [data, setData] = useState<StatusResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)

  async function fetchStatus() {
    try {
      const res = await fetch('/api/status')
      const json: StatusResult = await res.json()
      setData(json)
      setFetchError(null)
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStatus()
    const interval = setInterval(fetchStatus, POLL_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [])

  const containerStyle: React.CSSProperties = {
    maxWidth: 720,
    margin: '0 auto',
    padding: '48px 24px',
  }

  const cardStyle: React.CSSProperties = {
    background: '#1e2130',
    border: '1px solid #2d3148',
    borderRadius: 12,
    padding: '20px 24px',
    marginBottom: 16,
  }

  return (
    <div style={containerStyle}>
      <div style={{ marginBottom: 40 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 6 }}>
          Autonomys Balance Monitor
        </h1>
        <p style={{ color: '#94a3b8', fontSize: 14 }}>
          Mainnet &middot; refreshes every 60s
        </p>
      </div>

      {loading && (
        <div style={{ color: '#94a3b8', fontSize: 15 }}>Checking balances&hellip;</div>
      )}

      {fetchError && (
        <div style={{ ...cardStyle, borderColor: '#7f1d1d', background: '#1c1011' }}>
          <strong style={{ color: '#f87171' }}>Failed to fetch status</strong>
          <p style={{ color: '#94a3b8', fontSize: 13, marginTop: 6 }}>{fetchError}</p>
        </div>
      )}

      {data && (
        <>
          <div style={{ ...cardStyle, marginBottom: 32, display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 4 }}>Overall Status</div>
              <StatusBadge status={data.status} />
            </div>
            {(() => {
              const { total, autoDriveTotal, nonAutoDriveTotal } = data.totals
              const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })
              const totalItem = (label: string, value: number) => (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{label}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, marginTop: 2 }}>
                    {fmt(value)}
                    <span style={{ fontSize: 11, color: '#64748b', marginLeft: 4 }}>AI3</span>
                  </div>
                </div>
              )
              return (
                <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
                  {totalItem('Total', total)}
                  <div style={{ width: 1, height: 32, background: '#2d3148' }} />
                  {totalItem('Non-Auto Drive', nonAutoDriveTotal)}
                  {totalItem('Auto Drive', autoDriveTotal)}
                </div>
              )
            })()}
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, color: '#64748b' }}>Last checked</div>
              <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 2 }}>
                {new Date(data.checkedAt).toLocaleTimeString()}
              </div>
            </div>
          </div>

          {data.accounts.map((account) => (
            <div key={account.address} style={cardStyle}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600 }}>{account.name}</span>
                    {account.isAutoDrive && (
                      <span style={{
                        fontSize: 12,
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 10,
                        background: '#4f46e5',
                        color: '#fff',
                        letterSpacing: '0.03em',
                        whiteSpace: 'nowrap',
                      }}>
                        Auto Drive #{String(account.autoDriveSubsidyId).padStart(2, '0')}
                      </span>
                    )}
                  </div>
                  {account.note && (
                    <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 4 }}>{account.note}</div>
                  )}
                  <CopyableAddress address={account.mainnetAddress} />
                  <CopyableAddress address={account.address} dim />
                  <a
                    href={`https://autonomys.subscan.io/account/${account.mainnetAddress}?tab=balance_history&chart_tab=time`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-block',
                      marginTop: 8,
                      fontSize: 12,
                      color: '#6366f1',
                      textDecoration: 'none',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                    onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
                  >
                    View Balance History ↗
                  </a>
                  {account.error && (
                    <div style={{ fontSize: 12, color: '#f87171', marginTop: 6 }}>{account.error}</div>
                  )}
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <StatusBadge status={account.status} />
                  <div style={{ fontSize: 18, fontWeight: 700, marginTop: 8 }}>
                    {account.freeBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    <span style={{ fontSize: 12, color: '#64748b', marginLeft: 4 }}>AI3</span>
                  </div>
                  {account.isAutoDrive && (
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                      threshold: {data.subsidyThreshold.toLocaleString()} AI3
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  )
}
