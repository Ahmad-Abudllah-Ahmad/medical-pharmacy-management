import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/suppliers - List suppliers with filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search')

    const skip = (page - 1) * limit

    // Build where clause
    const where: {
      OR?: Array<{
        name?: { contains: string }
        contactPerson?: { contains: string }
        phone?: { contains: string }
        email?: { contains: string }
      }>
      status?: string
    } = {}
    
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { contactPerson: { contains: search } },
        { phone: { contains: search } },
        { email: { contains: search } }
      ]
    }

    const [suppliers, total] = await Promise.all([
      prisma.supplier.findMany({
        where,
        include: {
          purchases: {
            select: {
              id: true,
              totalAmount: true,
              date: true,
              paymentStatus: true
            },
            orderBy: { date: 'desc' },
            take: 5
          },
          _count: {
            select: { purchases: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.supplier.count({ where })
    ])

    // Calculate stats for each supplier
    const suppliersWithStats = await Promise.all(
      suppliers.map(async (supplier) => {
        const [totalPurchased, pendingPayments, lastPurchase] = await Promise.all([
          prisma.purchase.aggregate({
            where: { supplierId: supplier.id },
            _sum: { totalAmount: true }
          }),
          prisma.purchase.aggregate({
            where: { 
              supplierId: supplier.id,
              paymentStatus: { in: ['PENDING', 'PARTIAL'] }
            },
            _sum: { totalAmount: true }
          }),
          prisma.purchase.findFirst({
            where: { supplierId: supplier.id },
            orderBy: { date: 'desc' },
            select: { date: true }
          })
        ])

        return {
          ...supplier,
          status: 'ACTIVE', // Default status since column doesn't exist in DB
          totalPurchases: totalPurchased._sum.totalAmount || 0,
          totalOutstanding: pendingPayments._sum.totalAmount || 0,
          lastPurchaseDate: lastPurchase?.date || null,
          purchaseCount: supplier._count.purchases
        }
      })
    )

    return NextResponse.json({
      suppliers: suppliersWithStats,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })

  } catch (error) {
    console.error('Error fetching suppliers:', error)
    return NextResponse.json(
      { error: 'Failed to fetch suppliers' },
      { status: 500 }
    )
  }
}

// POST /api/suppliers - Create new supplier
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      name,
      contactPerson,
      phone,
      email,
      address,
      gstNumber,
      paymentTerms = 'NET_30',
      creditDays = 30
    } = body

    // Validate required fields
    if (!name || !contactPerson || !phone) {
      return NextResponse.json(
        { error: 'Name, contact person, and phone are required' },
        { status: 400 }
      )
    }

    // Check if supplier with same phone already exists (if phone is provided)
    if (phone) {
      const existingSupplier = await prisma.supplier.findFirst({
        where: { phone }
      })

      if (existingSupplier) {
        return NextResponse.json(
          { error: 'Supplier with this phone number already exists' },
          { status: 400 }
        )
      }
    }

    const supplier = await prisma.supplier.create({
      data: {
        name,
        contactPerson: contactPerson || null,
        phone: phone || null,
        email: email || null,
        address: address || null,
        gstNumber: gstNumber || null,
        paymentTerms: paymentTerms || null,
        creditDays: creditDays || 30
      }
    })

    // Add status field to response for frontend compatibility
    const supplierWithStatus = {
      ...supplier,
      status: 'ACTIVE'
    }

    return NextResponse.json(supplierWithStatus, { status: 201 })

  } catch (error) {
    console.error('Error creating supplier:', error)
    return NextResponse.json(
      { error: 'Failed to create supplier', details: (error as Error).message },
      { status: 500 }
    )
  }
}

// PUT /api/suppliers - Update supplier
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      id,
      name,
      contactPerson,
      phone,
      email,
      address,
      gstNumber,
      paymentTerms,
      creditDays
    } = body

    if (!id) {
      return NextResponse.json(
        { error: 'Supplier ID is required' },
        { status: 400 }
      )
    }

    // Check if supplier exists
    const existingSupplier = await prisma.supplier.findUnique({
      where: { id }
    })

    if (!existingSupplier) {
      return NextResponse.json(
        { error: 'Supplier not found' },
        { status: 404 }
      )
    }

    // Check if phone is being changed and if it conflicts with another supplier
    if (phone && phone !== existingSupplier.phone) {
      const phoneConflict = await prisma.supplier.findFirst({
        where: { phone }
      })

      if (phoneConflict) {
        return NextResponse.json(
          { error: 'Another supplier with this phone number already exists' },
          { status: 400 }
        )
      }
    }

    const supplier = await prisma.supplier.update({
      where: { id },
      data: {
        name,
        contactPerson: contactPerson || null,
        phone: phone || null,
        email: email || null,
        address: address || null,
        gstNumber: gstNumber || null,
        paymentTerms: paymentTerms || null,
        creditDays: creditDays || 30
      }
    })

    // Add status field to response for frontend compatibility
    const supplierWithStatus = {
      ...supplier,
      status: 'ACTIVE'
    }

    return NextResponse.json(supplierWithStatus)

  } catch (error) {
    console.error('Error updating supplier:', error)
    return NextResponse.json(
      { error: 'Failed to update supplier' },
      { status: 500 }
    )
  }
}

// DELETE /api/suppliers - Delete supplier
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Supplier ID is required' },
        { status: 400 }
      )
    }

    // Check if supplier has any purchases
    const purchasesCount = await prisma.purchase.count({
      where: { supplierId: id }
    })

    if (purchasesCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete supplier with existing purchase records' },
        { status: 400 }
      )
    }

    await prisma.supplier.delete({
      where: { id }
    })

    return NextResponse.json({ message: 'Supplier deleted successfully' })

  } catch (error) {
    console.error('Error deleting supplier:', error)
    return NextResponse.json(
      { error: 'Failed to delete supplier' },
      { status: 500 }
    )
  }
}
