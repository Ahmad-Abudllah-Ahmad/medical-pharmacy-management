import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// PUT /api/returns/[id] - Update return details
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  try {
    
    if (!id) {
      return NextResponse.json({ error: 'Return ID is required' }, { status: 400 })
    }

    const body = await request.json()
    const { reason, quantity, amount } = body
    
    console.log('PUT /api/returns/[id] - Update request:', { id, body })

    // Find the existing return
    const existingReturn = await prisma.return.findUnique({
      where: { id },
      include: {
        sale: {
          include: {
            saleItems: {
              include: {
                medicine: true,
                batch: true
              }
            }
          }
        }
      }
    })

    if (!existingReturn) {
      return NextResponse.json({ error: 'Return not found' }, { status: 404 })
    }

    // Only allow updates to pending returns
    if (existingReturn.status !== 'PENDING') {
      return NextResponse.json({ error: 'Cannot update processed returns' }, { status: 400 })
    }

    // Only allow updates to customer returns
    if (existingReturn.type !== 'SALE_RETURN') {
      return NextResponse.json({ error: 'Can only update customer returns' }, { status: 400 })
    }

    // Update the return
    const updatedReturn = await prisma.return.update({
      where: { id },
      data: {
        reason: reason || existingReturn.reason,
        quantity: quantity !== undefined ? quantity : existingReturn.quantity,
        amount: amount !== undefined ? amount : existingReturn.amount
      },
      include: {
        sale: {
          include: {
            customer: true,
            saleItems: {
              include: {
                medicine: true,
                batch: true
              }
            }
          }
        }
      }
    })

    console.log('Return updated successfully:', updatedReturn.id)
    return NextResponse.json(updatedReturn, { status: 200 })

  } catch (error) {
    console.error('Error updating return:', error)
    return NextResponse.json({ error: 'Failed to update return' }, { status: 500 })
  }
}

// DELETE /api/returns/[id] - Delete specific return
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params

    if (!id) {
      return NextResponse.json({ error: 'Return ID is required' }, { status: 400 })
    }

    // Check if return exists and is pending
    const returnRecord = await prisma.return.findUnique({
      where: { id }
    })

    if (!returnRecord) {
      return NextResponse.json({ error: 'Return not found' }, { status: 404 })
    }

    if (returnRecord.status !== 'PENDING') {
      return NextResponse.json({ error: 'Can only delete pending returns' }, { status: 400 })
    }

    if (returnRecord.type !== 'SALE_RETURN') {
      return NextResponse.json({ error: 'Can only delete customer returns' }, { status: 400 })
    }

    // Delete return
    await prisma.return.delete({
      where: { id }
    })

    console.log('Return deleted successfully:', id)
    return NextResponse.json({ message: 'Return deleted successfully' })

  } catch (error) {
    console.error('Error deleting return:', error)
    return NextResponse.json({ error: 'Failed to delete return' }, { status: 500 })
  }
}
