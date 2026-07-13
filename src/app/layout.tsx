import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/Providers'
import { AuthProvider } from '@/context/AuthContext'
import { Sidebar } from '@/components/layout/Sidebar'
import { Header } from '@/components/layout/Header'
import AuthenticatedLayout from '@/components/layout/AuthenticatedLayout'
import { AIAssistantWidget } from '@/components/AIAssistantWidget'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Chugtai Medical Store - Management System',
  description: 'Comprehensive Medical Store Management System with POS, Inventory, and Analytics',
  keywords: 'medical store, pharmacy, POS, inventory management, chugtai',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased bg-gray-50`}>
        <Providers>
          <AuthProvider>
            <AuthenticatedLayout>
              {children}
            </AuthenticatedLayout>
            <AIAssistantWidget />
          </AuthProvider>
        </Providers>
      </body>
    </html>
  )
}
