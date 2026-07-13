import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// TypeScript interfaces for Prisma query results
interface BatchWithMedicine {
  medicine: {
    name: string
    company: {
      name: string
    }
  }
  batchNo: string
  expiryDate: Date | null
  quantity: number
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const role = searchParams.get('role') || 'ADMIN'
    const orgId = searchParams.get('orgId') || 'default-org'
    const orgType = searchParams.get('orgType') || 'PHARMACY'

    console.log(`Dashboard API called: role=${role}, orgId=${orgId}, orgType=${orgType}`)

    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfYesterday = new Date(now)
    startOfYesterday.setDate(startOfYesterday.getDate() - 1)
    startOfYesterday.setHours(0, 0, 0, 0)
    const endOfYesterday = new Date(startOfYesterday)
    endOfYesterday.setHours(23, 59, 59, 999)
    const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)

    // Add timeout wrapper for database operations
    const withTimeout = <T>(promise: Promise<T>, timeoutMs: number = 8000): Promise<T> => {
      return Promise.race([
        promise,
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Database query timeout')), timeoutMs)
        )
      ])
    }

    // ==========================================================
    // 1. PLATFORM ADMIN DASHBOARD VIEW
    // ==========================================================
    if (orgType === 'PLATFORM') {
      const [
        totalPharmacies,
        totalDistributors,
        totalMeds,
        totalDemandsCount
      ] = await withTimeout(Promise.all([
        prisma.organization.count({ where: { type: 'PHARMACY' } }),
        prisma.organization.count({ where: { type: 'DISTRIBUTOR' } }),
        prisma.medicine.count(),
        prisma.purchaseOrder.count()
      ]))

      const recentDemands = await withTimeout(prisma.purchaseOrder.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { pharmacy: true }
      }))

      const recallAlerts = await withTimeout(prisma.batch.findMany({
        where: { isRecalled: true },
        take: 5,
        include: { medicine: { include: { company: true } } }
      }))

      const systemVolume = await withTimeout(prisma.purchaseOrder.aggregate({
        _sum: { estimatedTotal: true }
      }))

      const dashboardData = {
        stats: {
          totalMedicines: totalMeds,
          totalCategories: totalPharmacies, // Map category count to total pharmacies
          totalCompanies: totalDistributors, // Map company count to total distributors
          totalCustomers: totalPharmacies,
          totalSuppliers: totalDemandsCount,
          todaySales: systemVolume._sum.estimatedTotal || 0,
          todayTransactions: totalDemandsCount,
          yesterdaySales: 0,
          salesTrend: 0,
          trendDirection: 'neutral',
          weeklySales: systemVolume._sum.estimatedTotal || 0,
          weeklyTransactions: totalDemandsCount,
          monthlySales: systemVolume._sum.estimatedTotal || 0,
          monthlyTransactions: totalDemandsCount,
          lowStockItems: 0,
          expiringItems: recallAlerts.length
        },
        recentSales: recentDemands.map(d => ({
          id: d.poNumber,
          customer: d.pharmacy?.name || 'Pharmacy Client',
          amount: d.estimatedTotal,
          time: d.createdAt,
          paymentMethod: d.status
        })),
        expiringMedicines: recallAlerts.map(b => ({
          name: b.medicine.name,
          company: b.medicine.company.name,
          batch: b.batchNo,
          expiry: b.expiryDate,
          quantity: b.quantity,
          daysLeft: b.isRecalled ? 0 : Math.ceil((new Date(b.expiryDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        })),
        lowStockMedicines: [],
        topSellingMedicines: []
      }

      return NextResponse.json({ success: true, data: dashboardData })
    }

    // ==========================================================
    // 2. DISTRIBUTOR DASHBOARD VIEW
    // ==========================================================
    if (orgType === 'DISTRIBUTOR') {
      // If delivery rider, construct custom rider dashboard
      if (role === 'DELIVERY_RIDER') {
        const activeRoutes = await withTimeout(prisma.deliveryRoute.findMany({
          where: { riderId: orgId }, // Or search by user ID, for simplicity we look up organization/rider
          take: 5,
          orderBy: { routeDate: 'desc' }
        }))

        const pendingOrders = await withTimeout(prisma.purchaseOrder.count({
          where: { distributorOrgId: orgId, status: 'DISPATCHED' }
        }))

        const completedOrders = await withTimeout(prisma.purchaseOrder.count({
          where: { distributorOrgId: orgId, status: 'DELIVERED' }
        }))

        const dashboardData = {
          stats: {
            totalMedicines: 0,
            totalCategories: activeRoutes.length,
            totalCompanies: 0,
            totalCustomers: pendingOrders,
            totalSuppliers: completedOrders,
            todaySales: 0,
            todayTransactions: activeRoutes.length,
            yesterdaySales: 0,
            salesTrend: 0,
            trendDirection: 'neutral',
            weeklySales: 0,
            weeklyTransactions: 0,
            monthlySales: 0,
            monthlyTransactions: 0,
            lowStockItems: pendingOrders,
            expiringItems: completedOrders
          },
          recentSales: activeRoutes.map(r => ({
            id: `ROUTE-${r.id.slice(-5).toUpperCase()}`,
            customer: `Stops: ${r.totalStops}`,
            amount: r.totalDistance || 15.4,
            time: r.routeDate,
            paymentMethod: r.status
          })),
          expiringMedicines: [],
          lowStockMedicines: [],
          topSellingMedicines: []
        }

        return NextResponse.json({ success: true, data: dashboardData })
      }

      // Standard Distributor Admin/Manager
      const [
        totalWarehouseMeds,
        connectedPharmaciesCount,
        pendingConnectionsCount,
        pendingDemandsCount
      ] = await withTimeout(Promise.all([
        prisma.warehouseStock.count({ where: { organizationId: orgId } }),
        prisma.networkLink.count({ where: { distributorId: orgId, status: 'APPROVED' } }),
        prisma.networkLink.count({ where: { distributorId: orgId, status: 'PENDING' } }),
        prisma.purchaseOrder.count({ where: { distributorOrgId: orgId, status: 'SUBMITTED' } })
      ]))

      const todayOrders = await withTimeout(prisma.purchaseOrder.aggregate({
        where: {
          distributorOrgId: orgId,
          createdAt: { gte: startOfDay }
        },
        _sum: { estimatedTotal: true },
        _count: true
      }))

      const lowWarehouseStock = await withTimeout(prisma.warehouseStock.findMany({
        where: {
          organizationId: orgId,
          availableQty: { lt: 200 } // wholesale low threshold is higher
        },
        take: 5
      }))

      const expiringWarehouseStock = await withTimeout(prisma.warehouseStock.findMany({
        where: {
          organizationId: orgId,
          expiryDate: { lte: thirtyDaysFromNow }
        },
        take: 5
      }))

      const recentDemands = await withTimeout(prisma.purchaseOrder.findMany({
        where: { distributorOrgId: orgId },
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { pharmacy: true }
      }))

      const dashboardData = {
        stats: {
          totalMedicines: totalWarehouseMeds,
          totalCategories: connectedPharmaciesCount,
          totalCompanies: pendingConnectionsCount,
          totalCustomers: connectedPharmaciesCount,
          totalSuppliers: pendingDemandsCount,
          todaySales: todayOrders._sum.estimatedTotal || 0,
          todayTransactions: todayOrders._count || 0,
          yesterdaySales: 0,
          salesTrend: 0,
          trendDirection: 'neutral',
          weeklySales: 0,
          weeklyTransactions: 0,
          monthlySales: 0,
          monthlyTransactions: 0,
          lowStockItems: lowWarehouseStock.length,
          expiringItems: expiringWarehouseStock.length
        },
        recentSales: recentDemands.map(d => ({
          id: d.poNumber,
          customer: d.pharmacy?.name || 'Pharmacy Client',
          amount: d.estimatedTotal,
          time: d.createdAt,
          paymentMethod: d.status
        })),
        expiringMedicines: expiringWarehouseStock.map(b => ({
          name: `Batch: ${b.batchNo}`,
          company: 'Warehouse Expiry',
          batch: b.batchNo,
          expiry: b.expiryDate,
          quantity: b.availableQty,
          daysLeft: Math.ceil((new Date(b.expiryDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        })),
        lowStockMedicines: lowWarehouseStock.map(w => ({
          name: `Warehouse Item: ${w.batchNo}`,
          company: 'Warehouse Stock',
          currentStock: w.availableQty,
          minStock: 200,
          status: w.availableQty < 100 ? 'critical' : 'low'
        })),
        topSellingMedicines: []
      }

      return NextResponse.json({ success: true, data: dashboardData })
    }

    // ==========================================================
    // 3. RETAIL PHARMACY DASHBOARD VIEW (WITH DATA ISOLATION)
    // ==========================================================
    const [
      totalMedicines,
      totalCategories,
      totalCompanies,
      totalCustomers,
      totalSuppliers
    ] = await withTimeout(Promise.all([
      prisma.medicine.count({ where: { organizationId: orgId } }),
      prisma.category.count(),
      prisma.company.count(),
      prisma.customer.count({ where: { organizationId: orgId } }),
      prisma.supplier.count({ where: { organizationId: orgId } })
    ]))

    const [todaySales, yesterdaySales, weeklySales, monthlySales] = await withTimeout(Promise.all([
      prisma.sale.aggregate({
        where: {
          organizationId: orgId,
          createdAt: {
            gte: startOfDay
          }
        },
        _sum: {
          totalAmount: true
        },
        _count: true
      }),
      prisma.sale.aggregate({
        where: {
          organizationId: orgId,
          createdAt: {
            gte: startOfYesterday,
            lte: endOfYesterday
          }
        },
        _sum: {
          totalAmount: true
        },
        _count: true
      }),
      prisma.sale.aggregate({
        where: {
          organizationId: orgId,
          createdAt: {
            gte: startOfWeek
          }
        },
        _sum: {
          totalAmount: true
        },
        _count: true
      }),
      prisma.sale.aggregate({
        where: {
          organizationId: orgId,
          createdAt: {
            gte: startOfMonth
          }
        },
        _sum: {
          totalAmount: true
        },
        _count: true
      })
    ]))

    // Get recent sales isolated to pharmacy
    const recentSalesRaw = await withTimeout(prisma.sale.findMany({
      where: { organizationId: orgId },
      take: 5,
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        customer: true
      }
    }))

    const recentSales = recentSalesRaw.map((sale) => ({
      id: sale.invoiceNo || `#${sale.id}`,
      customer: sale.customer?.name || 'Walk-in Customer',
      amount: sale.totalAmount,
      time: sale.createdAt,
      paymentMethod: sale.paymentMode,
      originalId: sale.id
    }))

    // Get expiring medicines (next 30 days) isolated
    const expiringMedicines = await withTimeout(prisma.batch.findMany({
      where: {
        organizationId: orgId,
        quantity: {
          gt: 0
        },
        expiryDate: {
          gte: now,
          lte: thirtyDaysFromNow
        }
      },
      take: 5,
      orderBy: {
        expiryDate: 'asc'
      },
      include: {
        medicine: {
          include: {
            company: true
          }
        }
      }
    }))

    // Low stock calculation isolated
    const lowStockMedicines = await withTimeout(prisma.medicine.findMany({
      where: { organizationId: orgId },
      take: 50,
      include: {
        company: true,
        batches: {
          where: {
            quantity: {
              gt: 0
            }
          },
          select: {
            quantity: true
          }
        }
      }
    }))

    const lowStockFiltered = lowStockMedicines
      .map(medicine => {
        const totalStock = medicine.batches.reduce((sum, batch) => sum + batch.quantity, 0)
        const minStock = medicine.minStock || 10
        return {
          ...medicine,
          totalStock,
          isLowStock: totalStock <= minStock
        }
      })
      .filter(medicine => medicine.isLowStock)
      .slice(0, 5)

    const lowStockCount = lowStockFiltered.length
    const expiringCount = expiringMedicines.length

    // Top selling medicines (isolated by checking sale items belonging to sales of orgId)
    const topSellingMedicines = await withTimeout(prisma.saleItem.groupBy({
      by: ['medicineId'],
      where: {
        sale: {
          organizationId: orgId
        }
      },
      _sum: {
        quantity: true,
        total: true
      },
      orderBy: {
        _sum: {
          total: 'desc'
        }
      },
      take: 5
    }))

    const topMedicinesWithDetails = await withTimeout(Promise.all(
      topSellingMedicines.map(async (item) => {
        const medicine = await prisma.medicine.findUnique({
          where: { id: item.medicineId },
          include: { company: true }
        })
        
        return {
          medicine,
          totalQuantity: item._sum.quantity || 0,
          totalRevenue: item._sum.total || 0,
          medicineId: item.medicineId
        }
      })
    ))

    const validTopMedicines = topMedicinesWithDetails
      .filter(item => item.medicine !== null)

    const todaySalesAmount = todaySales._sum.totalAmount || 0
    const yesterdaySalesAmount = yesterdaySales._sum.totalAmount || 0
    let salesTrend = 0
    let trendDirection = 'neutral'
    
    if (yesterdaySalesAmount > 0) {
      salesTrend = ((todaySalesAmount - yesterdaySalesAmount) / yesterdaySalesAmount) * 100
      trendDirection = salesTrend > 0 ? 'up' : salesTrend < 0 ? 'down' : 'neutral'
    } else if (todaySalesAmount > 0) {
      salesTrend = 100
      trendDirection = 'up'
    }

    const dashboardData = {
      stats: {
        totalMedicines,
        totalCategories: totalCategories,
        totalCompanies: totalCompanies,
        totalCustomers,
        totalSuppliers,
        todaySales: todaySalesAmount,
        todayTransactions: todaySales._count || 0,
        yesterdaySales: yesterdaySalesAmount,
        salesTrend: Math.round(salesTrend * 10) / 10,
        trendDirection,
        weeklySales: weeklySales._sum.totalAmount || 0,
        weeklyTransactions: weeklySales._count || 0,
        monthlySales: monthlySales._sum.totalAmount || 0,
        monthlyTransactions: monthlySales._count || 0,
        lowStockItems: lowStockCount,
        expiringItems: expiringCount
      },
      recentSales: recentSales,
      expiringMedicines: expiringMedicines.map(batch => ({
        name: (batch as BatchWithMedicine).medicine.name,
        company: (batch as BatchWithMedicine).medicine.company.name,
        batch: batch.batchNo,
        expiry: batch.expiryDate,
        quantity: batch.quantity,
        daysLeft: Math.ceil((new Date(batch.expiryDate!).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      })),
      lowStockMedicines: lowStockFiltered.map(medicine => ({
        name: medicine.name,
        company: medicine.company.name,
        currentStock: medicine.totalStock,
        minStock: medicine.minStock || 10,
        status: medicine.totalStock < 5 ? 'critical' : 'low'
      })),
      topSellingMedicines: validTopMedicines.map(item => ({
        name: item.medicine?.name || 'Unknown',
        company: item.medicine?.company?.name || 'Unknown',
        quantity: item.totalQuantity,
        revenue: item.totalRevenue,
        medicineId: item.medicineId
      }))
    }

    return NextResponse.json({
      success: true,
      data: dashboardData
    })

  } catch (error) {
    console.error('Error generating dashboard data:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to generate dashboard data',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
