'use client'

import dynamic from 'next/dynamic'

// Dynamically import the client component with no SSR to prevent hydration issues
const ReportsClient = dynamic(() => import('@/components/ReportsClient'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>
  )
})

export default function ReportsPage() {
  return <ReportsClient />
}
