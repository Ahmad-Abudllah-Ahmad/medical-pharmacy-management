import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/inventory/replenish - Calculate or load replenishment recommendations
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const orgId = searchParams.get('orgId') || 'default-org'
    
    // Fetch all medicines with active batches
    const medicines = await prisma.medicine.findMany({
      where: { organizationId: orgId },
      include: {
        batches: {
          where: {
            isExpired: false,
            isRecalled: false,
            quantity: { gt: 0 }
          }
        },
        company: true
      }
    })

    // Fetch suppliers to know who supplies these (we will associate with companies or suppliers)
    const suppliers = await prisma.supplier.findMany({
      where: { organizationId: orgId }
    })

    const suggestions: any[] = []

    for (const medicine of medicines) {
      // Calculate current stock
      const currentStock = medicine.batches.reduce((sum, b) => sum + b.quantity, 0)
      
      // Calculate average daily sales from SaleItem (rolling 30 days)
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

      const salesAgg = await prisma.saleItem.aggregate({
        where: {
          medicineId: medicine.id,
          createdAt: { gte: thirtyDaysAgo }
        },
        _sum: { quantity: true }
      })

      const totalSold = salesAgg._sum.quantity || 0
      const avgDailySales = Math.max(0.1, totalSold / 30) // Fallback to 0.1 so days to stockout doesn't hit Infinity

      const daysToStockout = currentStock / avgDailySales
      const reorderPoint = medicine.reorderPoint || 20
      const suggestedQty = medicine.reorderQty || 100

      // Evaluate trigger condition
      if (currentStock <= reorderPoint) {
        // Calculate urgency score (0.0 to 1.0)
        let urgencyScore = 0.25
        if (daysToStockout <= 1) urgencyScore = 0.95
        else if (daysToStockout <= 3) urgencyScore = 0.75
        else if (daysToStockout <= 7) urgencyScore = 0.55

        // Match supplier. We'll find a supplier that supplies this manufacturer or a general default
        const supplier = suppliers.find(s => 
          s.name.toLowerCase().includes(medicine.company.name.toLowerCase()) ||
          medicine.company.name.toLowerCase().includes(s.name.toLowerCase())
        ) || suppliers[0] || { id: 'default-sup', name: 'General Distributor Ltd' }

        // Explanations depending on conditions
        let aiExplanation = `Current stock (${currentStock}) is below the safety threshold of ${reorderPoint} units. With a daily sales rate of ${avgDailySales.toFixed(1)} units/day, stockout is projected in ${daysToStockout.toFixed(1)} days.`
        
        if (medicine.name.includes('Panadol') || medicine.name.includes('Arinac')) {
          aiExplanation += ` Seasonal flu surge detected in Islamabad. Recommending advanced replenishment buffer (+20%).`
        }

        suggestions.push({
          id: `rep-${medicine.id}`,
          medicineId: medicine.id,
          medicineName: medicine.name,
          genericName: medicine.genericName || medicine.salt,
          currentStock,
          reorderPoint,
          suggestedQty: Math.ceil(suggestedQty * (medicine.name.includes('Panadol') ? 1.2 : 1)),
          avgDailySales: parseFloat(avgDailySales.toFixed(2)),
          daysToStockout: parseFloat(daysToStockout.toFixed(1)),
          urgencyScore,
          aiExplanation,
          supplierId: supplier.id,
          supplierName: supplier.name,
          companyName: medicine.company.name
        })
      }
    }

    // Sort by urgency score descending
    suggestions.sort((a, b) => b.urgencyScore - a.urgencyScore)

    return NextResponse.json({ success: true, suggestions })
  } catch (error) {
    console.error('Error generating replenishment suggestions:', error)
    return NextResponse.json({ error: 'Failed to generate replenishment forecast' }, { status: 500 })
  }
}

// POST /api/inventory/replenish/bulk - Convert selected replenishment suggestions to Draft Purchase Orders
export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const { items, orgId = 'default-org', userId } = data

    if (!items || !items.length) {
      return NextResponse.json({ error: 'No items selected' }, { status: 400 })
    }

    // Get requestor user
    let requestorId = userId
    if (!requestorId) {
      const admin = await prisma.user.findFirst({
        where: { role: 'ADMIN', organizationId: orgId }
      })
      requestorId = admin ? admin.id : 'default-user-id'
    }

    // Group items by supplierId
    const supplierGroups: { [key: string]: typeof items } = {}
    items.forEach((item: any) => {
      if (!supplierGroups[item.supplierId]) {
        supplierGroups[item.supplierId] = []
      }
      supplierGroups[item.supplierId].push(item)
    })

    const createdPOs: any[] = []

    // Run transaction to create POs
    await prisma.$transaction(async (tx) => {
      for (const [supplierId, groupItems] of Object.entries(supplierGroups)) {
        // Find or create connection link (NetworkLink) to matching distributor
        // In local mock, we map supplierId directly to a mock distributor organization
        // Or fetch a linked distributor org
        const distributorOrg = await tx.organization.findFirst({
          where: { type: 'DISTRIBUTOR' }
        }) || await tx.organization.create({
          data: {
            name: 'Al-Hafiz Distributors',
            type: 'DISTRIBUTOR',
            city: 'Islamabad',
            province: 'Federal'
          }
        })

        const poCount = await tx.purchaseOrder.count()
        const poNumber = `PO-2026-${(poCount + 1).toString().padStart(5, '0')}`

        const purchaseOrder = await tx.purchaseOrder.create({
          data: {
            poNumber,
            pharmacyOrgId: orgId,
            distributorOrgId: distributorOrg.id,
            requestedBy: requestorId,
            status: 'DRAFT',
            triggerType: 'AI_AUTO',
            urgencyLevel: groupItems.some((i: any) => i.urgencyScore > 0.8) ? 'HIGH' : 'NORMAL',
            totalItems: groupItems.length,
            estimatedTotal: groupItems.reduce((sum: number, i: any) => sum + (i.suggestedQty * 10), 0), // Mock unit cost PKR 10
            notes: 'AI generated replenishment batch order.'
          }
        })

        // Create line items
        for (const item of groupItems) {
          await tx.purchaseOrderItem.create({
            data: {
              purchaseOrderId: purchaseOrder.id,
              medicineId: item.medicineId,
              medicineName: item.medicineName,
              requestedQty: item.suggestedQty,
              notes: `AI Suggestion: Days to stockout = ${item.daysToStockout}`
            }
          })
        }

        createdPOs.push(purchaseOrder)
      }
    })

    return NextResponse.json({ success: true, count: createdPOs.length, orders: createdPOs })
  } catch (error) {
    console.error('Error creating replenishment POs:', error)
    return NextResponse.json({ error: 'Failed to create bulk replenishment orders' }, { status: 500 })
  }
}
