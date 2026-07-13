import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET /api/expiry - Fetch medicines approaching expiry
export async function GET(request: NextRequest) {
  try {
    console.log('Expiry API called')
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    
    const currentDate = new Date()
    
    // Get batches that are expiring or expired
    const futureDate = new Date()
    futureDate.setDate(currentDate.getDate() + 365) // 1 year ahead
    
    const batches = await prisma.batch.findMany({
      where: {
        quantity: { gt: 0 },
        expiryDate: { lte: futureDate }
      },
      include: {
        medicine: {
          include: {
            company: true
          }
        }
      },
      take: 100, // Limit results to prevent timeouts
      orderBy: {
        expiryDate: 'asc'
      }
    })
    
    // Transform batches to expected format
    const medicines = batches.map(batch => {
      const daysLeft = Math.ceil((new Date(batch.expiryDate).getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24))
      
      return {
        id: batch.id,
        name: batch.medicine.name,
        salt: batch.medicine.salt || '',
        batchNo: batch.batchNo,
        expiryDate: batch.expiryDate,
        quantity: batch.quantity,
        rackNo: batch.medicine.rackNo || '',
        purchasePrice: batch.purchasePrice || 0,
        salePrice: batch.salePrice || 0,
        daysLeft: daysLeft,
        status: daysLeft <= 0 ? 'expired' : daysLeft <= 30 ? 'critical' : daysLeft <= 60 ? 'warning' : daysLeft <= 180 ? 'caution' : 'good',
        company: {
          name: batch.medicine.company.name
        }
      }
    })
    
    // Filter by status if provided
    let filteredMedicines = medicines
    if (status && status !== 'all') {
      if (status === 'returned') {
        // Fetch medicines that have been returned to suppliers with detailed information
        const returnedItems = await prisma.return.findMany({
          where: {
            type: 'PURCHASE_RETURN',
            status: 'APPROVED'
          },
          include: {
            purchase: {
              include: {
                supplier: true
              }
            }
          },
          take: 100,
          orderBy: {
            date: 'desc'
          }
        })
        
        // Transform returned items to expected format with proper details
        const returnedMedicines: any[] = []
        for (const returnItem of returnedItems) {
          const purchase = (returnItem as any).purchase
          if (purchase) {
            // Fetch purchase items separately to get medicine and batch details
            const purchaseItems = await prisma.purchaseItem.findMany({
              where: {
                purchaseId: purchase.id
              },
              include: {
                medicine: {
                  include: {
                    company: true
                  }
                },
                batch: true // Include batch details for batchNo and expiryDate
              },
              take: 1 // Get first item for details
            })
            
            const purchaseItem = purchaseItems[0]
            const medicine = purchaseItem?.medicine
            const batch = purchaseItem?.batch
            
            // Create a returned medicine entry with all required fields
            returnedMedicines.push({
              id: returnItem.id,
              name: medicine?.name || `Returned Medicine (Invoice: ${purchase.invoiceNo})`,
              salt: returnItem.reason || medicine?.salt || '',
              batchNo: batch?.batchNo || 'N/A',
              expiryDate: batch?.expiryDate || returnItem.date,
              quantity: returnItem.quantity,
              rackNo: medicine?.rackNo || '',
              purchasePrice: purchaseItem?.rate || (returnItem.amount / returnItem.quantity),
              salePrice: purchaseItem?.rate || (returnItem.amount / returnItem.quantity),
              daysLeft: 0, // Already returned
              status: 'returned',
              company: {
                name: medicine?.company?.name || purchase.supplier?.name || 'Unknown Supplier'
              },
              // Additional fields for returned items that frontend expects
              returnDate: returnItem.date,
              returnReason: returnItem.reason,
              returnAmount: returnItem.amount,
              purchaseInvoice: {
                invoiceNo: purchase.invoiceNo,
                date: purchase.date,
                totalAmount: purchase.totalAmount,
                paidAmount: purchase.paidAmount,
                balanceAmount: purchase.balanceAmount,
                paymentStatus: purchase.paymentStatus,
                remarks: purchase.remarks
              }
            })
          }
        }
        
        filteredMedicines = returnedMedicines
      } else {
        filteredMedicines = medicines.filter(med => med.status === status)
      }
    }
    
    return NextResponse.json({
      success: true,
      data: filteredMedicines
    })
    
  } catch (error) {
    console.error('Error fetching expiry data:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch expiry data' },
      { status: 500 }
    )
  }
}

// POST /api/expiry - Handle bulk actions on expiring medicines
export async function POST(request: NextRequest) {
  try {
    const { action, batchIds, reason } = await request.json()
    
    if (!action || !batchIds || !Array.isArray(batchIds)) {
      return NextResponse.json(
        { success: false, error: 'Invalid request data' },
        { status: 400 }
      )
    }
    
    let result: any[] = []
    
    switch (action) {
      case 'return':
        // Mark batches as returned (set quantity to 0 and isExpired to true)
        result = await Promise.all(
          batchIds.map(batchId =>
            prisma.batch.update({
              where: { id: batchId },
              data: {
                quantity: 0,
                isExpired: true
              }
            })
          )
        )
        break
        
      case 'discount':
        // Apply 20% discount to batches
        result = await Promise.all(
          batchIds.map(batchId =>
            prisma.batch.update({
              where: { id: batchId },
              data: {
                salePrice: {
                  multiply: 0.8 // 20% discount
                }
              }
            })
          )
        )
        break
        
      default:
        return NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        )
    }
    
    return NextResponse.json({
      success: true,
      message: `Successfully ${action}ed ${batchIds.length} batches`,
      data: result
    })
    
  } catch (error) {
    console.error('Error processing bulk action:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to process bulk action' },
      { status: 500 }
    )
  }
}
