import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/sales - Fetch all sales with filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const customerId = searchParams.get('customerId')
    const userId = searchParams.get('userId')
    const limit = parseInt(searchParams.get('limit') || '50')

    const whereClause: Record<string, unknown> = {}

    if (startDate && endDate) {
      whereClause.date = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      }
    }

    if (customerId) {
      whereClause.customerId = customerId
    }

    if (userId) {
      whereClause.userId = userId
    }

    const sales = await prisma.sale.findMany({
      where: whereClause,
      include: {
        user: {
          select: { id: true, name: true, email: true }
        },
        customer: {
          select: { id: true, name: true, phone: true }
        },
        saleItems: {
          include: {
            medicine: {
              select: { id: true, name: true, salt: true }
            },
            batch: {
              select: { id: true, batchNo: true, expiryDate: true }
            }
          }
        }
      },
      orderBy: {
        date: 'desc'
      },
      take: limit
    })

    return NextResponse.json({
      success: true,
      data: sales
    })
  } catch (error) {
    console.error('Error fetching sales:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch sales' },
      { status: 500 }
    )
  }
}

// POST /api/sales - Create a new sale
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      userId,
      customerId,
      items,
      discount,
      discountType,
      paymentMode,
      paidAmount,
      remarks
    } = body

    // Generate invoice number
    const invoiceNo = `INV-${Date.now()}`

    // Calculate totals
    let subtotal = 0
    const saleItems: any[] = []

    for (const item of items) {
      const batch = await prisma.batch.findUnique({
        where: { id: item.batchId }
      })

      if (!batch || batch.quantity < item.quantity) {
        return NextResponse.json(
          { success: false, error: `Insufficient stock for batch ${batch?.batchNo}` },
          { status: 400 }
        )
      }

      const itemTotal = item.quantity * item.rate
      subtotal += itemTotal

      saleItems.push({
        medicineId: item.medicineId,
        batchId: item.batchId,
        quantity: item.quantity,
        rate: item.rate,
        discount: item.discount || 0,
        gstAmount: itemTotal * 0.18, // 18% GST
        total: itemTotal
      })
    }

    const discountAmount = discountType === 'percent' 
      ? (subtotal * discount) / 100 
      : discount
    const gstAmount = (subtotal - discountAmount) * 0.18
    const totalAmount = subtotal - discountAmount + gstAmount
    
    // Calculate payment status and amounts
    const finalPaidAmount = paidAmount || totalAmount
    const finalBalanceAmount = totalAmount - finalPaidAmount
    const paymentStatus = finalBalanceAmount > 0 ? 'PARTIAL' : 'PAID'

    // Create sale with optimized transaction
    const sale = await prisma.$transaction(async (tx) => {
      // Create the sale
      const newSale = await tx.sale.create({
        data: {
          invoiceNo,
          userId,
          customerId,
          subtotal,
          discount: discountAmount,
          discountType: discountType || 'FLAT',
          gstAmount,
          totalAmount,
          paidAmount: finalPaidAmount,
          balanceAmount: finalBalanceAmount,
          paymentMode: paymentMode || 'CASH',
          paymentStatus: paymentStatus as any,
          remarks,
          saleItems: {
            create: saleItems
          }
        }
      })

      // Batch update stock quantities
      const batchUpdates = items.map(item => 
        tx.batch.update({
          where: { id: item.batchId },
          data: {
            quantity: {
              decrement: item.quantity
            }
          }
        })
      )

      // Batch create stock movements
      const stockMovements = items.map(item => ({
        batchId: item.batchId,
        type: 'OUT' as const,
        quantity: -item.quantity,
        reason: 'Sale',
        referenceId: newSale.id
      }))

      // Execute batch operations
      await Promise.all([
        ...batchUpdates,
        tx.stockMovement.createMany({
          data: stockMovements
        })
      ])

      // Update customer stats if customer exists
      if (customerId) {
        await tx.customer.update({
          where: { id: customerId },
          data: {
            totalSpent: {
              increment: totalAmount
            },
            totalVisits: {
              increment: 1
            }
          }
        })
      }

      return newSale
    }, {
      timeout: 10000 // Increase timeout to 10 seconds
    })

    return NextResponse.json({
      success: true,
      data: sale
    })
  } catch (error) {
    console.error('Error creating sale:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create sale' },
      { status: 500 }
    )
  }
}

// GET /api/sales/stats - Get sales statistics
export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'today'

    let startDate: Date
    const endDate = new Date()

    switch (period) {
      case 'today':
        startDate = new Date()
        startDate.setHours(0, 0, 0, 0)
        break
      case 'week':
        startDate = new Date()
        startDate.setDate(startDate.getDate() - 7)
        break
      case 'month':
        startDate = new Date()
        startDate.setMonth(startDate.getMonth() - 1)
        break
      default:
        startDate = new Date()
        startDate.setHours(0, 0, 0, 0)
    }

    const stats = await prisma.sale.aggregate({
      where: {
        date: {
          gte: startDate,
          lte: endDate
        }
      },
      _sum: {
        totalAmount: true,
        gstAmount: true
      },
      _count: {
        id: true
      }
    })

    const topSellingMedicines = await prisma.saleItem.groupBy({
      by: ['medicineId'],
      where: {
        sale: {
          date: {
            gte: startDate,
            lte: endDate
          }
        }
      },
      _sum: {
        quantity: true,
        total: true
      },
      orderBy: {
        _sum: {
          quantity: 'desc'
        }
      },
      take: 5
    })

    return NextResponse.json({
      success: true,
      data: {
        totalSales: stats._sum.totalAmount || 0,
        totalGST: stats._sum.gstAmount || 0,
        totalTransactions: stats._count.id || 0,
        topSellingMedicines
      }
    })
  } catch (error) {
    console.error('Error fetching sales stats:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch sales statistics' },
      { status: 500 }
    )
  }
}
