import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/returns - List customer returns only
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const status = searchParams.get('status')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const search = searchParams.get('search')

    const skip = (page - 1) * limit

    // Build where clause - only customer returns (SALE_RETURN)
    const where: Record<string, any> = {
      type: 'SALE_RETURN' // Only customer returns
    }
    
    if (status) {
      where.status = status
    }
    
    if (startDate || endDate) {
      where.date = {}
      if (startDate) where.date.gte = new Date(startDate)
      if (endDate) where.date.lte = new Date(endDate)
    }
    
    if (search) {
      where.reason = { contains: search }
    }

    const [returns, total] = await Promise.all([
      prisma.return.findMany({
        where,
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
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.return.count({ where })
    ])

    return NextResponse.json({
      returns,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })

  } catch (error) {
    console.error('Error fetching customer returns:', error)
    return NextResponse.json(
      { error: 'Failed to fetch customer returns' },
      { status: 500 }
    )
  }
}

// POST /api/returns - Create new customer return
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('POST /api/returns - Request body:', body)
    
    const {
      saleId,
      reason,
      quantity,
      amount
    } = body

    // Validate required fields
    if (!saleId || !reason || !quantity || quantity <= 0) {
      console.log('Validation failed - missing required fields')
      return NextResponse.json(
        { error: 'Missing required fields: saleId, reason, quantity' },
        { status: 400 }
      )
    }

    // Verify sale exists - search by invoice number if it looks like an invoice, otherwise by ID
    console.log('Looking for sale with ID/Invoice:', saleId)
    
    let sale
    if (saleId.startsWith('INV-')) {
      // Search by invoice number
      console.log('Searching by invoice number:', saleId)
      sale = await prisma.sale.findFirst({
        where: { invoiceNo: saleId },
        include: {
          customer: true,
          saleItems: {
            include: {
              medicine: true,
              batch: true
            }
          }
        }
      })
    } else {
      // Search by sale ID
      console.log('Searching by sale ID:', saleId)
      sale = await prisma.sale.findUnique({
        where: { id: saleId },
        include: {
          customer: true,
          saleItems: {
            include: {
              medicine: true,
              batch: true
            }
          }
        }
      })
    }

    if (!sale) {
      console.log('Sale not found with ID:', saleId)
      return NextResponse.json(
        { error: 'Sale not found' },
        { status: 404 }
      )
    }
    
    console.log('Sale found:', sale.id, 'with', sale.saleItems.length, 'items')

    // Calculate return amount if not provided
    const returnAmount = amount || (sale.totalAmount * (quantity / sale.saleItems.reduce((sum, item) => sum + item.quantity, 0)))
    
    console.log('Creating return with data:', {
      type: 'SALE_RETURN',
      saleId: sale.id, // Use the actual sale ID from the found sale
      reason: reason,
      quantity: quantity,
      amount: returnAmount,
      status: 'APPROVED' // Auto-approve for immediate stock update
    })

    // Create customer return and update stock in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create customer return
      const returnRecord = await tx.return.create({
        data: {
          type: 'SALE_RETURN',
          sale: {
            connect: { id: sale.id }
          },
          reason: reason,
          quantity: quantity,
          amount: returnAmount,
          status: 'APPROVED' // Auto-approve and update stock immediately
        }
      })
      
      console.log('Return created successfully:', returnRecord.id)
      
      // Immediately update stock - add returned quantity back to original batches
      for (const saleItem of sale.saleItems) {
        // Calculate proportional return quantity for this sale item
        const totalSaleQuantity = sale.saleItems.reduce((sum, item) => sum + item.quantity, 0)
        const itemReturnQuantity = Math.round((saleItem.quantity / totalSaleQuantity) * quantity)
        
        if (itemReturnQuantity > 0) {
          console.log(`Adding ${itemReturnQuantity} units back to batch ${saleItem.batchId}`)
          
          // Check current batch quantity before update
          const currentBatch = await tx.batch.findUnique({
            where: { id: saleItem.batchId },
            select: { quantity: true, batchNo: true, medicine: { select: { name: true } } }
          })
          console.log(`Current batch ${currentBatch?.batchNo} (${currentBatch?.medicine?.name}) quantity: ${currentBatch?.quantity}`)
          
          // Add quantity back to the original batch
          const updatedBatch = await tx.batch.update({
            where: { id: saleItem.batchId },
            data: {
              quantity: { increment: itemReturnQuantity }
            },
            select: { quantity: true, batchNo: true, medicine: { select: { name: true } } }
          })
          
          console.log(`Updated batch ${updatedBatch.batchNo} (${updatedBatch.medicine?.name}) new quantity: ${updatedBatch.quantity}`)

          // Create stock movement for audit trail
          await tx.stockMovement.create({
            data: {
              batchId: saleItem.batchId,
              type: 'IN', // Stock coming back in
              quantity: itemReturnQuantity,
              reason: `Customer return - ${reason}`,
              referenceId: returnRecord.id
            }
          })
        }
      }
      
      return returnRecord
    }, {
      timeout: 10000 // 10 second timeout
    })
    
    console.log('Return processed and stock updated successfully')
    return NextResponse.json(result, { status: 201 })

  } catch (error) {
    console.error('Error creating customer return:', error)
    return NextResponse.json(
      { error: 'Failed to create customer return' },
      { status: 500 }
    )
  }
}

