import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/alerts - Get active drug recall alerts & network warnings
export async function GET(request: NextRequest) {
  try {
    const alerts = await prisma.drugNetworkAlert.findMany({
      orderBy: { createdAt: 'desc' }
    })
    return NextResponse.json({ success: true, alerts })
  } catch (error) {
    console.error('Error fetching drug alerts:', error)
    return NextResponse.json({ error: 'Failed to fetch drug alerts' }, { status: 500 })
  }
}

// POST /api/alerts - Create alert and quarantine matching batches
export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const { title, description, alertType, severity, drapReference, affectedMedicines, orgId = 'default-org' } = data

    if (!title || !alertType || !severity || !affectedMedicines) {
      return NextResponse.json({ error: 'Missing required alert details' }, { status: 400 })
    }

    // Run transaction
    const alert = await prisma.$transaction(async (tx) => {
      // 1. Create DrugNetworkAlert
      const newAlert = await tx.drugNetworkAlert.create({
        data: {
          issuedByOrgId: orgId,
          alertType,
          severity,
          title,
          description,
          drapReference: drapReference || 'DRAP-MOCK-998',
          affectedMedicines,
          affectedCities: JSON.stringify(['Islamabad', 'Rawalpindi', 'Lahore'])
        }
      })

      // 2. Quarantine matching batches in the store (set isRecalled = true, recallReason = reason)
      // affectedMedicines is expected to be an array of { medicineName: string, batchNos: string[], reason: string }
      if (Array.isArray(affectedMedicines)) {
        for (const item of affectedMedicines) {
          const { batchNos, reason } = item
          if (batchNos && batchNos.length) {
            await tx.batch.updateMany({
              where: {
                batchNo: { in: batchNos }
              },
              data: {
                isRecalled: true,
                recallReason: reason || description
              }
            })
            console.log(`Quarantined batches: ${batchNos.join(', ')}`)
          }
        }
      }

      return newAlert
    })

    return NextResponse.json({ success: true, alert })
  } catch (error) {
    console.error('Error creating alert:', error)
    return NextResponse.json({ error: `Failed to publish alert: ${error instanceof Error ? error.message : 'Unknown error'}` }, { status: 500 })
  }
}

// PATCH /api/alerts - Resolve / lift quarantine on alert
export async function PATCH(request: NextRequest) {
  try {
    const data = await request.json()
    const { alertId } = data

    if (!alertId) {
      return NextResponse.json({ error: 'Missing alertId' }, { status: 400 })
    }

    const alert = await prisma.drugNetworkAlert.findUnique({
      where: { id: alertId }
    })

    if (!alert) {
      return NextResponse.json({ error: 'Alert not found' }, { status: 404 })
    }

    const updatedAlert = await prisma.$transaction(async (tx) => {
      const updated = await tx.drugNetworkAlert.update({
        where: { id: alertId },
        data: {
          isResolved: true,
          resolvedAt: new Date()
        }
      })

      // Lift quarantine on batches if resolving
      const affected = typeof alert.affectedMedicines === 'string' ? JSON.parse(alert.affectedMedicines) : alert.affectedMedicines
      if (Array.isArray(affected)) {
        for (const item of affected) {
          const { batchNos } = item
          if (batchNos && batchNos.length) {
            await tx.batch.updateMany({
              where: { batchNo: { in: batchNos } },
              data: {
                isRecalled: false,
                recallReason: null
              }
            })
          }
        }
      }

      return updated
    })

    return NextResponse.json({ success: true, alert: updatedAlert })
  } catch (error) {
    console.error('Error resolving recall alert:', error)
    return NextResponse.json({ error: 'Failed to resolve recall alert' }, { status: 500 })
  }
}
