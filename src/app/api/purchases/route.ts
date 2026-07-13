import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/purchases - List purchases with filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const supplierId = searchParams.get('supplierId')
    const status = searchParams.get('status')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const search = searchParams.get('search')

    const skip = (page - 1) * limit

    // Build where clause
    const where: any = {
      // Exclude fully returned purchases from active list
      NOT: {
        remarks: 'FULLY_RETURNED - All items returned to supplier'
      }
    }
    
    if (supplierId) {
      where.supplierId = supplierId
    }
    
    if (status) {
      where.paymentStatus = status
    }
    
    if (startDate || endDate) {
      where.date = {}
      if (startDate) where.date.gte = new Date(startDate)
      if (endDate) where.date.lte = new Date(endDate)
    }
    
    if (search) {
      where.OR = [
        { invoiceNo: { contains: search } },
        { supplier: { name: { contains: search } } }
      ]
    }

    const [purchases, total] = await Promise.all([
      prisma.purchase.findMany({
        where,
        include: {
          supplier: true,
          purchaseItems: {
            include: {
              medicine: true,
              batch: true
            }
          }
        },
        orderBy: {
          date: 'desc'
        },
        skip,
        take: limit
      }),
      prisma.purchase.count({ where })
    ])

    return NextResponse.json({
      purchases: purchases.map(p => ({
        ...p,
        items: p.purchaseItems.filter(item => {
          // Exclude items that have been returned to supplier (batch with quantity: 0 and isExpired: true)
          return !(item.batch && item.batch.quantity === 0 && item.batch.isExpired)
        })
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    })
  } catch (error) {
    console.error('Error fetching purchases:', error)
    return NextResponse.json(
      { error: 'Failed to fetch purchases' },
      { status: 500 }
    )
  }
}

// POST /api/purchases - Create a new purchase
export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const { invoiceNo, date, supplierId, paymentStatus, paidAmount, totalAmount, notes, items } = data
    
    // Validate required fields
    if (!invoiceNo || !date || !items || !items.length) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }
    
    // Find or create default user for system operations
    let userId = data.userId
    if (!userId) {
      const systemUser = await prisma.user.findFirst({
        where: { email: 'system@chugtaimedical.com' }
      }) || await prisma.user.create({
        data: {
          name: 'System',
          email: 'system@chugtaimedical.com',
          role: 'ADMIN',
          password: 'system123' // Adding required password field
        }
      })
      userId = systemUser.id
    }
    
    // Ensure totalAmount is valid and calculate total if not provided
    let validTotalAmount = totalAmount
    if (!validTotalAmount || isNaN(validTotalAmount)) {
      // Calculate from items if available
      validTotalAmount = items.reduce((sum: number, item: any) => {
        const itemTotal = (item.quantity || 0) * (item.rate || 0)
        return sum + (isNaN(itemTotal) ? 0 : itemTotal)
      }, 0)
    }
    
    // Calculate balance amount with valid total
    const balanceAmount = validTotalAmount - (paidAmount || 0)
    
    // Use a transaction for all database operations
    const result = await prisma.$transaction(async (tx) => {
      // Create the purchase record
      const purchase = await tx.purchase.create({
        data: {
          invoiceNo,
          date: new Date(date),
          supplierId,
          userId,
          paymentStatus: paymentStatus || 'PENDING',
          paidAmount: paidAmount || 0,
          totalAmount: validTotalAmount, // Use validated total amount
          balanceAmount,
          subtotal: validTotalAmount, // Use validated total amount for subtotal
          remarks: notes || '' // Ensure remarks is never undefined
        }
      })
      
      // Create purchase items and update/create batches
      for (const item of items) {
        const { medicineId, medicineName, batchNo, quantity, rate, salePrice, expiryDate, salt, type, companyId, categoryId, minStock, rackNo } = item

        // Validate required fields
        if ((!medicineId && !medicineName) || !batchNo || !quantity || !rate) {
          throw new Error(`Missing required fields in purchase item: medicineId/name=${medicineId || medicineName}, batchNo=${batchNo}, quantity=${quantity}, rate=${rate}`)
        }

        // Validate and parse expiry date
        const parsedExpiryDate = new Date(expiryDate)
        if (isNaN(parsedExpiryDate.getTime())) {
          throw new Error(`Invalid expiry date: ${expiryDate}`)
        }
        
        // Find existing medicine or create new one if needed
        let actualMedicineId = medicineId
        
        if (medicineId.startsWith('temp-') || medicineId.startsWith('medicine-')) {
          // Try to find an existing medicine by name
          if (medicineName) {
            const existingMedicine = await tx.medicine.findFirst({
              where: { name: { equals: medicineName } }
            })
            
            if (existingMedicine) {
              actualMedicineId = existingMedicine.id
              console.log(`Found existing medicine: ${medicineName}, id: ${actualMedicineId}`)
            } else {
              // Get category and company - either from the item or create defaults
              let actualCategoryId = categoryId;
              let actualCompanyId = companyId;
              
              if (!actualCategoryId) {
                const defaultCategory = await tx.category.findFirst() ||
                  await tx.category.create({
                    data: { name: 'General' }
                  });
                actualCategoryId = defaultCategory.id;
              }
              
              if (!actualCompanyId) {
                const defaultCompany = await tx.company.findFirst() ||
                  await tx.company.create({
                    data: { name: 'Unknown Manufacturer' }
                  });
                actualCompanyId = defaultCompany.id;
              }
              
              // Create the new medicine with all available details
              const newMedicine = await tx.medicine.create({
                data: {
                  name: medicineName,
                  salt: salt || '',
                  type: type || 'TABLET',
                  companyId: actualCompanyId,
                  categoryId: actualCategoryId,
                  minStock: minStock || 10,
                  rackNo: rackNo || ''
                }
              })
              
              actualMedicineId = newMedicine.id
              console.log(`Created new medicine: ${medicineName}, id: ${actualMedicineId}`)
            }
          } else {
            throw new Error('Medicine name is required when creating a new medicine')
          }
        }
        
        // Find or create batch with special handling for 0 stock medicines
        let batchId = '';
        
        // First, check if there's an existing batch with the same batch number
        const existingBatch = await tx.batch.findFirst({
          where: {
            medicineId: actualMedicineId,
            batchNo: { equals: batchNo }
          }
        })
        
        if (existingBatch) {
          // Update existing batch - add quantity and update expiry date
          const updatedBatch = await tx.batch.update({
            where: { id: existingBatch.id },
            data: {
              quantity: existingBatch.quantity + quantity,
              expiryDate: parsedExpiryDate,
              purchasePrice: rate,
              salePrice: salePrice || (rate * 1.2),
              isExpired: false // Reset expired status when new stock arrives
            }
          })
          batchId = updatedBatch.id;
        } else {
          // Check if there are any 0 stock batches for this medicine (returned medicines)
          const zeroStockBatch = await tx.batch.findFirst({
            where: {
              medicineId: actualMedicineId,
              quantity: 0
            },
            orderBy: {
              updatedAt: 'desc' // Get the most recently updated 0 stock batch
            }
          })
          
          if (zeroStockBatch) {
            // Update the 0 stock batch with new stock and expiry date
            const updatedBatch = await tx.batch.update({
              where: { id: zeroStockBatch.id },
              data: {
                batchNo, // Update to new batch number
                quantity: quantity, // Set to new quantity
                expiryDate: parsedExpiryDate, // Update to new expiry date
                purchasePrice: rate,
                salePrice: salePrice || (rate * 1.2),
                isExpired: false // Reset expired status
              }
            })
            batchId = updatedBatch.id;
          } else {
            // Create new batch (normal case)
            const newBatch = await tx.batch.create({
              data: {
                medicineId: actualMedicineId,
                batchNo,
                quantity,
                expiryDate: parsedExpiryDate,
                purchasePrice: rate,
                salePrice: salePrice || (rate * 1.2)
              }
            })
            batchId = newBatch.id;
          }
        }
        
        // Create purchase item with batchId
        await tx.purchaseItem.create({
          data: {
            purchaseId: purchase.id,
            medicineId: actualMedicineId,
            batchId, // Using batchId instead of batchNo
            quantity,
            rate,
            total: quantity * rate
          }
        })
      }
      
      return purchase
    }, {
      timeout: 15000 // 15 second timeout for Prisma Accelerate compliance
    })
    
    return NextResponse.json(result)
  } catch (error) {
    console.error('Error creating purchase:', error)
    return NextResponse.json(
      { error: `Failed to create purchase: ${error instanceof Error ? error.message : 'Unknown error'}` },
      { status: 500 }
    )
  }
}

