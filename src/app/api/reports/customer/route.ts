import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const dateRange = searchParams.get('dateRange') || 'month'
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    console.log('Customer Report API - Params:', { dateRange, startDate, endDate })

    // Calculate date range
    let dateFilter: any = {}
    const now = new Date()
    
    switch (dateRange) {
      case 'today':
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        dateFilter = {
          createdAt: {
            gte: today,
            lt: new Date(today.getTime() + 24 * 60 * 60 * 1000)
          }
        }
        break
      case 'week':
        const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        dateFilter = {
          createdAt: {
            gte: weekStart,
            lte: now
          }
        }
        break
      case 'month':
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
        dateFilter = {
          createdAt: {
            gte: monthStart,
            lte: now
          }
        }
        break
      case 'quarter':
        const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)
        dateFilter = {
          createdAt: {
            gte: quarterStart,
            lte: now
          }
        }
        break
      case 'year':
        const yearStart = new Date(now.getFullYear(), 0, 1)
        dateFilter = {
          createdAt: {
            gte: yearStart,
            lte: now
          }
        }
        break
      case 'custom':
        if (startDate && endDate) {
          dateFilter = {
            createdAt: {
              gte: new Date(startDate),
              lte: new Date(new Date(endDate).getTime() + 24 * 60 * 60 * 1000 - 1)
            }
          }
        }
        break
    }

    // Fetch all registered customers with their sales data
    const customers = await prisma.customer.findMany({
      include: {
        sales: {
          where: dateFilter,
          include: {
            saleItems: {
              include: {
                medicine: true,
                batch: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    // Fetch walk-in customers (sales without registered customers)
    const walkInSales = await prisma.sale.findMany({
      where: {
        customerId: null,
        ...dateFilter
      },
      include: {
        saleItems: {
          include: {
            medicine: true,
            batch: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    console.log(`Found ${customers.length} registered customers and ${walkInSales.length} walk-in sales`)

    // Process walk-in customers as individual customer entries
    const walkInCustomers = walkInSales.map((sale, index) => {
      const totalAmount = sale.totalAmount
      const totalItems = sale.saleItems.reduce((sum, item) => sum + item.quantity, 0)
      
      // Get most purchased medicines from this sale
      const topMedicines = sale.saleItems
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 3)
        .map(item => ({
          name: item.medicine.name,
          quantity: item.quantity,
          amount: item.total
        }))

      return {
        id: `walk-in-${sale.id}`,
        name: `Walk-in Customer #${index + 1}`,
        phone: 'Walk-in',
        email: null,
        address: null,
        tier: 'REGULAR', // Walk-in customers are always regular
        totalPurchases: 1, // Each sale is one purchase
        totalAmount: totalAmount,
        totalItems: totalItems,
        averageOrderValue: totalAmount,
        lastPurchase: sale.createdAt.toISOString(),
        daysSinceLastPurchase: Math.floor((new Date().getTime() - new Date(sale.createdAt).getTime()) / (1000 * 60 * 60 * 24)),
        topMedicines: topMedicines,
        registrationDate: sale.createdAt.toISOString(),
        isWalkIn: true
      }
    })

    // Calculate customer statistics for registered customers
    const customerStats = customers.map(customer => {
      const customerSales = customer.sales
      const totalPurchases = customerSales.length
      const totalAmount = customerSales.reduce((sum, sale) => sum + sale.totalAmount, 0)
      const totalItems = customerSales.reduce((sum, sale) => 
        sum + sale.saleItems.reduce((itemSum, item) => itemSum + item.quantity, 0), 0
      )

      // Calculate average order value
      const averageOrderValue = totalPurchases > 0 ? totalAmount / totalPurchases : 0

      // Find last purchase date
      const lastPurchase = customerSales.length > 0 ? 
        new Date(Math.max(...customerSales.map(sale => new Date(sale.createdAt).getTime()))) : null

      // Calculate days since last purchase
      const daysSinceLastPurchase = lastPurchase ? 
        Math.floor((now.getTime() - lastPurchase.getTime()) / (1000 * 60 * 60 * 24)) : null

      // Determine customer tier based on total amount
      let tier = 'REGULAR'
      if (totalAmount >= 50000) tier = 'PLATINUM'
      else if (totalAmount >= 25000) tier = 'VIP'
      else if (totalAmount >= 10000) tier = 'GOLD'

      // Get most purchased medicines
      const medicineStats = {}
      customerSales.forEach(sale => {
        sale.saleItems.forEach(item => {
          const medicineId = item.medicine.id
          const medicineName = item.medicine.name
          
          if (!medicineStats[medicineId]) {
            medicineStats[medicineId] = {
              name: medicineName,
              quantity: 0,
              amount: 0
            }
          }
          
          medicineStats[medicineId].quantity += item.quantity
          medicineStats[medicineId].amount += item.total
        })
      })

      const topMedicines = Object.values(medicineStats)
        .sort((a: any, b: any) => b.amount - a.amount)
        .slice(0, 5)

      return {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        address: customer.address,
        tier,
        totalPurchases,
        totalAmount,
        totalItems,
        averageOrderValue,
        lastPurchase,
        daysSinceLastPurchase,
        topMedicines,
        registrationDate: customer.createdAt
      }
    })

    // Only include customers with sales in the selected date range
    const activeRegisteredCustomers = customerStats.filter(customer => customer.totalPurchases > 0)
    
    // Combine registered customers and walk-in customers
    const allActiveCustomers = [...activeRegisteredCustomers, ...walkInCustomers]

    // Calculate tier distribution
    const tierStats = {
      PLATINUM: allActiveCustomers.filter(c => c.tier === 'PLATINUM'),
      VIP: allActiveCustomers.filter(c => c.tier === 'VIP'),
      GOLD: allActiveCustomers.filter(c => c.tier === 'GOLD'),
      REGULAR: allActiveCustomers.filter(c => c.tier === 'REGULAR')
    }

    const tierSummary = Object.entries(tierStats).map(([tier, customers]) => ({
      tier,
      count: customers.length,
      totalRevenue: customers.reduce((sum: number, c: any) => sum + c.totalAmount, 0),
      averageSpent: customers.length > 0 ? 
        customers.reduce((sum: number, c: any) => sum + c.totalAmount, 0) / customers.length : 0
    }))

    // Top customers by revenue
    const topCustomers = allActiveCustomers
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .slice(0, 20)

    // New vs returning customers
    const newCustomers = customers.filter(customer => {
      const registrationDate = new Date(customer.createdAt)
      return dateFilter.createdAt ? 
        registrationDate >= dateFilter.createdAt.gte && registrationDate <= (dateFilter.createdAt.lte || dateFilter.createdAt.lt) :
        false
    }).length

    // Customer retention analysis
    const retentionAnalysis = {
      totalCustomers: customers.length,
      activeCustomers: allActiveCustomers.length,
      newCustomers,
      returningCustomers: allActiveCustomers.length - newCustomers,
      retentionRate: customers.length > 0 ? (allActiveCustomers.length / customers.length) * 100 : 0
    }

    // Purchase frequency analysis
    const frequencyAnalysis = {
      oneTime: allActiveCustomers.filter(c => c.totalPurchases === 1).length,
      occasional: allActiveCustomers.filter(c => c.totalPurchases >= 2 && c.totalPurchases <= 5).length,
      regular: allActiveCustomers.filter(c => c.totalPurchases >= 6 && c.totalPurchases <= 15).length,
      frequent: allActiveCustomers.filter(c => c.totalPurchases > 15).length
    }

    // Geographic analysis (if address data is available)
    const locationStats = {}
    allActiveCustomers.forEach(customer => {
      if (customer.address) {
        // Simple city extraction (you might want to improve this)
        const city = customer.address.split(',').pop()?.trim() || 'Unknown'
        if (!locationStats[city]) {
          locationStats[city] = {
            city,
            customers: 0,
            revenue: 0
          }
        }
        locationStats[city].customers++
        locationStats[city].revenue += customer.totalAmount
      }
    })

    const topLocations = Object.values(locationStats)
      .sort((a: any, b: any) => b.revenue - a.revenue)
      .slice(0, 10)

    const reportData = {
      summary: {
        totalCustomers: customers.length,
        activeCustomers: allActiveCustomers.length,
        newCustomers,
        totalRevenue: allActiveCustomers.reduce((sum, c) => sum + c.totalAmount, 0),
        averageOrderValue: allActiveCustomers.length > 0 ? 
          allActiveCustomers.reduce((sum, c) => sum + c.totalAmount, 0) / 
          allActiveCustomers.reduce((sum, c) => sum + c.totalPurchases, 0) : 0,
        averageCustomerValue: allActiveCustomers.length > 0 ?
          allActiveCustomers.reduce((sum, c) => sum + c.totalAmount, 0) / allActiveCustomers.length : 0
      },
      tierSummary,
      topCustomers,
      retentionAnalysis,
      frequencyAnalysis,
      topLocations,
      dateRange: {
        start: dateFilter.createdAt?.gte || null,
        end: dateFilter.createdAt?.lte || dateFilter.createdAt?.lt || null,
        type: dateRange
      }
    }

    console.log('Customer report data generated:', {
      totalCustomers: customers.length,
      activeCustomers: allActiveCustomers.length,
      topCustomersCount: topCustomers.length
    })

    return NextResponse.json({
      success: true,
      data: reportData
    })

  } catch (error) {
    console.error('Error generating customer report:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to generate customer report',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
