'use client'

import { useState, useEffect } from 'react'
import { usePortfolio } from '@/hooks/usePortfolio'
import { useAuth } from '@/hooks/useAuth'
import { useCoins } from '@/hooks/useCoins'

type CryptoSymbol = 'BTC' | 'ETH' | 'SOL' | 'USDT'

const CRYPTOS: {
  symbol: CryptoSymbol
  coinId: string
  name: string
  network: string
  address: string
  color: string
  icon: string
  warning: string
}[] = [
  {
    symbol: 'BTC',
    coinId: 'bitcoin',
    name: 'Bitcoin',
    network: 'Bitcoin Network',
    address: 'bc1q9ccum5jf5l5gpsvnze3nx29zz4zaljguvzq69z',
    color: '#f7931a',
    icon: '₿',
    warning: 'Only send BTC via the Bitcoin network. Sending other assets will result in permanent loss of funds.',
  },
  {
    symbol: 'ETH',
    coinId: 'ethereum',
    name: 'Ethereum',
    network: 'Ethereum (ERC-20)',
    address: '0x7bf9050572f99adc9ec72faf2a13160efe7b65fd',
    color: '#627eea',
    icon: 'Ξ',
    warning: 'Only send ETH on the Ethereum network. Do not send ERC-20 tokens other than ETH to this address.',
  },
  {
    symbol: 'SOL',
    coinId: 'solana',
    name: 'Solana',
    network: 'Solana Network',
    address: '8serwSZefVHvVLyDTbZ6EE8KdefuP7sTE4NZDfjmLbCL',
    color: '#9945ff',
    icon: '◎',
    warning: 'Only send SOL on the Solana network. Do not send from exchanges that require a memo/tag.',
  },
  {
    symbol: 'USDT',
    coinId: 'tether',
    name: 'Tether',
    network: 'TRON (TRC-20)',
    address: 'TPjbMwzdGbXgqPJWgXAr75bMSWWr7L4zut',
    color: '#26a17b',
    icon: '₮',
    warning: 'Only send USDT via the TRON (TRC-20) network. Do not send ERC-20 USDT — it will be lost.',
  },
]

type Page = 'home' | 'login' | 'signup' | 'dashboard' | 'trade' | 'kyc' | 'deposit' | 'withdraw'

interface DepositProps {
  navigate: (page: Page) => void
}

