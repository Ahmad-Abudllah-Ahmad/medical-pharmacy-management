import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/expenses - Get all expenses
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    
    const where: any = {}
    
    // Filter by category if provided
    if (category && category !== 'all') {
      where.category = category
    }
    
    // Filter by date range if provided
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      }
    } else if (startDate) {
      where.date = {
        gte: new Date(startDate)
      }
    } else if (endDate) {
      where.date = {
        lte: new Date(endDate)
      }
    }

    const expenses = await prisma.expense.findMany({
      where,
      orderBy: {
        date: 'desc'
      }
    })

    // Calculate summary statistics
    const totalAmount = expenses.reduce((sum, expense) => sum + expense.amount, 0)
    const thisMonth = expenses.filter(expense => {
      const expenseDate = new Date(expense.date)
      const now = new Date()
      return expenseDate.getMonth() === now.getMonth() && 
             expenseDate.getFullYear() === now.getFullYear()
    })
    const thisMonthAmount = thisMonth.reduce((sum, expense) => sum + expense.amount, 0)
    
    const categories = [...new Set(expenses.map(e => e.category).filter(Boolean))]

    return NextResponse.json({
      success: true,
      expenses,
      summary: {
        totalExpenses: expenses.length,
        totalAmount,
        thisMonth: thisMonth.length,
        thisMonthAmount,
        categories: categories.length
      }
    })
  } catch (error) {
    console.error('Error fetching expenses:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch expenses' },
      { status: 500 }
    )
  }
}

// POST /api/expenses - Create new expense
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title, amount, category, description, date } = body

    // Validation
    if (!title || typeof title !== 'string' || title.trim() === '') {
      return NextResponse.json(
        { success: false, error: 'Title is required' },
        { status: 400 }
      )
    }

    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'Valid amount is required' },
        { status: 400 }
      )
    }

    // Check for duplicate expense (same title, amount, and date)
    const expenseDate = date ? new Date(date) : new Date()
    const existingExpense = await prisma.expense.findFirst({
      where: {
        title: title.trim(),
        amount,
        date: expenseDate
      }
    })

    if (existingExpense) {
      return NextResponse.json(
        { success: false, error: 'An expense with the same title, amount, and date already exists' },
        { status: 409 }
      )
    }

    const expense = await prisma.expense.create({
      data: {
        title: title.trim(),
        amount,
        category: category && category.trim() !== '' ? category.trim() : null,
        description: description && description.trim() !== '' ? description.trim() : null,
        date: expenseDate
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Expense created successfully',
      expense
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating expense:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create expense' },
      { status: 500 }
    )
  }
}
