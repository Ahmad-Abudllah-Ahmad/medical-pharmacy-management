import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function GET(request: NextRequest) {
  try {
    // Fetch outstanding purchase invoices (where balanceAmount > 0)
    const outstandingInvoices = await prisma.purchase.findMany({
      where: {
        balanceAmount: {
          gt: 0 // Greater than 0 means there's still outstanding balance
        }
      },
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
            contactPerson: true,
            email: true,
            phone: true
          }
        }
      },
      orderBy: {
        date: 'desc' // Most recent first
      }
    })

    // Calculate payment status based on paid vs total amounts
    const invoicesWithStatus = outstandingInvoices.map(invoice => {
      let paymentStatus = 'PENDING'
      
      if (invoice.paidAmount >= invoice.totalAmount) {
        paymentStatus = 'PAID'
      } else if (invoice.paidAmount > 0) {
        paymentStatus = 'PARTIAL'
      } else {
        // Check if invoice is overdue (more than 30 days old)
        const daysDiff = Math.floor((Date.now() - new Date(invoice.date).getTime()) / (1000 * 60 * 60 * 24))
        if (daysDiff > 30) {
          paymentStatus = 'OVERDUE'
        }
      }

      return {
        ...invoice,
        paymentStatus
      }
    })

    return NextResponse.json({
      success: true,
      invoices: invoicesWithStatus,
      count: invoicesWithStatus.length
    })

  } catch (error) {
    console.error('Error fetching outstanding purchase invoices:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch outstanding invoices' },
      { status: 500 }
    )
  }
}
