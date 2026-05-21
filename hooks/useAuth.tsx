'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth'
import { auth } from '@/lib/firebase'

interface User {
  id: string
  email: string
  name: string
  photoURL?: string | null
  kyc: string
  createdAt: string
  portfolio: Record<string, { amount: number; avgBuy: number }>
  transactions: unknown[]
  isGoogleUser?: boolean
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<User>
  loginWithGoogle: () => Promise<User>
  signup: (email: string, password: string, name: string) => Promise<User>
  logout: () => void
  loading: boolean
  googleEnabled: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

// ─── Pure-OAuth fallback (no Firebase) ───────────────────────────────────────
// When Firebase is not configured but NEXT_PUBLIC_GOOGLE_CLIENT_ID is set,
// we use the Google Identity Services popup flow and decode the id_token
// ourselves. No server call needed; the token is verified client-side for
// display purposes only (same trust level as the Firebase path here, since
// all data is stored in localStorage).

interface GoogleJwtPayload {
  sub: string
  email: string
  name: string
  picture?: string
}

function parseJwt(token: string): GoogleJwtPayload {
  const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const json = decodeURIComponent(
    atob(base64)
      .split('')
      .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
      .join('')
  )
  return JSON.parse(json)
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string
            callback: (response: { credential: string }) => void
            auto_select?: boolean
            cancel_on_tap_outside?: boolean
          }) => void
          prompt: (
            notification?: (n: {
              isNotDisplayed: () => boolean
              isSkippedMoment: () => boolean
              getDismissedReason: () => string
              getNotDisplayedReason: () => string
            }) => void
          ) => void
          renderButton: (
            element: HTMLElement,
            config: Record<string, unknown>
          ) => void
        }
        oauth2: {
          initTokenClient: (config: {
            client_id: string
            scope: string
            callback: (response: { access_token?: string; error?: string }) => void
          }) => { requestAccessToken: () => void }
        }
      }
    }
  }
}

function loadGisScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') { reject(new Error('No window')); return }
    if (window.google?.accounts) { resolve(); return }
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]')
    if (existing) {
      existing.addEventListener('load', () => resolve())
      existing.addEventListener('error', () => reject(new Error('GIS script failed to load')))
      return
    }
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load Google Identity Services'))
    document.head.appendChild(script)
  })
}

/**
 * Sign in with Google using the GIS "One Tap / popup" flow (no Firebase).
 * Returns a decoded Google user payload.
 */
