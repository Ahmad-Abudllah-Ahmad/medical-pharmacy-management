import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function POST(request: NextRequest) {
  try {
    // Get all suppliers from the suppliers table
    const suppliers = await prisma.supplier.findMany({
      select: {
        id: true,
        name: true,
        contactPerson: true,
        phone: true,
        email: true,
        address: true
      }
    })

    let syncedCount = 0

    // Sync each supplier to companies table
    for (const supplier of suppliers) {
      try {
        // Check if company already exists with this name
        const existingCompany = await prisma.company.findFirst({
          where: {
            name: {
              equals: supplier.name
            }
          }
        })

        if (!existingCompany) {
          // Create new company from supplier data
          await prisma.company.create({
            data: {
              name: supplier.name,
              contactPerson: supplier.contactPerson || '',
              phone: supplier.phone || '',
              email: supplier.email || '',
              address: supplier.address || ''
            }
          })
          syncedCount++
        }
      } catch (error) {
        console.error(`Error syncing supplier ${supplier.name}:`, error)
        // Continue with other suppliers even if one fails
      }
    }

    return NextResponse.json({
      success: true,
      message: `Successfully synced ${syncedCount} suppliers to companies`,
      syncedCount: syncedCount,
      totalSuppliers: suppliers.length
    })

  } catch (error) {
    console.error('Error syncing suppliers to companies:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to sync suppliers to companies',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  } finally {
    await prisma.$disconnect()
  }
}
