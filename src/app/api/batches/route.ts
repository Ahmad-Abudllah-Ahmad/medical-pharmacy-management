import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/batches - Fetch all batches or batches for a specific medicine
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const medicineId = searchParams.get('medicineId')
    
    const whereClause: { medicineId?: string } = {}
    if (medicineId) {
      whereClause.medicineId = medicineId
    }
    
    const batches = await prisma.batch.findMany({
      where: whereClause,
      include: {
        medicine: true
      },
      orderBy: {
        expiryDate: 'asc'
      }
    })
    
    return NextResponse.json({
      success: true,
      data: batches
    })
  } catch (error) {
    console.error('Error fetching batches:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch batches' },
      { status: 500 }
    )
  }
}

// POST /api/batches - Create a new batch
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      medicineId,
      batchNo,
      quantity,
      purchaseRate,
      saleRate,
      expiryDate
    } = body
    
    // Validate required fields
    if (!medicineId) {
      return NextResponse.json(
        { success: false, error: 'Medicine ID is required' },
        { status: 400 }
      )
    }
    
    if (!batchNo) {
      return NextResponse.json(
        { success: false, error: 'Batch number is required' },
        { status: 400 }
      )
    }
    
    if (quantity === undefined || quantity < 0) {
      return NextResponse.json(
        { success: false, error: 'Valid quantity is required' },
        { status: 400 }
      )
    }
    
    // Check if medicine exists
    const medicine = await prisma.medicine.findUnique({
      where: { id: medicineId }
    })
    
    if (!medicine) {
      return NextResponse.json(
        { success: false, error: 'Medicine not found' },
        { status: 404 }
      )
    }
    
    const batch = await prisma.batch.create({
      data: {
        medicineId,
        batchNo,
        quantity: parseInt(quantity.toString()),
        purchasePrice: purchaseRate ? parseFloat(purchaseRate.toString()) : 0,
        salePrice: saleRate ? parseFloat(saleRate.toString()) : 0,
        expiryDate: expiryDate ? new Date(expiryDate) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // Default to 1 year from now
        isExpired: false
      },
      include: {
        medicine: true
      }
    })
    
    return NextResponse.json({
      success: true,
      data: batch
    })
  } catch (error) {
    console.error('Error creating batch:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create batch' },
      { status: 500 }
    )
  }
}

// PUT /api/batches - Update a batch
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Batch ID is required' },
        { status: 400 }
      )
    }
    
    // Check if batch exists
    const existingBatch = await prisma.batch.findUnique({
      where: { id }
    })
    
    if (!existingBatch) {
      return NextResponse.json(
        { success: false, error: 'Batch not found' },
        { status: 404 }
      )
    }
    
    // Process numeric fields
    if (updateData.quantity !== undefined) {
      updateData.quantity = parseInt(updateData.quantity.toString())
    }
    
    if (updateData.purchaseRate !== undefined) {
      updateData.purchaseRate = parseFloat(updateData.purchaseRate.toString())
    }
    
    if (updateData.saleRate !== undefined) {
      updateData.saleRate = parseFloat(updateData.saleRate.toString())
    }
    
    if (updateData.expiryDate) {
      updateData.expiryDate = new Date(updateData.expiryDate)
    }
    
    const batch = await prisma.batch.update({
      where: { id },
      data: updateData,
      include: {
        medicine: true
      }
    })
    
    return NextResponse.json({
      success: true,
      data: batch
    })
  } catch (error) {
    console.error('Error updating batch:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update batch' },
      { status: 500 }
    )
  }
}

// DELETE /api/batches - Delete a batch
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Batch ID is required' },
        { status: 400 }
      )
    }
    
    // Check if batch exists
    const existingBatch = await prisma.batch.findUnique({
      where: { id }
    })
    
    if (!existingBatch) {
      return NextResponse.json(
        { success: false, error: 'Batch not found' },
        { status: 404 }
      )
    }
    
    await prisma.batch.delete({
      where: { id }
    })
    
    return NextResponse.json({
      success: true,
      message: 'Batch deleted successfully'
    })
  } catch (error) {
    console.error('Error deleting batch:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete batch' },
      { status: 500 }
    )
  }
}
