'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import {
  EyeIcon,
  EyeSlashIcon,
  UserIcon,
  LockClosedIcon,
  ShieldCheckIcon,
  ChartBarIcon,
  ArrowTrendingUpIcon,
  CurrencyDollarIcon,
  BuildingStorefrontIcon
} from '@heroicons/react/24/outline'

export default function LoginPage() {
  const router = useRouter()
  const { login, isAuthenticated, isLoading: authLoading } = useAuth()
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      router.push('/')
    }
  }, [isAuthenticated, authLoading, router])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    setError('') // Clear error when user types
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    console.log('Login attempt:', { email: formData.email, password: formData.password })

    try {
      const result = await login(formData.email, formData.password)
      console.log('Login result:', result)
      
      if (result.success) {
        console.log('Login successful, redirecting to dashboard')
        router.push('/')
      } else {
        console.log('Login failed:', result.error)
        setError(result.error || 'Login failed. Please try again.')
      }
    } catch (error) {
      console.error('Login error:', error)
      setError('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Dynamic Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
        {/* Animated Grid */}
        <div 
          className="absolute inset-0 opacity-10 animate-pulse"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
          }}
        ></div>
        
        {/* Enhanced Floating Elements with Numbers */}
        <div className="absolute top-20 left-20 animate-bounce" style={{ animationDuration: '3s' }}>
          <div className="relative bg-white/10 rounded-full p-6 backdrop-blur-sm border border-white/20 shadow-2xl">
            <ChartBarIcon className="h-10 w-10 text-blue-300" />
            <div className="absolute -bottom-2 -right-2 bg-blue-500 text-white text-xs font-bold rounded-full px-2 py-1 shadow-lg">
              Analytics
            </div>
          </div>
        </div>
        
        <div className="absolute top-32 right-32 animate-pulse" style={{ animationDuration: '2s' }}>
          <div className="relative bg-white/10 rounded-full p-6 backdrop-blur-sm border border-white/20 shadow-2xl">
            <ArrowTrendingUpIcon className="h-10 w-10 text-green-300" />
            <div className="absolute -top-2 -right-2 bg-green-500 text-white text-lg font-bold rounded-full px-3 py-1 shadow-lg animate-pulse">
              +25%
            </div>
          </div>
        </div>
        
        <div className="absolute bottom-40 left-16 animate-bounce" style={{ animationDelay: '1s', animationDuration: '2.5s' }}>
          <div className="relative bg-white/10 rounded-full p-6 backdrop-blur-sm border border-white/20 shadow-2xl">
            <CurrencyDollarIcon className="h-10 w-10 text-yellow-300" />
            <div className="absolute -bottom-2 -right-2 bg-yellow-500 text-white text-lg font-bold rounded-full px-3 py-1 shadow-lg">
              2.4M
            </div>
          </div>
        </div>
        
        <div className="absolute bottom-20 right-20 animate-pulse" style={{ animationDelay: '2s', animationDuration: '3s' }}>
          <div className="relative bg-white/10 rounded-full p-6 backdrop-blur-sm border border-white/20 shadow-2xl">
            <BuildingStorefrontIcon className="h-10 w-10 text-purple-300" />
            <div className="absolute -top-2 -left-2 bg-purple-500 text-white text-xs font-bold rounded-full px-2 py-1 shadow-lg">
              Store
            </div>
          </div>
        </div>
        
        {/* Enhanced Animated Charts */}
        <div className="absolute top-1/4 left-8 opacity-30">
          <svg width="140" height="90" className="animate-pulse" style={{ animationDuration: '3s' }}>
            <defs>
              <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#60a5fa" />
                <stop offset="50%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#fbbf24" />
              </linearGradient>
            </defs>
            <polyline
              fill="none"
              stroke="url(#lineGradient)"
              strokeWidth="3"
              points="0,70 25,55 50,40 75,20 100,30 125,15 140,8"
              className="animate-pulse"
              style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))' }}
            />
            <circle cx="25" cy="55" r="4" fill="#60a5fa" className="animate-ping" style={{ animationDuration: '2s' }} />
            <circle cx="75" cy="20" r="4" fill="#34d399" className="animate-ping" style={{ animationDelay: '0.7s', animationDuration: '2s' }} />
            <circle cx="125" cy="15" r="4" fill="#fbbf24" className="animate-ping" style={{ animationDelay: '1.4s', animationDuration: '2s' }} />
          </svg>
        </div>
        
        <div className="absolute bottom-1/3 right-8 opacity-30">
          <svg width="120" height="120" className="animate-spin" style={{ animationDuration: '15s' }}>
            <defs>
              <linearGradient id="circleGradient1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#8b5cf6" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
            </defs>
            <circle cx="60" cy="60" r="50" fill="none" stroke="url(#circleGradient1)" strokeWidth="3" strokeDasharray="25 15" style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.3))' }} />
            <circle cx="60" cy="60" r="30" fill="none" stroke="#06b6d4" strokeWidth="2" strokeDasharray="18 8" />
            <circle cx="60" cy="60" r="15" fill="#f59e0b" style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.4))' }} />
          </svg>
        </div>
        
        {/* Additional Floating Business Metrics */}
        <div className="absolute top-16 right-16 text-white/20 font-bold text-4xl animate-pulse" style={{ animationDuration: '4s' }}>💹</div>
        <div className="absolute bottom-16 left-8 text-white/20 font-bold text-3xl animate-bounce" style={{ animationDelay: '1.5s', animationDuration: '3s' }}>📊</div>
        <div className="absolute top-1/3 right-1/4 text-white/20 font-bold text-5xl animate-pulse" style={{ animationDelay: '2.5s', animationDuration: '3.5s' }}>📈</div>
        <div className="absolute top-1/2 left-8 text-white/15 font-bold text-3xl animate-bounce" style={{ animationDelay: '3s', animationDuration: '4s' }}>💰</div>
      </div>
      
      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          {/* Header with Enhanced Design */}
          <div className="text-center">
            <div className="mx-auto h-24 w-24 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mb-6 shadow-2xl animate-pulse">
              <ShieldCheckIcon className="h-12 w-12 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-white mb-2">
              Chugtai Medical Store
            </h1>
            <p className="text-lg text-blue-200 mb-4">
              Business Growth Management Platform
            </p>
            <div className="flex items-center justify-center space-x-4 text-sm text-blue-300">
              <div className="flex items-center">
                <ArrowTrendingUpIcon className="h-4 w-4 mr-1" />
                <span>Analytics</span>
              </div>
              <div className="flex items-center">
                <ChartBarIcon className="h-4 w-4 mr-1" />
                <span>Reports</span>
              </div>
              <div className="flex items-center">
                <CurrencyDollarIcon className="h-4 w-4 mr-1" />
                <span>Revenue</span>
              </div>
            </div>
          </div>

          {/* Enhanced Login Form */}
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl p-8 border border-white/20">
            <form className="space-y-6" onSubmit={handleSubmit}>
              {error && (
                <div className="bg-red-50/90 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm backdrop-blur-sm">
                  {error}
                </div>
              )}

              {/* Email Field */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <UserIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleInputChange}
                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white/90 backdrop-blur-sm"
                    placeholder="Enter your email address"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <LockClosedIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={handleInputChange}
                    className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white/90 backdrop-blur-sm"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeSlashIcon className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                    ) : (
                      <EyeIcon className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">
                    Remember me
                  </label>
                </div>
                <button
                  type="button"
                  className="text-sm text-blue-600 hover:text-blue-500 font-medium"
                >
                  Forgot password?
                </button>
              </div>

              {/* Enhanced Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-lg text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-105"
              >
                {isLoading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Signing in...
                  </div>
                ) : (
                  <div className="flex items-center">
                    <ShieldCheckIcon className="h-4 w-4 mr-2" />
                    Sign in to Dashboard
                  </div>
                )}
              </button>
            </form>
          </div>

          {/* Premium Demo Role-Based Accounts Panel */}
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl p-6 border border-white/20">
            <h3 className="text-sm font-bold text-gray-800 mb-1 text-center uppercase tracking-wider">
              Demo Role-Based Accounts
            </h3>
            <p className="text-[11px] text-gray-500 text-center mb-4">
              Click any card below to instantly login and test multi-tenant data isolation.
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                {
                  name: 'Pharmacy Admin',
                  role: 'PHARMACY_ADMIN',
                  email: 'pharmacy_admin@chugtaimedical.com',
                  desc: 'Full Pharmacy store view',
                  color: 'border-blue-200 hover:border-blue-500 bg-blue-50/50 text-blue-700'
                },
                {
                  name: 'Pharmacist',
                  role: 'PHARMACIST',
                  email: 'pharmacist@chugtaimedical.com',
                  desc: 'Inventory & drug recalls',
                  color: 'border-green-200 hover:border-green-500 bg-green-50/50 text-green-700'
                },
                {
                  name: 'Salesman',
                  role: 'SALESMAN',
                  email: 'salesman@chugtaimedical.com',
                  desc: 'POS register & customers',
                  color: 'border-yellow-200 hover:border-yellow-500 bg-yellow-50/50 text-yellow-700'
                },
                {
                  name: 'Distributor Admin',
                  role: 'DISTRIBUTOR_ADMIN',
                  email: 'distributor@alhafiz.com',
                  desc: 'Warehouse & demands',
                  color: 'border-purple-200 hover:border-purple-500 bg-purple-50/50 text-purple-700'
                },
                {
                  name: 'Delivery Rider',
                  role: 'DELIVERY_RIDER',
                  email: 'rider@alhafiz.com',
                  desc: 'Route & delivery confirm',
                  color: 'border-pink-200 hover:border-pink-500 bg-pink-50/50 text-pink-700'
                },
                {
                  name: 'Platform Admin',
                  role: 'PLATFORM_ADMIN',
                  email: 'support@pharmanet.com',
                  desc: 'Global recall & logs',
                  color: 'border-orange-200 hover:border-orange-500 bg-orange-50/50 text-orange-700'
                }
              ].map((roleAcc) => (
                <button
                  key={roleAcc.role}
                  type="button"
                  onClick={async () => {
                    setFormData({
                      email: roleAcc.email,
                      password: 'password123'
                    })
                    setIsLoading(true)
                    setError('')
                    try {
                      console.log('Logging in as:', roleAcc.role, roleAcc.email)
                      const result = await login(roleAcc.email, 'password123')
                      if (result.success) {
                        router.push('/')
                      } else {
                        setError(result.error || 'Login failed.')
                      }
                    } catch (e) {
                      setError('Network error.')
                    } finally {
                      setIsLoading(false)
                    }
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all duration-200 transform hover:scale-[1.03] flex flex-col justify-between cursor-pointer ${roleAcc.color}`}
                >
                  <span className="font-bold text-xs leading-tight">{roleAcc.name}</span>
                  <span className="text-[9px] text-gray-500 mt-1 line-clamp-1">{roleAcc.desc}</span>
                  <span className="text-[8px] font-mono text-gray-400 mt-1 truncate w-full">{roleAcc.email}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Enhanced Footer */}
          <div className="text-center">
            <p className="text-xs text-blue-200 mb-2">
              © 2024 Chugtai Medical Store. All rights reserved.
            </p>
            <p className="text-xs text-blue-300">
              Powered by Next.js • Secure • Scalable • Modern
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