function gisSignIn(clientId: string): Promise<GoogleJwtPayload> {
  return new Promise(async (resolve, reject) => {
    await loadGisScript()

    // Give the library a moment to fully initialise after load
    await new Promise((r) => setTimeout(r, 100))

    const timeoutId = setTimeout(() => {
      reject(new Error('Google sign-in timed out. Please try again.'))
    }, 120_000)

    window.google!.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => {
        clearTimeout(timeoutId)
        if (!response.credential) {
          reject(new Error('No credential returned from Google.'))
          return
        }
        try {
          resolve(parseJwt(response.credential))
        } catch {
          reject(new Error('Failed to parse Google credential.'))
        }
      },
      auto_select: false,
      cancel_on_tap_outside: false,
    })

    window.google!.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed()) {
        clearTimeout(timeoutId)
        // One Tap was suppressed (e.g. third-party cookie blocked, browser
        // policy). Fall back to the token-client popup (implicit grant).
        try {
          const tokenClient = window.google!.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: 'email profile openid',
            callback: async (tokenResponse) => {
              if (tokenResponse.error || !tokenResponse.access_token) {
                reject(new Error(tokenResponse.error ?? 'Google sign-in was cancelled.'))
                return
              }
              // Exchange access token for user info
              try {
                const res = await fetch(
                  `https://www.googleapis.com/oauth2/v3/userinfo`,
                  { headers: { Authorization: `Bearer ${tokenResponse.access_token}` } }
                )
                if (!res.ok) throw new Error('Failed to fetch user info from Google.')
                const info = await res.json()
                resolve({
                  sub: info.sub,
                  email: info.email,
                  name: info.name,
                  picture: info.picture,
                })
              } catch (err) {
                reject(err)
              }
            },
          })
          tokenClient.requestAccessToken()
        } catch (err) {
          reject(err)
        }
      } else if (notification.isSkippedMoment()) {
        clearTimeout(timeoutId)
        reject(new Error('Google sign-in was dismissed. Please try again.'))
      }
    })
  })
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window === 'undefined') return null
    try {
      const s = localStorage.getItem('369x_user')
      return s ? JSON.parse(s) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    try {
      const s = localStorage.getItem('369x_user')
      if (s) setUser(JSON.parse(s))
    } catch {
      // ignore
    }
    setLoading(false)
  }, [])

  // Google sign-in is available if EITHER:
  //   (a) Firebase is fully configured, OR
  //   (b) Only a Google Client ID is provided (pure-GIS fallback)
  const hasFirebase = auth !== null
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? ''
  const googleEnabled = hasFirebase || !!clientId

  const loginWithGoogle = async (): Promise<User> => {
    if (!hasFirebase && !clientId) {
      throw new Error('Google sign-in is not configured. Please contact support.')
    }

    let googleUser: { uid: string; email: string; name: string; photo?: string | null }

    if (hasFirebase) {
      // ── Firebase path (recommended for production) ──────────────────────
      // signInWithPopup is the most reliable method; it works across all
      // modern browsers, handles redirects on mobile, and supports all
      // authorised domains added in the Firebase console.
      const provider = new GoogleAuthProvider()
      provider.addScope('email')
      provider.addScope('profile')
      // Force account selection so users can switch Google accounts
      provider.setCustomParameters({ prompt: 'select_account' })

      try {
        const result = await signInWithPopup(auth!, provider)
        const fu = result.user
        googleUser = {
          uid: fu.uid,
          email: fu.email ?? '',
          name: fu.displayName ?? 'Google User',
          photo: fu.photoURL,
        }
      } catch (err: unknown) {
        // Translate Firebase error codes into friendly messages
        const code = (err as { code?: string })?.code ?? ''
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          throw new Error('Sign-in cancelled. Please try again.')
        }
        if (code === 'auth/popup-blocked') {
          throw new Error(
            'Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.'
          )
        }
        if (code === 'auth/unauthorized-domain') {
          throw new Error(
            'This domain is not authorised for Google sign-in. Add it in Firebase Console → Authentication → Settings → Authorised domains.'
          )
        }
        if (code === 'auth/network-request-failed') {
          throw new Error('Network error. Please check your connection and try again.')
        }
        throw new Error(
          (err as Error)?.message ?? 'Google sign-in failed. Please try again.'
        )
      }
    } else {
      // ── Pure GIS fallback (no Firebase) ─────────────────────────────────
      const payload = await gisSignIn(clientId)
      googleUser = {
        uid: payload.sub,
        email: payload.email,
        name: payload.name,
        photo: payload.picture,
      }
    }

    // ── Persist user to localStorage (same as email/password flow) ────────
    const existingUsers: Record<string, User & { password?: string }> = JSON.parse(
      localStorage.getItem('369x_users') || '{}'
    )
    const key = googleUser.email.toLowerCase() || googleUser.uid

    let appUser: User
    if (existingUsers[key]) {
      const { password: _, ...safe } = existingUsers[key]
      appUser = { ...safe, name: safe.name || googleUser.name, photoURL: googleUser.photo }
    } else {
      appUser = {
        id: googleUser.uid,
        email: googleUser.email,
        name: googleUser.name,
        photoURL: googleUser.photo,
        kyc: 'pending',
        createdAt: new Date().toISOString().split('T')[0],
        portfolio: { USDT: { amount: 0, avgBuy: 1 } },
        transactions: [],
        isGoogleUser: true,
      }
      existingUsers[key] = appUser
      localStorage.setItem('369x_users', JSON.stringify(existingUsers))
    }

    setUser(appUser)
    localStorage.setItem('369x_user', JSON.stringify(appUser))
    return appUser
  }

  const signup = async (email: string, password: string, name: string): Promise<User> => {
    const existingUsers = JSON.parse(localStorage.getItem('369x_users') || '{}')
    if (existingUsers[email.toLowerCase()]) {
      throw new Error('Account already exists with this email')
    }

    const newUser: User & { password?: string } = {
      id: 'usr_' + Date.now(),
      email,
      name,
      kyc: 'pending',
      createdAt: new Date().toISOString().split('T')[0],
      portfolio: { USDT: { amount: 0, avgBuy: 1 } },
      transactions: [],
    }

    existingUsers[email.toLowerCase()] = { ...newUser, password }
    localStorage.setItem('369x_users', JSON.stringify(existingUsers))

    setUser(newUser)
    localStorage.setItem('369x_user', JSON.stringify(newUser))
    return newUser
  }

  const login = async (email: string, password: string): Promise<User> => {
    const existingUsers = JSON.parse(localStorage.getItem('369x_users') || '{}')
    const found = existingUsers[email.toLowerCase()]

    if (!found || found.password !== password) {
      throw new Error('Invalid email or password')
    }

    const { password: _, ...safeUser } = found
    setUser(safeUser)
    localStorage.setItem('369x_user', JSON.stringify(safeUser))
    return safeUser
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('369x_user')
    localStorage.removeItem('kyc_completed')
  }

  return (
    <AuthContext.Provider value={{ user, login, loginWithGoogle, signup, logout, loading, googleEnabled }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
