import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import crypto from 'crypto'

const prisma = new PrismaClient()

// Encryption key - in production, this should be from environment variables
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'your-32-character-secret-key-here'
const ALGORITHM = 'aes-256-cbc'

// Encryption function
function encrypt(text: string): string {
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipher(ALGORITHM, ENCRYPTION_KEY)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  return iv.toString('hex') + ':' + encrypted
}



export async function GET() {
  try {
    // Fetch top selling products from the database
    const topProducts = await prisma.saleItem.groupBy({
      by: ['medicineId'],
      _sum: {
        quantity: true,
        total: true,
      },
      _count: {
        _all: true,
      },
      orderBy: {
        _sum: {
          quantity: 'desc',
        },
      },
      take: 10, // Top 10 products
    })

    // Get medicine details for each top product
    const productsWithDetails = await Promise.all(
      topProducts.map(async (product) => {
        const medicine = await prisma.medicine.findUnique({
          where: { id: product.medicineId },
          include: {
            company: true,
            category: true,
          },
        })

        if (!medicine) return null

        // Prepare data to encrypt
        const productData = {
          id: medicine.id,
          name: medicine.name,
          company: medicine.company.name,
          category: medicine.category.name,
          totalQuantitySold: product._sum.quantity || 0,
          totalRevenue: product._sum.total || 0,
          totalTransactions: product._count._all,
        }

        // Encrypt sensitive data
        const encryptedData = {
          id: encrypt(productData.id),
          name: encrypt(productData.name),
          company: encrypt(productData.company),
          category: encrypt(productData.category),
          totalQuantitySold: encrypt(productData.totalQuantitySold.toString()),
          totalRevenue: encrypt(productData.totalRevenue.toString()),
          totalTransactions: encrypt(productData.totalTransactions.toString()),
          // Keep some display data unencrypted for UI purposes
          displayName: productData.name,
          displayCompany: productData.company,
          displayQuantity: productData.totalQuantitySold,
          displayRevenue: productData.totalRevenue,
          displayTransactions: productData.totalTransactions,
        }

        return encryptedData
      })
    )

    // Filter out null values
    const validProducts = productsWithDetails.filter(product => product !== null)

    return NextResponse.json({
      success: true,
      data: validProducts,
      encrypted: true,
      timestamp: new Date().toISOString(),
    })

  } catch (error) {
    console.error('Error fetching top products:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch top selling products',
        encrypted: false,
      },
      { status: 500 }
    )
  } finally {
    await prisma.$disconnect()
  }
}
