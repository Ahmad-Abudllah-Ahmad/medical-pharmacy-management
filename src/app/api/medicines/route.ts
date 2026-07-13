import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/medicines - Fetch all medicines with their batches
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')
    const category = searchParams.get('category')
    const company = searchParams.get('company')
    const lowStock = searchParams.get('lowStock')

    const whereClause: Record<string, unknown> = {}

    if (search) {
      whereClause.OR = [
        { name: { contains: search } },
        { salt: { contains: search } }
      ]
    }

    if (category && category !== 'all') {
      whereClause.category = { name: category }
    }

    if (company && company !== 'all') {
      whereClause.company = { name: company }
    }

    const medicines = await prisma.medicine.findMany({
      where: whereClause,
      include: {
        company: true,
        category: true,
        batches: {
          // Get all batches for stock calculation
          orderBy: {
            expiryDate: 'asc'
          }
        }
      }
    })

    // Calculate total stock and filter batches for display
    const medicinesWithStock = medicines.map(medicine => {
      const totalStock = medicine.batches.reduce((sum, batch) => sum + batch.quantity, 0)
      
      // For display: only show active batches with stock > 0
      const activeBatches = medicine.batches.filter(batch => 
        batch.quantity > 0 && !batch.isExpired
      )
      
      return {
        ...medicine,
        batches: activeBatches, // Only show active batches in response
        totalStock,
        isLowStock: totalStock <= medicine.minStock,
        isOutOfStock: totalStock === 0 // Flag for out of stock medicines
      }
    }).filter(medicine => {
      if (lowStock === 'true') {
        return medicine.isLowStock
      }
      return true // Show all medicines including out of stock
    })

    return NextResponse.json({
      success: true,
      data: medicinesWithStock
    })
  } catch (error) {
    console.error('Error fetching medicines:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch medicines' },
      { status: 500 }
    )
  }
}

// POST /api/medicines - Create a new medicine
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      name,
      salt,
      type,
      companyId,
      categoryId,
      minStock,
      rackNo,
      description
    } = body

    // Check for existing medicine with same name and company to prevent duplicates
    const existingMedicine = await prisma.medicine.findFirst({
      where: {
        name: {
          equals: name.trim()
        },
        companyId: companyId
      },
      include: {
        company: true,
        category: true
      }
    })

    if (existingMedicine) {
      return NextResponse.json({
        success: false,
        error: `Medicine "${name}" from company "${existingMedicine.company.name}" already exists`
      }, { status: 409 })
    }

    const medicine = await prisma.medicine.create({
      data: {
        name: name.trim(),
        salt: salt?.trim() || null,
        type,
        companyId,
        categoryId,
        minStock: parseInt(minStock) || 10,
        rackNo: rackNo?.trim() || null,
        description: description?.trim() || null
      },
      include: {
        company: true,
        category: true,
        batches: true
      }
    })

    return NextResponse.json({
      success: true,
      data: medicine
    })
  } catch (error) {
    console.error('Error creating medicine:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create medicine' },
      { status: 500 }
    )
  }
}

// PUT /api/medicines/[id] - Update a medicine
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    const medicine = await prisma.medicine.update({
      where: { id },
      data: updateData,
      include: {
        company: true,
        category: true,
        batches: true
      }
    })

    return NextResponse.json({
      success: true,
      data: medicine
    })
  } catch (error) {
    console.error('Error updating medicine:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update medicine' },
      { status: 500 }
    )
  }
}

// DELETE /api/medicines/[id] - Delete a medicine
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Medicine ID is required' },
        { status: 400 }
      )
    }

    await prisma.medicine.delete({
      where: { id }
    })

    return NextResponse.json({
      success: true,
      message: 'Medicine deleted successfully'
    })
  } catch (error) {
    console.error('Error deleting medicine:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete medicine' },
      { status: 500 }
    )
  }
}
