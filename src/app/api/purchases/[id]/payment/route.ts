import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Await params before accessing properties (Next.js 15+ requirement)
    const { id } = await params
    const body = await request.json()
    const { amount, remarks, date } = body

    // Validate required fields
    if (!amount || amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'Payment amount is required and must be greater than 0' },
        { status: 400 }
      )
    }

    // Find the purchase invoice (using string ID)
    const purchase = await prisma.purchase.findUnique({
      where: { id: id } // Use string ID directly, no parseInt
    })

    if (!purchase) {
      return NextResponse.json(
        { success: false, error: 'Purchase invoice not found' },
        { status: 404 }
      )
    }

    // Validate payment amount doesn't exceed balance
    const paymentAmount = parseFloat(amount)
    if (paymentAmount > purchase.balanceAmount) {
      return NextResponse.json(
        { success: false, error: 'Payment amount cannot exceed outstanding balance' },
        { status: 400 }
      )
    }

    // Calculate new amounts after payment
    const newPaidAmount = purchase.paidAmount + paymentAmount
    const newBalanceAmount = purchase.totalAmount - newPaidAmount

    // Determine new payment status
    let newPaymentStatus = 'PENDING'
    if (newBalanceAmount <= 0) {
      newPaymentStatus = 'PAID'
    } else if (newPaidAmount > 0) {
      newPaymentStatus = 'PARTIAL'
    }

    // Update the purchase record
    const updatedPurchase = await prisma.purchase.update({
      where: { id: id }, // Use string ID directly
      data: {
        paidAmount: newPaidAmount,
        balanceAmount: Math.max(0, newBalanceAmount), // Ensure balance doesn't go negative
        paymentStatus: newPaymentStatus as any,
        updatedAt: new Date()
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
      }
    })

    // Get supplier name from the original purchase query with supplier included
    const purchaseWithSupplier = await prisma.purchase.findUnique({
      where: { id: id },
      include: {
        supplier: {
          select: {
            name: true
          }
        }
      }
    })

    // Create descriptive text based on payment status
    let paymentDescription = `Payment to ${purchaseWithSupplier?.supplier?.name || 'Supplier'} for invoice ${purchase.invoiceNo}`
    
    if (newPaymentStatus === 'PAID') {
      paymentDescription += ' (Fully Paid)'
    } else if (newPaymentStatus === 'PARTIAL') {
      paymentDescription += ` (Partial Payment - Remaining: PKR ${Math.max(0, newBalanceAmount).toLocaleString()})`
    }
    
    if (remarks) {
      paymentDescription += `. ${remarks}`
    }

    // Create an expense record for this payment
    await prisma.expense.create({
      data: {
        title: `Payment for Invoice ${purchase.invoiceNo}`,
        amount: paymentAmount,
        category: 'Purchase Invoices',
        description: paymentDescription,
        date: date ? new Date(date) : new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Payment recorded successfully',
      data: {
        purchase: updatedPurchase,
        paymentAmount,
        newPaidAmount,
        newBalanceAmount: Math.max(0, newBalanceAmount),
        paymentStatus: newPaymentStatus
      }
    })

  } catch (error) {
    console.error('Error processing purchase payment:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to process payment' },
      { status: 500 }
    )
  }
}
