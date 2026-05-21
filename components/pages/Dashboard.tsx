'use client'

import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { usePortfolio } from '@/hooks/usePortfolio'

interface DashboardProps {
  navigate: (page: 'home' | 'login' | 'signup' | 'dashboard' | 'trade' | 'kyc' | 'deposit' | 'withdraw') => void
}

export default function Dashboard({ navigate }: DashboardProps) {
  const { user, logout } = useAuth()
  const { balance, cryptoHoldings, transactions } = usePortfolio()

  const [bannerDismissed, setBannerDismissed] = useState(false)

  const kycCompleted = typeof window !== 'undefined' && localStorage.getItem('kyc_completed') === 'true'
  const kycSkipped = typeof window !== 'undefined' && localStorage.getItem('kyc_skipped') === 'true'
  const showKycBanner = !kycCompleted && kycSkipped && !bannerDismissed

  const handleLogout = () => {
    logout()
    navigate('home')
  }

  const CRYPTO_META: Record<string, { color: string; icon: string; price: number }> = {
    BTC: { color: '#f7931a', icon: '₿', price: 76500 },
    ETH: { color: '#627eea', icon: 'Ξ', price: 2200 },
    SOL: { color: '#9945ff', icon: '◎', price: 180 },
    USDT: { color: '#26a17b', icon: '₮', price: 1 },
  }

  const hasAnyHoldings = cryptoHoldings && Object.values(cryptoHoldings).some(v => v > 0)

  if (!user) return null

  return (
    <>
      <style>{`
        .dashboard-grid {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 24px;
          margin-top: 30px;
        }
        @media (max-width: 900px) {
          .dashboard-grid { grid-template-columns: 1fr; }
        }
        .card {
          background: var(--bg-surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          padding: 28px;
        }
        @media (max-width: 480px) {
          .card { padding: 18px; }
        }
        .balance-big {
          font-size: clamp(2rem, 8vw, 4.5rem);
          font-weight: 800;
          font-family: var(--font-mono);
          letter-spacing: -2px;
        }
        .dash-header-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 40px;
          flex-wrap: wrap;
          gap: 16px;
        }
        .dash-action-buttons {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }
        @media (max-width: 480px) {
          .dash-action-buttons { gap: 8px; }
          .dash-action-buttons button { font-size: 13px !important; padding: 10px 14px !important; }
        }
        .portfolio-balance-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 20px;
        }
        .deposit-withdraw-buttons {
          display: flex;
          gap: 10px;
          flex-shrink: 0;
        }
        @media (max-width: 380px) {
          .deposit-withdraw-buttons { flex-direction: column; width: 100%; }
          .deposit-withdraw-buttons button { width: 100% !important; }
        }
        .cta-main {
          padding: 12px 24px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(135deg, var(--accent-cyan), var(--accent-green));
          color: var(--bg-base);
          font-family: var(--font-display);
          font-size: 14px;
          font-weight: 800;
          cursor: pointer;
          text-decoration: none;
          display: inline-block;
          transition: transform .15s, box-shadow .2s;
        }
        .cta-main:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 32px rgba(0,212,255,0.35);
        }
      `}</style>

      <div style={{ padding: 'clamp(80px, 12vw, 100px) clamp(16px, 4vw, 40px) 40px', maxWidth: 1280, margin: '0 auto' }}>

        {/* KYC Reminder Banner */}
        {showKycBanner && (
          <div style={{
            marginBottom: 28,
            padding: '16px 20px',
            background: 'rgba(251,188,5,0.08)',
            border: '1px solid rgba(251,188,5,0.35)',
            borderRadius: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            flexWrap: 'wrap',
          }}>
            <span style={{ fontSize: 22 }}>⚠️</span>
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: '#fbbf24', marginBottom: 2 }}>
                Identity verification required to trade
              </div>
              <div style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.5 }}>
                You&apos;re in read-only mode. Complete KYC to deposit funds, buy, sell, and trade crypto.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <button
                onClick={() => navigate('kyc')}
                style={{
                  padding: '9px 20px',
                  background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
                  color: '#000',
                  border: 'none',
                  borderRadius: 8,
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                Complete KYC →
              </button>
              <button
                onClick={() => setBannerDismissed(true)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#64748b',
                  fontSize: 18,
                  cursor: 'pointer',
                  lineHeight: 1,
                  padding: '4px 6px',
                }}
                title="Dismiss"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="dash-header-row">
          <div>
            <h1 style={{ fontSize: 'clamp(22px, 4vw, 42px)', margin: 0 }}>
              Welcome back, {user.name?.split(' ')[0] || 'Trader'}
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 8, fontSize: 'clamp(13px, 2vw, 15px)' }}>
              {user.email}
            </p>
          </div>

          <div className="dash-action-buttons">
            <button
              onClick={() => kycCompleted ? navigate('trade') : navigate('kyc')}
              className="cta-main"
              title={kycCompleted ? '' : 'Complete KYC to start trading'}
              style={kycCompleted ? {} : { opacity: 0.55, cursor: 'not-allowed', filter: 'grayscale(0.4)' }}
            >
              {kycCompleted ? 'Start Trading' : '🔒 Verify to Trade'}
            </button>
            <button
              onClick={handleLogout}
              style={{ padding: '12px 20px', background: 'transparent', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text-primary)', cursor: 'pointer', fontSize: 14 }}
            >
              Logout
            </button>
          </div>
        </div>

        {/* Portfolio Balance */}
        <div className="card" style={{ marginBottom: 30 }}>
          <div className="portfolio-balance-row">
            <div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase' }}>
                Portfolio Value
              </div>
              <div className="balance-big" style={{ color: balance > 0 ? 'var(--accent-cyan)' : '#666' }}>
                ${balance.toLocaleString()}
              </div>
            </div>

            <div className="deposit-withdraw-buttons">
              <button
                onClick={() => navigate('withdraw')}
                style={{
                  padding: '12px 22px',
                  background: 'transparent',
                  color: '#f7931a',
                  border: '1px solid rgba(247,147,26,0.4)',
                  borderRadius: 999,
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: 14,
                }}
              >
                Withdraw
              </button>
              <button
                onClick={() => navigate('deposit')}
                style={{
                  padding: '12px 22px',
                  background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-green))',
                  color: '#000',
                  border: 'none',
                  borderRadius: 999,
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: 14,
                }}
              >
                + Deposit
              </button>
            </div>
          </div>

          {balance === 0 && (
            <div style={{
              marginTop: 20,
              padding: 20,
              background: 'rgba(245,166,35,0.1)',
              border: '1px solid rgba(245,166,35,0.3)',
              borderRadius: 'var(--radius-md)'
            }}>
              <strong>Your portfolio is currently empty.</strong><br />
              Make your first deposit to start trading and earning.
            </div>
          )}
        </div>

        <div className="dashboard-grid">
          {/* Assets */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ margin: 0 }}>Your Assets</h3>
              <button
                onClick={() => navigate('deposit')}
                style={{
                  padding: '7px 14px',
                  background: 'rgba(0,212,255,0.1)',
                  border: '1px solid rgba(0,212,255,0.25)',
                  borderRadius: 8,
                  color: 'var(--accent-cyan)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                + Deposit
              </button>
            </div>
            {!hasAnyHoldings ? (
              <div style={{ textAlign: 'center', padding: '50px 20px', color: 'var(--text-secondary)' }}>
                <div style={{ fontSize: 36, marginBottom: 12 }}>💼</div>
                <div style={{ fontWeight: 600, marginBottom: 8 }}>No assets yet</div>
                <div style={{ fontSize: 13, marginBottom: 20 }}>Deposit BTC, ETH, SOL or USDT to get started.</div>
                <button onClick={() => navigate('deposit')} style={{
                  padding: '10px 22px',
                  background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-green))',
                  color: '#000',
                  border: 'none',
                  borderRadius: 8,
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: 14,
                }}>
                  Make a Deposit →
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                {(Object.entries(cryptoHoldings) as [string, number][])
                  .filter(([, amt]) => amt > 0)
                  .map(([sym, amt]) => {
                    const meta = CRYPTO_META[sym]
                    const usdVal = amt * meta.price
                    return (
                      <div key={sym} style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '14px 0',
                        borderBottom: '1px solid var(--border)',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{
                            width: 36, height: 36, borderRadius: '50%',
                            background: `${meta.color}20`,
                            border: `1px solid ${meta.color}40`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 16, color: meta.color, fontWeight: 800,
                          }}>
                            {meta.icon}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 14 }}>{sym}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                              {amt % 1 === 0 ? amt.toLocaleString() : amt.toFixed(sym === 'USDT' ? 2 : 6)} {sym}
                            </div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                            ${usdVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            @ ${meta.price.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                <div style={{ textAlign: 'center', paddingTop: 16 }}>
                  <button onClick={() => navigate('trade')} style={{
                    padding: '10px 22px',
                    background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-green))',
                    color: '#000',
                    border: 'none',
                    borderRadius: 8,
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: 13,
                  }}>
                    Trade →
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="card">
            <h3 style={{ marginBottom: 20 }}>Recent Activity</h3>
            {transactions.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', padding: '40px 0', textAlign: 'center' }}>
                No transactions yet
              </p>
            ) : (
              transactions.slice(0, 6).map(tx => {
                const cryptoMeta = tx.crypto ? CRYPTO_META[tx.crypto] : null
                return (
                  <div key={tx.id} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '13px 0',
                    borderBottom: '1px solid var(--border)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {cryptoMeta && (
                        <div style={{
                          width: 30, height: 30, borderRadius: '50%',
                          background: `${cryptoMeta.color}20`,
                          border: `1px solid ${cryptoMeta.color}40`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 13, color: cryptoMeta.color, fontWeight: 800, flexShrink: 0,
                        }}>
                          {cryptoMeta.icon}
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>
                          {tx.type.charAt(0).toUpperCase() + tx.type.slice(1)}
                          {tx.crypto ? ` ${tx.crypto}` : ''}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {new Date(tx.date).toLocaleDateString()}
                          {tx.cryptoAmount ? ` · ${tx.cryptoAmount} ${tx.crypto}` : ''}
                        </div>
                      </div>
                    </div>
                    <div style={{
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 600,
                      fontSize: 14,
                      color: tx.type === 'deposit' ? 'var(--accent-green)' : 'var(--accent-red)',
                    }}>
                      {tx.type === 'deposit' ? '+' : '-'}${Number(tx.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{ marginTop: 40, textAlign: 'center' }}>
          <button onClick={() => navigate('trade')} style={{ 
            padding: '16px 48px', 
            fontSize: 18, 
            fontWeight: 700,
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            color: 'var(--text-primary)',
            cursor: 'pointer'
          }}>
            Go to Trading Terminal →
          </button>
        </div>
      </div>

    </>
  )
}
