import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// POST /api/medicines/import - Import multiple medicines from CSV
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { medicines } = body

    if (!medicines || !Array.isArray(medicines) || medicines.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid medicines data provided' },
        { status: 400 }
      )
    }

    // Process each medicine
    const results = await Promise.all(
      medicines.map(async (medicine) => {
        try {
          // Validate required fields
          if (!medicine.name || !medicine.type || !medicine.companyId || !medicine.categoryId) {
            return { success: false, name: medicine.name, error: 'Missing required fields' }
          }

          // Check if medicine already exists
          const existingMedicine = await prisma.medicine.findFirst({
            where: {
              name: medicine.name,
              companyId: medicine.companyId
            }
          })

          if (existingMedicine) {
            // Update existing medicine
            await prisma.medicine.update({
              where: { id: existingMedicine.id },
              data: {
                salt: medicine.salt || existingMedicine.salt,
                type: medicine.type || existingMedicine.type,
                companyId: medicine.companyId || existingMedicine.companyId,
                categoryId: medicine.categoryId || existingMedicine.categoryId,
                minStock: parseInt(medicine.minStock) || existingMedicine.minStock,
                rackNo: medicine.rackNo || existingMedicine.rackNo,
                description: medicine.description || existingMedicine.description
              }
            })
            return { success: true, name: medicine.name, action: 'updated' }
          } else {
            // Create new medicine
            await prisma.medicine.create({
              data: {
                name: medicine.name,
                salt: medicine.salt || '',
                type: medicine.type,
                companyId: medicine.companyId,
                categoryId: medicine.categoryId,
                minStock: parseInt(medicine.minStock) || 10,
                rackNo: medicine.rackNo || '',
                description: medicine.description || ''
              }
            })
            return { success: true, name: medicine.name, action: 'created' }
          }
        } catch (error) {
          console.error(`Error processing medicine ${medicine.name}:`, error)
          return { success: false, name: medicine.name, error: 'Failed to process' }
        }
      })
    )

    const successful = results.filter(r => r.success).length
    const failed = results.filter(r => !r.success).length

    return NextResponse.json({
      success: true,
      message: `Imported ${successful} medicines successfully, ${failed} failed`,
      results
    })
  } catch (error) {
    console.error('Error importing medicines:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to import medicines' },
      { status: 500 }
    )
  }
}