// PATCH /api/returns - Process customer return (approve/reject)
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, action } = body

    if (!id || !action) {
      return NextResponse.json(
        { error: 'Missing required fields: id, action' },
        { status: 400 }
      )
    }

    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be approve or reject' },
        { status: 400 }
      )
    }

    // Get return details
    const returnRecord = await prisma.return.findUnique({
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

    if (!returnRecord) {
      return NextResponse.json(
        { error: 'Return not found' },
        { status: 404 }
      )
    }

    if (returnRecord.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'Return has already been processed' },
        { status: 400 }
      )
    }

    if (returnRecord.type !== 'SALE_RETURN') {
      return NextResponse.json(
        { error: 'Only customer returns (SALE_RETURN) are allowed' },
        { status: 400 }
      )
    }

    // Process customer return with transaction
    const result = await prisma.$transaction(async (tx) => {
      // Update return status
      const updatedReturn = await tx.return.update({
        where: { id },
        data: {
          status: action === 'approve' ? 'APPROVED' : 'REJECTED'
        }
      })

      // If approved, add returned quantity back to the original batches
      if (action === 'approve' && returnRecord.sale) {
        // Find the sale items and add quantity back to their batches
        for (const saleItem of returnRecord.sale.saleItems) {
          // Calculate proportional return quantity for this sale item
          const totalSaleQuantity = returnRecord.sale.saleItems.reduce((sum, item) => sum + item.quantity, 0)
          const itemReturnQuantity = Math.round((saleItem.quantity / totalSaleQuantity) * returnRecord.quantity)
          
          if (itemReturnQuantity > 0) {
            // Add quantity back to the original batch
            await tx.batch.update({
              where: { id: saleItem.batchId },
              data: {
                quantity: { increment: itemReturnQuantity }
              }
            })

            // Create stock movement for audit trail
            await tx.stockMovement.create({
              data: {
                batchId: saleItem.batchId,
                type: 'IN', // Stock coming back in
                quantity: itemReturnQuantity,
                reason: `Customer return - ${returnRecord.reason}`,
                referenceId: returnRecord.id
              }
            })
          }
        }
      }

      return updatedReturn
    }, {
      timeout: 10000 // 10 second timeout
    })

    return NextResponse.json(result)

  } catch (error) {
    console.error('Error processing customer return:', error)
    return NextResponse.json(
      { error: 'Failed to process customer return' },
      { status: 500 }
    )
  }
}

// DELETE /api/returns - Delete customer return (only if pending)
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Return ID is required' },
        { status: 400 }
      )
    }

    // Check if return exists and is pending
    const returnRecord = await prisma.return.findUnique({
      where: { id }
    })

    if (!returnRecord) {
      return NextResponse.json(
        { error: 'Return not found' },
        { status: 404 }
      )
    }

    if (returnRecord.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'Can only delete pending customer returns' },
        { status: 400 }
      )
    }

    if (returnRecord.type !== 'SALE_RETURN') {
      return NextResponse.json(
        { error: 'Only customer returns (SALE_RETURN) can be deleted' },
        { status: 400 }
      )
    }

    // Delete customer return
    await prisma.return.delete({
      where: { id }
    })

    return NextResponse.json({ message: 'Customer return deleted successfully' })

  } catch (error) {
    console.error('Error deleting customer return:', error)
    return NextResponse.json(
      { error: 'Failed to delete customer return' },
      { status: 500 }
    )
  }
}
