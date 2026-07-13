import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface ExpiryMedicine {
  id: string
  medicineId: string
  name: string
  salt: string | null
  company: string
  batchNumber: string // Changed from batchNo to match frontend
  quantity: number
  purchasePrice: number
  salePrice: number
  expiryDate: string // Changed from Date to string to match frontend
  daysLeft: number
  value: number // Changed from totalValue to match frontend
  rackNo: string | null
  status: 'EXPIRED' | 'CRITICAL' | 'WARNING' | 'SIXTY_DAY' | 'CAUTION' | 'SAFE'
  daysOverdue?: number
}

interface MonthlyTrend {
  month: string
  items: number
  value: number
}

export async function GET() {
  try {
    console.log('Expiry Report API - Generating expiry report')

    const now = new Date()
    
    // Fetch all batches with expiry dates and their medicine information
    const batches = await prisma.batch.findMany({
      where: {
        quantity: {
          gt: 0
        }
      },
      include: {
        medicine: {
          include: {
            company: true
          }
        }
      },
      orderBy: {
        expiryDate: 'asc'
      }
    })

    console.log(`Found ${batches.length} batches with expiry dates`)

    // Categorize medicines by expiry status
    const expiredMedicines: ExpiryMedicine[] = []
    const criticalMedicines: ExpiryMedicine[] = [] // 0-7 days
    const warningMedicines: ExpiryMedicine[] = [] // 8-30 days
    const sixtyDayMedicines: ExpiryMedicine[] = [] // 31-60 days (new category)
    const cautionMedicines: ExpiryMedicine[] = [] // 61-90 days
    const safeMedicines: ExpiryMedicine[] = [] // >90 days

    let totalExpiredValue = 0
    let totalCriticalValue = 0
    let totalWarningValue = 0
    let totalSixtyDayValue = 0
    let totalCautionValue = 0

    batches.forEach(batch => {
      if (!batch.expiryDate) return

      const expiryDate = new Date(batch.expiryDate)
      const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      const batchValue = batch.quantity * batch.purchasePrice

      // Create medicine data in format expected by frontend
      const medicineData = {
        id: batch.id,
        medicineId: (batch as any).medicine.id,
        name: (batch as any).medicine.name,
        salt: (batch as any).medicine.salt,
        company: (batch as any).medicine.company.name,
        batchNumber: batch.batchNo, // Frontend expects 'batchNumber' not 'batchNo'
        quantity: batch.quantity,
        purchasePrice: batch.purchasePrice,
        salePrice: batch.salePrice,
        expiryDate: batch.expiryDate!.toISOString(), // Convert to string for frontend
        daysLeft: daysUntilExpiry,
        value: batchValue, // Frontend expects 'value' not 'totalValue'
        rackNo: (batch as any).medicine.rackNo
      }

      if (daysUntilExpiry < 0) {
        // Expired
        expiredMedicines.push({
          ...medicineData,
          status: 'EXPIRED',
          daysOverdue: Math.abs(daysUntilExpiry)
        })
        totalExpiredValue += batchValue
      } else if (daysUntilExpiry <= 7) {
        // Critical (0-7 days)
        criticalMedicines.push({
          ...medicineData,
          status: 'CRITICAL'
        })
        totalCriticalValue += batchValue
      } else if (daysUntilExpiry <= 30) {
        // Warning (8-30 days)
        warningMedicines.push({
          ...medicineData,
          status: 'WARNING'
        })
        totalWarningValue += batchValue
      } else if (daysUntilExpiry <= 60) {
        // Sixty Day (31-60 days) - New category as requested
        sixtyDayMedicines.push({
          ...medicineData,
          status: 'SIXTY_DAY'
        })
        totalSixtyDayValue += batchValue
      } else if (daysUntilExpiry <= 90) {
        // Caution (61-90 days)
        cautionMedicines.push({
          ...medicineData,
          status: 'CAUTION'
        })
        totalCautionValue += batchValue
      } else {
        // Safe (>90 days)
        safeMedicines.push({
          ...medicineData,
          status: 'SAFE'
        })
      }
    })

    // Calculate monthly expiry trends
    const monthlyExpiry: Record<string, MonthlyTrend> = {}
    const next12Months: string[] = []
    
    for (let i = 0; i < 12; i++) {
      const month = new Date(now.getFullYear(), now.getMonth() + i, 1)
      const monthKey = month.toISOString().slice(0, 7) // YYYY-MM format
      monthlyExpiry[monthKey] = {
        month: month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        items: 0,
        value: 0
      }
      next12Months.push(monthKey)
    }

    batches.forEach(batch => {
      if (!batch.expiryDate) return
      
      const expiryMonth = new Date(batch.expiryDate).toISOString().slice(0, 7)
      if (monthlyExpiry[expiryMonth]) {
        monthlyExpiry[expiryMonth].items += 1
        monthlyExpiry[expiryMonth].value += batch.quantity * batch.purchasePrice
      }
    })

    const monthlyTrend = next12Months.map(month => monthlyExpiry[month])

    const reportData = {
      summary: {
        totalBatches: batches.length,
        expiredCount: expiredMedicines.length,
        criticalCount: criticalMedicines.length,
        warningCount: warningMedicines.length,
        sixtyDayCount: sixtyDayMedicines.length, // New 60-day category count
        cautionCount: cautionMedicines.length,
        safeCount: safeMedicines.length,
        totalExpiredValue,
        totalCriticalValue,
        totalWarningValue,
        totalSixtyDayValue, // New 60-day category value
        totalCautionValue,
        totalAtRiskValue: totalExpiredValue + totalCriticalValue + totalWarningValue + totalSixtyDayValue // Include 60-day in at-risk
      },
      categories: {
        expired: expiredMedicines.slice(0, 50), // Limit for performance
        critical: criticalMedicines.slice(0, 50),
        warning: warningMedicines.slice(0, 50),
        sixtyDay: sixtyDayMedicines.slice(0, 50), // New 60-day category
        caution: cautionMedicines.slice(0, 50)
      },
      monthlyTrend,
      actionRequired: {
        immediateAction: [...expiredMedicines, ...criticalMedicines].length,
        planAction: [...warningMedicines, ...sixtyDayMedicines].length, // Include 60-day in plan action
        monitorClosely: cautionMedicines.length
      }
    }

    console.log('Expiry report data generated:', {
      totalBatches: batches.length,
      expired: expiredMedicines.length,
      critical: criticalMedicines.length,
      warning: warningMedicines.length,
      sixtyDay: sixtyDayMedicines.length,
      caution: cautionMedicines.length
    })

    return NextResponse.json({
      success: true,
      data: reportData
    })

  } catch (error) {
    console.error('Error generating expiry report:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to generate expiry report',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
