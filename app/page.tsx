'use client'

import { useState, useEffect } from 'react'
import { AuthProvider, useAuth } from '@/hooks/useAuth'
import Navbar from '@/components/Navbar'
import Home from '@/components/pages/Home'
import Login from '@/components/pages/Login'
import Signup from '@/components/pages/Signup'
import Dashboard from '@/components/pages/Dashboard'
import Trade from '@/components/pages/Trade'
import KYC from '@/components/pages/KYC'
import Deposit from '@/components/pages/Deposit'
import Withdraw from '@/components/pages/Withdraw'

type Page = 'home' | 'login' | 'signup' | 'dashboard' | 'trade' | 'kyc' | 'deposit' | 'withdraw'

function AppContent() {
  const { user, loading } = useAuth()
  const [currentPage, setCurrentPage] = useState<Page>('home')

  // Navigation handler
  const navigate = (page: Page) => {
    setCurrentPage(page)
    window.history.pushState({}, '', page === 'home' ? '/' : `/${page}`)
  }

  // Handle browser back/forward
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.slice(1) || 'home'
      setCurrentPage(path as Page)
    }
    window.addEventListener('popstate', handlePopState)
    
    // Set initial page based on URL
    const path = window.location.pathname.slice(1) || 'home'
    if (['home', 'login', 'signup', 'dashboard', 'trade', 'kyc', 'deposit', 'withdraw'].includes(path)) {
      setCurrentPage(path as Page)
    }
    
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  // Auth redirects
  useEffect(() => {
    if (loading) return
    
    // Redirect logged-in users away from auth pages
    if (user && (currentPage === 'login' || currentPage === 'signup')) {
      navigate('dashboard')
      return
    }
    
    // Redirect to login if trying to access protected pages while logged out
    if (!user && (currentPage === 'dashboard' || currentPage === 'trade' || currentPage === 'deposit' || currentPage === 'withdraw')) {
      navigate('login')
      return
    }
    
    // Check KYC for protected routes
    if (user && (currentPage === 'dashboard' || currentPage === 'trade')) {
      const kycCompleted = localStorage.getItem('kyc_completed') === 'true'
      const kycSkipped = localStorage.getItem('kyc_skipped') === 'true'
      if (!kycCompleted && !kycSkipped) {
        navigate('kyc')
      }
      // Block trade page for users who haven't completed KYC
      if (currentPage === 'trade' && !kycCompleted) {
        navigate('dashboard')
      }
    }
  }, [user, loading, currentPage])

  // Don't show navbar on auth pages
  const hideNavOn: Page[] = ['login', 'signup', 'kyc', 'deposit', 'withdraw']
  const showNav = !hideNavOn.includes(currentPage)

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#070b14'
      }}>
        <div style={{
          width: 50, height: 50,
          border: '5px solid #00d4ff',
          borderTopColor: 'transparent',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }} />
      </div>
    )
  }

  return (
    <>
      {showNav && <Navbar user={user} navigate={navigate} />}

      {currentPage === 'home' && <Home navigate={navigate} />}
      {currentPage === 'login' && <Login navigate={navigate} />}
      {currentPage === 'signup' && <Signup navigate={navigate} />}
      {currentPage === 'kyc' && <KYC navigate={navigate} />}
      {currentPage === 'deposit' && <Deposit navigate={navigate} />}
      {currentPage === 'withdraw' && <Withdraw navigate={navigate} />}
      {currentPage === 'dashboard' && <Dashboard navigate={navigate} />}
      {currentPage === 'trade' && <Trade navigate={navigate} />}
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
