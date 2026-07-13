import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')
    const type = searchParams.get('type') // 'all', 'invoice', 'customer', 'medicine'

    if (!query || query.length < 2) {
      return NextResponse.json({ results: [] })
    }

    const results: any = {
      invoices: [],
      customers: [],
      medicines: []
    }

    // Search invoices (sales)
    if (type === 'all' || type === 'invoice' || query.toLowerCase().includes('inv') || /^\d+$/.test(query)) {
      const sales = await prisma.sale.findMany({
        where: {
          OR: [
            { invoiceNo: { contains: query } },
            { id: isNaN(parseInt(query)) ? undefined : parseInt(query) }
          ].filter(Boolean) as any
        },
        include: {
          customer: true
        },
        take: 5,
        orderBy: { createdAt: 'desc' }
      })

      results.invoices = sales.map(sale => ({
        id: sale.id,
        invoiceNo: sale.invoiceNo,
        customerName: sale.customer?.name || 'Walk-in Customer',
        totalAmount: sale.totalAmount,
        date: sale.createdAt,
        type: 'invoice'
      }))
    }

    // Search customers
    if (type === 'all' || type === 'customer' || !/^\d+$/.test(query)) {
      const customers = await prisma.customer.findMany({
        where: {
          OR: [
            { name: { contains: query } },
            { phone: { contains: query } },
            { email: { contains: query } }
          ]
        },
        take: 5,
        orderBy: { name: 'asc' }
      })

      results.customers = customers.map(customer => ({
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        tier: customer.discountTier,
        type: 'customer'
      }))
    }

    // Search medicines
    if (type === 'all' || type === 'medicine' || !/^\d+$/.test(query)) {
      const medicines = await prisma.medicine.findMany({
        where: {
          OR: [
            { name: { contains: query } },
            { salt: { contains: query } },
            { company: { name: { contains: query } } }
          ]
        },
        include: {
          company: true,
          batches: {
            where: {
              quantity: { gt: 0 }
            },
            orderBy: { expiryDate: 'asc' },
            take: 3
          }
        },
        take: 5,
        orderBy: { name: 'asc' }
      })

      results.medicines = medicines.map(medicine => {
        const totalStock = medicine.batches.reduce((sum, batch) => sum + batch.quantity, 0)
        const nearestExpiry = medicine.batches[0]?.expiryDate
        const daysToExpiry = nearestExpiry ? 
          Math.ceil((new Date(nearestExpiry).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : null

        return {
          id: medicine.id,
          name: medicine.name,
          genericName: medicine.salt,
          company: medicine.company.name,
          totalStock,
          rack: medicine.rackNo,
          nearestExpiry,
          daysToExpiry,
          isLowStock: totalStock <= (medicine.minStock || 10),
          isExpiring: daysToExpiry !== null && daysToExpiry <= 30,
          type: 'medicine'
        }
      })
    }

    return NextResponse.json({ results })
  } catch (error) {
    console.error('Search error:', error)
    return NextResponse.json(
      { error: 'Failed to search' },
      { status: 500 }
    )
  }
}
