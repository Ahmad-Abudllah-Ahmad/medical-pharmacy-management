import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/reports/sales - Fetch sales report data
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const dateRange = searchParams.get('dateRange') || 'month'
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // Calculate date ranges
    const now = new Date()
    let fromDate: Date
    let toDate: Date = now

    switch (dateRange) {
      case 'today':
        fromDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        break
      case 'week':
        fromDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        break
      case 'month':
        fromDate = new Date(now.getFullYear(), now.getMonth(), 1)
        break
      case 'quarter':
        const quarterStart = Math.floor(now.getMonth() / 3) * 3
        fromDate = new Date(now.getFullYear(), quarterStart, 1)
        break
      case 'year':
        fromDate = new Date(now.getFullYear(), 0, 1)
        break
      case 'custom':
        fromDate = startDate ? new Date(startDate) : new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
        toDate = endDate ? new Date(endDate) : now
        break
      default:
        fromDate = new Date(now.getFullYear(), now.getMonth(), 1)
    }

    console.log('Sales report date range:', { fromDate, toDate, dateRange })

    // Fetch sales data
    const sales = await prisma.sale.findMany({
      where: {
        date: {
          gte: fromDate,
          lte: toDate
        }
      },
      include: {
        customer: true,
        saleItems: {
          include: {
            medicine: {
              include: {
                company: true
              }
            },
            batch: true
          }
        }
      },
      orderBy: {
        date: 'desc'
      }
    })

    // Calculate summary statistics
    const totalSales = sales.reduce((sum, sale) => sum + sale.totalAmount, 0)
    const totalTransactions = sales.length
    const totalProfit = sales.reduce((sum, sale) => {
      return sum + sale.saleItems.reduce((itemSum, item) => {
        const profit = (item.rate - (item.batch?.purchasePrice || 0)) * item.quantity
        return itemSum + Math.max(0, profit)
      }, 0)
    }, 0)

    // Calculate daily, weekly, monthly breakdowns with proper date filtering
    const currentTime = new Date()
    const todayStart = new Date(currentTime.getFullYear(), currentTime.getMonth(), currentTime.getDate())
    const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000 - 1)
    
    const weekStart = new Date(currentTime.getTime() - 7 * 24 * 60 * 60 * 1000)
    const monthStart = new Date(currentTime.getFullYear(), currentTime.getMonth(), 1)

    // Fetch separate data for each period to ensure accuracy
    const [dailySalesData, weeklySalesData, monthlySalesData] = await Promise.all([
      // Daily sales (today only)
      prisma.sale.findMany({
        where: {
          date: {
            gte: todayStart,
            lte: todayEnd
          }
        },
        include: {
          saleItems: {
            include: {
              batch: true
            }
          }
        }
      }),
      // Weekly sales (last 7 days)
      prisma.sale.findMany({
        where: {
          date: {
            gte: weekStart,
            lte: currentTime
          }
        },
        include: {
          saleItems: {
            include: {
              batch: true
            }
          }
        }
      }),
      // Monthly sales (current month)
      prisma.sale.findMany({
        where: {
          date: {
            gte: monthStart,
            lte: currentTime
          }
        },
        include: {
          saleItems: {
            include: {
              batch: true
            }
          }
        }
      })
    ])

    const calculateStats = (salesData: any[]) => {
      const totalSales = salesData.reduce((sum, sale) => sum + sale.totalAmount, 0)
      const transactions = salesData.length
      const profit = salesData.reduce((sum, sale) => {
        return sum + sale.saleItems.reduce((itemSum, item) => {
          const profit = (item.rate - (item.batch?.purchasePrice || 0)) * item.quantity
          return itemSum + Math.max(0, profit)
        }, 0)
      }, 0)
      return { sales: totalSales, transactions, profit }
    }

    const dailyStats = calculateStats(dailySalesData)
    const weeklyStats = calculateStats(weeklySalesData)
    const monthlyStats = calculateStats(monthlySalesData)

    // Calculate top selling products based on the selected date range filter
    // This is the only part that should be affected by the report filters
    
    // Use a more direct approach to aggregate sale items with detailed tracking
    const productSalesMap = new Map<string, { 
      name: string; 
      quantity: number; 
      revenue: number;
      salesBreakdown: Array<{ saleId: string; date: string; quantity: number; total: number }>
    }>()
    
    // Aggregate all sale items across all sales in the selected date range
    for (const sale of sales) {
      if (sale.saleItems && Array.isArray(sale.saleItems)) {
        for (const item of sale.saleItems) {
          if (item.medicine && item.medicine.name) {
            const productName = item.medicine.name
            const quantity = Number(item.quantity) || 0
            const revenue = Number(item.total) || 0
            
            const saleBreakdown = {
              saleId: sale.id,
              date: sale.date.toISOString(),
              quantity: quantity,
              total: revenue
            }
            
            if (productSalesMap.has(productName)) {
              const existing = productSalesMap.get(productName)!
              existing.quantity += quantity
              existing.revenue += revenue
              existing.salesBreakdown.push(saleBreakdown)
            } else {
              productSalesMap.set(productName, {
                name: productName,
                quantity: quantity,
                revenue: revenue,
                salesBreakdown: [saleBreakdown]
              })
            }
          }
        }
      }
    }

    // Create clean top products list without breakdown for the response
    const topProducts = Array.from(productSalesMap.values())
      .map(product => ({
        name: product.name,
        quantity: product.quantity,
        revenue: product.revenue
      }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10)
    
    // For debugging: log the detailed breakdown for products with high quantities
    const debugProducts = Array.from(productSalesMap.values())
      .filter(product => product.quantity > 10)
    
    if (debugProducts.length > 0) {
      console.log('Products with high quantities (debugging):')
      debugProducts.forEach(product => {
        console.log(`${product.name}: ${product.quantity} total quantity from ${product.salesBreakdown.length} sales:`)
        product.salesBreakdown.forEach(breakdown => {
          console.log(`  - Sale ${breakdown.saleId} on ${breakdown.date}: ${breakdown.quantity} units, ${breakdown.total} revenue`)
        })
      })
    }

    return NextResponse.json({
      success: true,
      data: {
        summary: {
          totalSales,
          totalTransactions,
          totalProfit,
          averageOrderValue: totalTransactions > 0 ? totalSales / totalTransactions : 0
        },
        // Fixed periods - always show actual daily, weekly, monthly stats regardless of filters
        fixedPeriods: {
          daily: dailyStats,
          weekly: weeklyStats,
          monthly: monthlyStats
        },
        // Filtered periods - based on selected date range (for consistency with old structure)
        periods: {
          daily: dailyStats,
          weekly: weeklyStats,
          monthly: monthlyStats
        },
        // Top products - affected by report filters
        topProducts,
        dateRange: {
          from: fromDate,
          to: toDate,
          type: dateRange
        },
        salesCount: sales.length
      }
    })

  } catch (error) {
    console.error('Error fetching sales report:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch sales report' },
      { status: 500 }
    )
  }
}
