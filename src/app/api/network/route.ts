import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/network - Get network connections, links, and catalog
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const orgId = searchParams.get('orgId') || 'default-org'
    const type = searchParams.get('type') // 'connected' or 'pending' or 'all-distributors'

    if (type === 'all-distributors') {
      // Find all distributors in the system that this pharmacy can connect with
      const distributors = await prisma.organization.findMany({
        where: {
          type: 'DISTRIBUTOR',
          isActive: true,
        }
      })
      
      const existingLinks = await prisma.networkLink.findMany({
        where: { pharmacyId: orgId }
      })

      const list = distributors.map(d => {
        const link = existingLinks.find(l => l.distributorId === d.id)
        return {
          ...d,
          connectionStatus: link ? link.status : 'NOT_CONNECTED',
          creditLimit: link ? link.creditLimit : 0,
          creditDays: link ? link.creditDays : 0,
          linkId: link ? link.id : null
        }
      })

      return NextResponse.json({ success: true, distributors: list })
    }

    // Default: Get all links for this organization
    const connections = await prisma.networkLink.findMany({
      where: {
        OR: [
          { pharmacyId: orgId },
          { distributorId: orgId }
        ]
      },
      include: {
        distributor: true,
        pharmacy: true
      }
    })

    return NextResponse.json({ success: true, connections })
  } catch (error) {
    console.error('Error fetching network links:', error)
    return NextResponse.json({ error: 'Failed to fetch network connections' }, { status: 500 })
  }
}

// POST /api/network - Create a new connection request
export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const { distributorId, pharmacyId, creditLimit, creditDays } = data

    if (!distributorId || !pharmacyId) {
      return NextResponse.json({ error: 'Missing distributorId or pharmacyId' }, { status: 400 })
    }

    const existingLink = await prisma.networkLink.findUnique({
      where: {
        distributorId_pharmacyId: {
          distributorId,
          pharmacyId
        }
      }
    })

    if (existingLink) {
      return NextResponse.json({ error: 'Connection link already exists' }, { status: 400 })
    }

    const link = await prisma.networkLink.create({
      data: {
        distributorId,
        pharmacyId,
        status: 'PENDING',
        creditLimit: creditLimit || 50000,
        creditDays: creditDays || 15,
        discountScheme: { defaultDiscount: 5 } // 5% default trade discount
      }
    })

    return NextResponse.json({ success: true, link })
  } catch (error) {
    console.error('Error creating network link:', error)
    return NextResponse.json({ error: 'Failed to request connection' }, { status: 500 })
  }
}

// PATCH /api/network - Update status of a connection request
export async function PATCH(request: NextRequest) {
  try {
    const data = await request.json()
    const { linkId, status, creditLimit, creditDays } = data

    if (!linkId || !status) {
      return NextResponse.json({ error: 'Missing linkId or status' }, { status: 400 })
    }

    const link = await prisma.networkLink.update({
      where: { id: linkId },
      data: {
        status,
        ...(creditLimit !== undefined && { creditLimit }),
        ...(creditDays !== undefined && { creditDays }),
        approvedAt: status === 'APPROVED' ? new Date() : null,
        approvedBy: 'System'
      }
    })

    return NextResponse.json({ success: true, link })
  } catch (error) {
    console.error('Error updating connection status:', error)
    return NextResponse.json({ error: 'Failed to update connection link' }, { status: 500 })
  }
}