// PATCH /api/purchases/stats - Get purchase statistics
export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    const where: any = {}
    if (startDate || endDate) {
      where.date = {}
      if (startDate) where.date.gte = new Date(startDate)
      if (endDate) where.date.lte = new Date(endDate)
    }

    const [
      totalPurchases,
      totalAmount,
      pendingPayments,
      topSuppliers
    ] = await Promise.all([
      prisma.purchase.count({ where }),
      
      prisma.purchase.aggregate({
        where,
        _sum: { totalAmount: true }
      }),
      
      prisma.purchase.aggregate({
        where: { ...where, paymentStatus: 'PENDING' },
        _sum: { totalAmount: true }
      }),
      
      prisma.purchase.groupBy({
        by: ['supplierId'],
        where,
        _sum: { totalAmount: true },
        orderBy: {
          _sum: {
            totalAmount: 'desc'
          }
        },
        take: 5
      })
    ])
    
    // Get supplier names for the top suppliers
    const supplierIds = topSuppliers.map(s => s.supplierId)
    const suppliers = await prisma.supplier.findMany({
      where: { id: { in: supplierIds } },
      select: { id: true, name: true }
    })
    
    const topSuppliersWithNames = topSuppliers.map(supplier => ({
      ...supplier,
      name: suppliers.find(s => s.id === supplier.supplierId)?.name || 'Unknown'
    }))

    return NextResponse.json({
      totalPurchases,
      totalAmount: totalAmount._sum.totalAmount || 0,
      pendingPayments: pendingPayments._sum.totalAmount || 0,
      topSuppliers: topSuppliersWithNames
    })

  } catch (error) {
    console.error('Error fetching purchase stats:', error)
    return NextResponse.json(
      { error: 'Failed to fetch statistics' },
      { status: 500 }
    )
  }
}

// DELETE /api/purchases - Delete a purchase by ID
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    
    if (!id) {
      return NextResponse.json(
        { error: 'Purchase ID is required' },
        { status: 400 }
      )
    }
    
    // Use a transaction to delete purchase items and the purchase
    await prisma.$transaction(async (tx) => {
      // First, delete all purchase items associated with this purchase
      await tx.purchaseItem.deleteMany({
        where: { purchaseId: id }
      })
      
      // Then delete the purchase itself
      await tx.purchase.delete({
        where: { id }
      })
    })
    
    return NextResponse.json({ message: 'Purchase deleted successfully' })
  } catch (error) {
    console.error('Error deleting purchase:', error)
    return NextResponse.json(
      { error: `Failed to delete purchase: ${error instanceof Error ? error.message : 'Unknown error'}` },
      { status: 500 }
    )
  }
}
