import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// PUT /api/expenses/[id] - Update expense
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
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

    // Check if expense exists
    const existingExpense = await prisma.expense.findUnique({
      where: { id }
    })

    if (!existingExpense) {
      return NextResponse.json(
        { success: false, error: 'Expense not found' },
        { status: 404 }
      )
    }

    // Check for duplicate expense (same title, amount, and date) excluding current expense
    const expenseDate = date ? new Date(date) : new Date()
    const duplicateExpense = await prisma.expense.findFirst({
      where: {
        title: title.trim(),
        amount,
        date: expenseDate,
        NOT: { id }
      }
    })

    if (duplicateExpense) {
      return NextResponse.json(
        { success: false, error: 'An expense with the same title, amount, and date already exists' },
        { status: 409 }
      )
    }

    const updatedExpense = await prisma.expense.update({
      where: { id },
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
      message: 'Expense updated successfully',
      expense: updatedExpense
    })
  } catch (error) {
    console.error('Error updating expense:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update expense' },
      { status: 500 }
    )
  }
}

// DELETE /api/expenses/[id] - Delete expense
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Check if expense exists
    const existingExpense = await prisma.expense.findUnique({
      where: { id }
    })

    if (!existingExpense) {
      return NextResponse.json(
        { success: false, error: 'Expense not found' },
        { status: 404 }
      )
    }

    await prisma.expense.delete({
      where: { id }
    })

    return NextResponse.json({
      success: true,
      message: 'Expense deleted successfully'
    })
  } catch (error) {
    console.error('Error deleting expense:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete expense' },
      { status: 500 }
    )
  }
}

// GET /api/expenses/[id] - Get single expense
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const expense = await prisma.expense.findUnique({
      where: { id }
    })

    if (!expense) {
      return NextResponse.json(
        { success: false, error: 'Expense not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      expense
    })
  } catch (error) {
    console.error('Error fetching expense:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch expense' },
      { status: 500 }
    )
  }
}