export default function Deposit({ navigate }: DepositProps) {
  const { user } = useAuth()
  const { balance, cryptoHoldings, depositCrypto } = usePortfolio()
  const { coins } = useCoins()

  const [selectedIdx, setSelectedIdx] = useState(0)
  const [amount, setAmount] = useState('')
  const [copied, setCopied] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [prevBalance, setPrevBalance] = useState(0)
  const [prevHolding, setPrevHolding] = useState(0)

  useEffect(() => {
    if (!user) navigate('login')
  }, [user])

  if (!user) return null

  const crypto = CRYPTOS[selectedIdx]

  // Use live price from CoinGecko if available, fall back to reasonable defaults
  const liveCoin = coins.find(c => c.id === crypto.coinId)
  const livePrice = liveCoin?.price ?? (
    crypto.symbol === 'BTC' ? 103000
    : crypto.symbol === 'ETH' ? 2200
    : crypto.symbol === 'SOL' ? 133
    : 1
  )

  const cryptoAmount = parseFloat(amount) || 0
  const usdValue = cryptoAmount * livePrice

  const handleTabChange = (i: number) => {
    setSelectedIdx(i)
    setAmount('')
    setCopied(false)
    setConfirmed(false)
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(crypto.address)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  const handleConfirm = () => {
    if (!cryptoAmount || cryptoAmount <= 0) return
    // Snapshot balances before update so we can show the diff on success
    setPrevBalance(balance)
    setPrevHolding(cryptoHoldings[crypto.symbol] ?? 0)
    depositCrypto(crypto.symbol, cryptoAmount, usdValue)
    setConfirmed(true)
    setTimeout(() => navigate('dashboard'), 3000)
  }

  const newBalance = prevBalance + usdValue
  const newHolding = prevHolding + cryptoAmount

  return (
    <div style={{
      minHeight: '100vh',
      background: '#070b14',
      color: 'white',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 16px',
    }}>
      <div style={{ width: '100%', maxWidth: 520 }}>

        {/* Top bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
          <button
            onClick={() => navigate('dashboard')}
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid #334155',
              borderRadius: 10,
              color: '#94a3b8',
              padding: '9px 16px',
              cursor: 'pointer',
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            ← Back
          </button>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 20 }}>
            <span style={{ color: '#f1f5f9' }}>369</span>
            <span style={{ background: 'linear-gradient(135deg, #00d4ff, #00e5a0)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>x</span>
            <span style={{ color: '#f1f5f9' }}>change</span>
          </div>
        </div>

        {/* Card */}
        <div style={{
          background: '#111827',
          border: '1px solid #1e2937',
          borderRadius: 18,
          overflow: 'hidden',
          position: 'relative',
        }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: 'linear-gradient(90deg, transparent, #00d4ff, #00e5a0, transparent)' }} />

          <div style={{ padding: '32px 32px 0' }}>
            <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 4 }}>Deposit Crypto</h1>
            <p style={{ color: '#64748b', fontSize: 14, marginBottom: 28 }}>
              Send crypto to your deposit address, enter the amount you sent, and confirm — your wallet updates instantly.
            </p>
          </div>

          {/* Crypto tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid #1e2937', padding: '0 32px' }}>
            {CRYPTOS.map((c, i) => (
              <button
                key={c.symbol}
                onClick={() => handleTabChange(i)}
                style={{
                  flex: 1,
                  padding: '12px 4px',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: selectedIdx === i ? `2px solid ${c.color}` : '2px solid transparent',
                  color: selectedIdx === i ? c.color : '#475569',
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                <span style={{ fontSize: 20 }}>{c.icon}</span>
                <span>{c.symbol}</span>
              </button>
            ))}
          </div>

          <div style={{ padding: '28px 32px 32px' }}>

            {/* Network badge + live price */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 8 }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
                background: `${crypto.color}18`,
                border: `1px solid ${crypto.color}40`,
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                color: crypto.color,
              }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: crypto.color, display: 'inline-block' }} />
                {crypto.network}
              </div>
              <div style={{ fontSize: 12, color: '#64748b' }}>
                Live rate:{' '}
                <span style={{ color: '#00e5a0', fontWeight: 700, fontFamily: 'monospace' }}>
                  1 {crypto.symbol} = ${livePrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* QR Code */}
            <div style={{
              background: '#fff',
              borderRadius: 14,
              padding: 16,
              display: 'flex',
              justifyContent: 'center',
              marginBottom: 16,
            }}>
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(crypto.address)}&bgcolor=ffffff&color=000000&margin=1`}
                alt={`${crypto.symbol} deposit QR code`}
                width={180}
                height={180}
                style={{ borderRadius: 6, display: 'block' }}
              />
            </div>

            {/* Address box */}
            <div style={{
              background: '#0f172a',
              border: '1px solid #334155',
              borderRadius: 10,
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginBottom: 12,
            }}>
              <div style={{
                flex: 1,
                fontFamily: 'monospace',
                fontSize: 13,
                color: '#cbd5e1',
                wordBreak: 'break-all',
                lineHeight: 1.6,
              }}>
                {crypto.address}
              </div>
              <button
                onClick={handleCopy}
                style={{
                  flexShrink: 0,
                  padding: '8px 14px',
                  background: copied ? 'rgba(0,229,160,0.15)' : 'rgba(0,212,255,0.12)',
                  border: `1px solid ${copied ? '#00e5a0' : '#00d4ff'}44`,
                  borderRadius: 8,
                  color: copied ? '#00e5a0' : '#00d4ff',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  whiteSpace: 'nowrap',
                }}
              >
                {copied ? '✓ Copied' : 'Copy'}
              </button>
            </div>

            {/* Warning */}
            <div style={{
              padding: '11px 14px',
              background: 'rgba(239,68,68,0.07)',
              border: '1px solid rgba(239,68,68,0.2)',
              borderRadius: 8,
              fontSize: 12,
              color: '#fca5a5',
              lineHeight: 1.6,
              marginBottom: 24,
            }}>
              ⚠️ {crypto.warning}
            </div>

            {/* Amount + confirm */}
            {!confirmed ? (
              <>
                <label style={{
                  display: 'block',
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#64748b',
                  marginBottom: 8,
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                }}>
                  I sent this amount
                </label>
                <div style={{ position: 'relative', marginBottom: 10 }}>
                  <input
                    type="number"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    placeholder="0.00"
                    min="0"
                    step="any"
                    style={{
                      width: '100%',
                      padding: '14px 72px 14px 16px',
                      background: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: 10,
                      color: 'white',
                      fontSize: 20,
                      fontFamily: 'monospace',
                      outline: 'none',
                      boxSizing: 'border-box',
                      transition: 'border-color 0.2s',
                    }}
                    onFocus={e => { e.target.style.borderColor = crypto.color }}
                    onBlur={e => { e.target.style.borderColor = '#334155' }}
                  />
                  <span style={{
                    position: 'absolute',
                    right: 16,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    fontWeight: 800,
                    fontSize: 14,
                    color: crypto.color,
                    pointerEvents: 'none',
                  }}>
                    {crypto.symbol}
                  </span>
                </div>

                {/* Live USD preview */}
                {cryptoAmount > 0 && (
                  <div style={{
                    padding: '12px 14px',
                    background: 'rgba(0,229,160,0.06)',
                    border: '1px solid rgba(0,229,160,0.2)',
                    borderRadius: 8,
                    marginBottom: 16,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontSize: 12, color: '#64748b' }}>You will receive</span>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#00e5a0', fontFamily: 'monospace' }}>
                        +{cryptoAmount} {crypto.symbol}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 12, color: '#64748b' }}>USD value added to wallet</span>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#00e5a0', fontFamily: 'monospace' }}>
                        +${usdValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                )}
                {!cryptoAmount && <div style={{ marginBottom: 16 }} />}

                <button
                  onClick={handleConfirm}
                  disabled={!cryptoAmount || cryptoAmount <= 0}
                  style={{
                    width: '100%',
                    padding: '15px',
                    background: cryptoAmount > 0
                      ? 'linear-gradient(135deg, #00d4ff, #00e5a0)'
                      : '#1e2937',
                    color: cryptoAmount > 0 ? '#000' : '#475569',
                    border: 'none',
                    borderRadius: 12,
                    fontWeight: 800,
                    fontSize: 15,
                    cursor: cryptoAmount > 0 ? 'pointer' : 'not-allowed',
                    transition: 'all 0.2s',
                  }}
                >
                  {cryptoAmount > 0
                    ? `Confirm Deposit — ${cryptoAmount} ${crypto.symbol} →`
                    : 'Enter the amount you sent'}
                </button>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <div style={{ fontSize: 52, marginBottom: 14 }}>✅</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#00e5a0', marginBottom: 16 }}>
                  Deposit Confirmed!
                </div>

                {/* Wallet update summary */}
                <div style={{
                  background: '#0f172a',
                  border: '1px solid #1e2937',
                  borderRadius: 12,
                  padding: '16px 20px',
                  marginBottom: 16,
                  textAlign: 'left',
                }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#475569', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12 }}>
                    Wallet Updated
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontSize: 13, color: '#94a3b8' }}>{crypto.symbol} Balance</span>
                    <span style={{ fontFamily: 'monospace', fontSize: 13 }}>
                      <span style={{ color: '#475569' }}>{prevHolding.toFixed(6)}</span>
                      <span style={{ color: '#64748b', margin: '0 6px' }}>→</span>
                      <span style={{ color: '#00e5a0', fontWeight: 700 }}>{newHolding.toFixed(6)}</span>
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 13, color: '#94a3b8' }}>USD Balance</span>
                    <span style={{ fontFamily: 'monospace', fontSize: 13 }}>
                      <span style={{ color: '#475569' }}>${prevBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                      <span style={{ color: '#64748b', margin: '0 6px' }}>→</span>
                      <span style={{ color: '#00e5a0', fontWeight: 700 }}>${newBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                    </span>
                  </div>
                </div>

                <div style={{ fontSize: 13, color: '#475569' }}>
                  Redirecting to dashboard...
                </div>
              </div>
            )}
          </div>
        </div>

        <p style={{ textAlign: 'center', fontSize: 12, color: '#334155', marginTop: 16 }}>
          🔒 Bank-level encryption protects your wallet
        </p>
      </div>
    </div>
  )
}
