import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const dateRange = searchParams.get('dateRange') || 'month'

    // Calculate date range
    let start = new Date()
    let end = new Date()

    if (startDate && endDate) {
      start = new Date(startDate)
      end = new Date(endDate)
    } else {
      // Default ranges based on dateRange parameter
      const now = new Date()
      end = now
      
      switch (dateRange) {
        case 'today':
          start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
          break
        case 'week':
          start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          break
        case 'month':
          start = new Date(now.getFullYear(), now.getMonth(), 1)
          break
        case 'quarter':
          const quarter = Math.floor(now.getMonth() / 3)
          start = new Date(now.getFullYear(), quarter * 3, 1)
          break
        case 'year':
          start = new Date(now.getFullYear(), 0, 1)
          break
        default:
          start = new Date(now.getFullYear(), now.getMonth(), 1)
      }
    }

    // Get detailed expenses with proper field names and payment status
    const detailedExpenses = await prisma.expense.findMany({
      where: {
        date: {
          gte: start,
          lte: end
        }
      },
      orderBy: { date: 'desc' },
      select: {
        id: true,
        title: true,
        amount: true,
        category: true,
        description: true,
        date: true,
        createdAt: true,
        updatedAt: true
      }
    })

    // Calculate summary statistics
    const totalExpenses = detailedExpenses.length
    const totalAmount = detailedExpenses.reduce((sum, expense) => sum + expense.amount, 0)
    const averageExpense = totalExpenses > 0 ? totalAmount / totalExpenses : 0

    // Get unique categories
    const categories = [...new Set(detailedExpenses.map(expense => expense.category || 'Uncategorized'))]
    const totalCategories = categories.length

    // Category breakdown
    const categoryBreakdown = categories.map(category => {
      const categoryExpenses = detailedExpenses.filter(expense => (expense.category || 'Uncategorized') === category)
      const categoryTotal = categoryExpenses.reduce((sum, expense) => sum + expense.amount, 0)
      return {
        category,
        totalAmount: categoryTotal,
        count: categoryExpenses.length,
        percentage: totalAmount > 0 ? (categoryTotal / totalAmount) * 100 : 0
      }
    }).sort((a, b) => b.totalAmount - a.totalAmount)

    // For simplicity, since the schema doesn't have payment tracking,
    // we'll treat all expenses as 'recorded' (basic expense tracking)
    const paymentStatus = {
      paid: {
        count: totalExpenses,
        amount: totalAmount
      },
      pending: {
        count: 0,
        amount: 0
      },
      partial: {
        count: 0,
        amount: 0,
        remaining: 0
      }
    }

    // Monthly trends (last 6 months)
    const monthlyTrends: Array<{month: string; totalExpenses: number; totalAmount: number}> = []
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(end.getFullYear(), end.getMonth() - i, 1)
      const monthEnd = new Date(end.getFullYear(), end.getMonth() - i + 1, 0)
      
      const monthExpenses = detailedExpenses.filter(expense => {
        const expenseDate = new Date(expense.date)
        return expenseDate >= monthStart && expenseDate <= monthEnd
      })

      monthlyTrends.push({
        month: monthStart.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        totalExpenses: monthExpenses.length,
        totalAmount: monthExpenses.reduce((sum, expense) => sum + expense.amount, 0)
      })
    }

    // Get purchase invoices for accurate payment status lookup
    const purchaseInvoices = await prisma.purchase.findMany({
      where: {
        date: {
          gte: start,
          lte: end
        }
      }
    })

    // Format expenses for display with accurate payment status extraction
    const formattedExpenses = detailedExpenses.map(expense => {
      const description = expense.description || expense.title || 'No description'
      let paymentStatus = 'PAID' // Default status
      let remainingAmount = 0
      
      // For Purchase Invoice payments, use actual invoice data for accuracy
      if (expense.category === 'Purchase Invoices') {
        // Extract invoice number from title
        const invoiceMatch = expense.title.match(/Invoice ([^\s]+)/)
        if (invoiceMatch) {
          const invoiceNo = invoiceMatch[1]
          // Find the corresponding invoice to get actual payment data
          const relatedInvoice = purchaseInvoices.find(inv => inv.invoiceNo === invoiceNo)
          
          if (relatedInvoice) {
            if (relatedInvoice.balanceAmount > 0) {
              paymentStatus = 'PARTIAL'
              remainingAmount = relatedInvoice.balanceAmount
            } else {
              paymentStatus = 'PAID'
              remainingAmount = 0
            }
          } else {
            // Fallback: check description for explicit status
            if (description.includes('(Fully Paid)') || description.includes('Full Payment')) {
              paymentStatus = 'PAID'
              remainingAmount = 0
            } else if (description.includes('Remaining: PKR')) {
              const remainingMatch = description.match(/Remaining: PKR ([\d,]+\.?\d*)/)
              remainingAmount = remainingMatch ? parseFloat(remainingMatch[1].replace(/,/g, '')) : 0
              paymentStatus = 'PARTIAL'
            } else {
              // Default for purchase invoices without clear data
              paymentStatus = 'PARTIAL'
              remainingAmount = 0
            }
          }
        } else {
          // Can't extract invoice number, use description parsing
          if (description.includes('(Fully Paid)') || description.includes('Full Payment')) {
            paymentStatus = 'PAID'
            remainingAmount = 0
          } else {
            paymentStatus = 'PARTIAL'
            remainingAmount = 0
          }
        }
      } else {
        // For non-purchase invoice expenses, use description parsing
        if (description.includes('Remaining: PKR')) {
          const remainingMatch = description.match(/Remaining: PKR ([\d,]+\.?\d*)/)
          remainingAmount = remainingMatch ? parseFloat(remainingMatch[1].replace(/,/g, '')) : 0
          paymentStatus = 'PARTIAL'
        } else if (description.includes('Fully Paid') || description.includes('Full Payment')) {
          paymentStatus = 'PAID'
          remainingAmount = 0
        } else {
          // Default for other categories
          paymentStatus = 'PAID'
          remainingAmount = 0
        }
      }
      
      return {
        id: expense.id,
        title: expense.title,
        type: expense.category || 'Uncategorized',
        description: description,
        amount: expense.amount,
        date: expense.date.toLocaleDateString(),
        paymentStatus: paymentStatus,
        remainingAmount: remainingAmount
      }
    })

    const reportData = {
      summary: {
        totalExpenses,
        totalCategories,
        averageExpense,
        totalPayments: totalExpenses,
        pendingPayments: 0,
        paidAmount: totalAmount,
        pendingAmount: 0
      },
      expenses: formattedExpenses,
      categoryBreakdown,
      monthlyTrends,
      paymentStatus
    }

    return NextResponse.json({
      success: true,
      data: reportData,
      dateRange: {
        start: start.toISOString(),
        end: end.toISOString()
      }
    })

  } catch (error) {
    console.error('Error generating expense report:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to generate expense report' },
      { status: 500 }
    )
  }
}
