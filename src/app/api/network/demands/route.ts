import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/network/demands - Get demands and low stock alerts
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const orgId = searchParams.get('orgId') || 'default-org'
    const view = searchParams.get('view') || 'pharmacy' // 'pharmacy' or 'distributor'
    const type = searchParams.get('type') // 'alerts' or 'history'

    if (type === 'alerts') {
      // Find all medicines where total stock is less than 5 pieces
      const medicines = await prisma.medicine.findMany({
        where: { organizationId: orgId },
        include: {
          batches: {
            where: {
              isExpired: false,
              isRecalled: false
            }
          },
          company: true
        }
      })

      // Get all active approved connections for this pharmacy to filter available distributors
      const approvedLinks = await prisma.networkLink.findMany({
        where: {
          pharmacyId: orgId,
          status: 'APPROVED'
        },
        include: {
          distributor: true
        }
      })

      const approvedDistributors = approvedLinks.map(link => link.distributor)

      const alerts: any[] = []

      for (const med of medicines) {
        const currentStock = med.batches.reduce((sum, b) => sum + b.quantity, 0)
        if (currentStock >= 5) continue

        // Calculate sales in the last 30 days to compute suggested qty based on sales velocity
        const thirtyDaysAgo = new Date()
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

        const salesAgg = await prisma.saleItem.aggregate({
          where: {
            medicineId: med.id,
            createdAt: { gte: thirtyDaysAgo }
          },
          _sum: { quantity: true }
        })

        const totalSold = salesAgg._sum.quantity || 0
        const avgDailySales = totalSold / 30
        
        // AI Suggested qty: 30 days of sales, min 50, rounded to nearest 10
        const suggestedQty = Math.max(50, Math.ceil((avgDailySales * 30) / 10) * 10)

        // Find distributor who has this medicine in WarehouseStock
        const warehouseMatches = await prisma.warehouseStock.findMany({
          where: { medicineId: med.id },
          include: { organization: true }
        })

        // Filter warehouse matches by approved distributors
        let linkedDistributors = warehouseMatches
          .map(ws => ws.organization)
          .filter(org => approvedDistributors.some(ad => ad.id === org.id))

        // If no approved distributor has it in warehouse stock, default to all approved distributors
        if (linkedDistributors.length === 0) {
          linkedDistributors = approvedDistributors
        }

        // If still no approved distributor, find any distributor in the system
        if (linkedDistributors.length === 0) {
          const anyDistributors = await prisma.organization.findMany({
            where: { type: 'DISTRIBUTOR', isActive: true }
          })
          linkedDistributors = anyDistributors
        }

        const primaryDistributor = linkedDistributors[0] || { id: 'default-dist', name: 'Al-Hafiz Distributors' }

        alerts.push({
          id: med.id,
          name: med.name,
          currentStock,
          minStock: med.minStock,
          companyName: med.company.name,
          genericName: med.genericName || med.salt,
          suggestedQty,
          linkedDistributors: linkedDistributors.map(d => ({ id: d.id, name: d.name })),
          distributorId: primaryDistributor.id,
          distributorName: primaryDistributor.name
        })
      }

      return NextResponse.json({ success: true, alerts })
    }

    // Default: Get Purchase Orders
    const where: any = {}
    if (view === 'distributor') {
      // Distributor sees all incoming POs
      where.distributorOrgId = orgId
    } else {
      // Pharmacy sees outgoing POs
      where.pharmacyOrgId = orgId
    }

    const orders = await prisma.purchaseOrder.findMany({
      where,
      include: {
        pharmacy: true,
        items: true
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ success: true, orders })
  } catch (error) {
    console.error('Error fetching demands:', error)
    return NextResponse.json({ error: 'Failed to fetch demand requests' }, { status: 500 })
  }
}

// POST /api/network/demands - Create a new demand request from low stock alert
export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const { items, orgId = 'default-org', userId } = data

    if (!items || !items.length) {
      return NextResponse.json({ error: 'No items to request' }, { status: 400 })
    }

    // Group items by their selected distributorId
    const groups: { [distId: string]: any[] } = {}
    
    for (const item of items) {
      let distId = item.distributorId
      if (!distId) {
        const fallback = await prisma.organization.findFirst({
          where: { type: 'DISTRIBUTOR', isActive: true }
        })
        distId = fallback ? fallback.id : 'default-dist'
      }
      if (!groups[distId]) {
        groups[distId] = []
      }
      groups[distId].push(item)
    }

    // Find requestor user
    let requestorId = userId
    if (!requestorId) {
      const user = await prisma.user.findFirst({
        where: { organizationId: orgId }
      })
      requestorId = user ? user.id : 'system'
    }

    const createdPOs: any[] = []

    for (const [distId, distItems] of Object.entries(groups)) {
      // Find or create distributor organization
      let distributorOrg = await prisma.organization.findUnique({
        where: { id: distId }
      })
      if (!distributorOrg) {
        distributorOrg = await prisma.organization.findFirst({
          where: { type: 'DISTRIBUTOR' }
        }) || await prisma.organization.create({
          data: {
            id: distId,
            name: 'Al-Hafiz Distributors',
            type: 'DISTRIBUTOR',
            city: 'Islamabad',
            province: 'Federal',
            email: 'distributor@alhafiz.com',
            phone: '+92-300-8551234'
          }
        })
      }

      const poCount = await prisma.purchaseOrder.count()
      const poNumber = `DEM-${(poCount + 1).toString().padStart(5, '0')}`

      const purchaseOrder = await prisma.purchaseOrder.create({
        data: {
          poNumber,
          pharmacyOrgId: orgId,
          distributorOrgId: distributorOrg.id,
          requestedBy: requestorId,
          status: 'SUBMITTED', // Automatically submitted
          triggerType: 'THRESHOLD',
          totalItems: distItems.length,
          estimatedTotal: distItems.reduce((sum: number, i: any) => sum + ((i.requestedQty || 50) * 15), 0),
          notes: 'Automatically generated threshold replenishment demand request.'
        }
      })

      // Create PO items
      for (const item of distItems) {
        await prisma.purchaseOrderItem.create({
          data: {
            purchaseOrderId: purchaseOrder.id,
            medicineId: item.id,
            medicineName: item.name,
            requestedQty: item.requestedQty || 50,
            notes: `System detected stock level is below 5 units.`
          }
        })
      }

      createdPOs.push(purchaseOrder)
    }

    return NextResponse.json({ success: true, orders: createdPOs })
  } catch (error) {
    console.error('Error creating demand request:', error)
    return NextResponse.json({ error: 'Failed to create demand request' }, { status: 500 })
  }
}

// PATCH /api/network/demands - Update status (Approve, Ship, Confirm Delivery)
export async function PATCH(request: NextRequest) {
  try {
    const data = await request.json()
    const { orderId, action, orgId = 'default-org' } = data

    if (!orderId || !action) {
      return NextResponse.json({ error: 'Missing orderId or action' }, { status: 400 })
    }

    let nextStatus = ''
    if (action === 'approve') {
      nextStatus = 'PROCESSING'
    } else if (action === 'reject') {
      nextStatus = 'REJECTED'
    } else if (action === 'pack') {
      nextStatus = 'PACKED'
    } else if (action === 'ship') {
      nextStatus = 'DISPATCHED' // Shipped
    } else if (action === 'delay') {
      nextStatus = 'DELAYED'
    } else if (action === 'deliver') {
      nextStatus = 'DELIVERED'
    } else if (action === 'confirm_delivery') {
      nextStatus = 'DELIVERED'
      
      // Update inventory batches since delivery is confirmed!
      // For each item in the purchase order, increment/create a batch in the retail pharmacy
      const po = await prisma.purchaseOrder.findUnique({
        where: { id: orderId },
        include: { items: true }
      })

      if (po) {
        await prisma.$transaction(async (tx) => {
          for (const item of po.items) {
            // Find existing batch or create a new one
            const batchNo = `BAT-${po.poNumber}-${item.medicineId.slice(-4)}`
            const defaultExpiry = new Date()
            defaultExpiry.setFullYear(defaultExpiry.getFullYear() + 2) // 2 years default expiry

            const existingBatch = await tx.batch.findFirst({
              where: {
                medicineId: item.medicineId,
                batchNo
              }
            })

            if (existingBatch) {
              await tx.batch.update({
                where: { id: existingBatch.id },
                data: {
                  quantity: existingBatch.quantity + item.requestedQty
                }
              })
            } else {
              await tx.batch.create({
                data: {
                  organizationId: orgId,
                  medicineId: item.medicineId,
                  batchNo,
                  quantity: item.requestedQty,
                  expiryDate: defaultExpiry,
                  purchasePrice: 12.0,
                  salePrice: 15.0
                }
              })
            }
          }
        })
      }
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    const order = await prisma.purchaseOrder.update({
      where: { id: orderId },
      data: { status: nextStatus as any }
    })

    return NextResponse.json({ success: true, order })
  } catch (error) {
    console.error('Error updating order status:', error)
    return NextResponse.json({ error: 'Failed to update order status' }, { status: 500 })
  }
}
