import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    console.log('Stock Report API - Generating stock report')

    // First, let's check total medicines and batches in database
    const totalMedicinesCount = await prisma.medicine.count()
    const totalBatchesCount = await prisma.batch.count()
    const batchesWithStockCount = await prisma.batch.count({
      where: {
        quantity: {
          gt: 0
        }
      }
    })
    
    console.log('Database counts:', {
      totalMedicines: totalMedicinesCount,
      totalBatches: totalBatchesCount,
      batchesWithStock: batchesWithStockCount
    })

    // Fetch all medicines with their batches and stock information
    const medicines = await prisma.medicine.findMany({
      include: {
        company: true,
        batches: {
          // Remove the quantity filter to see all batches
          include: {
            purchaseItems: {
              include: {
                purchase: {
                  include: {
                    supplier: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: {
        name: 'asc'
      }
    })

    console.log(`Found ${medicines.length} medicines with batches:`, medicines.map(m => ({
      name: m.name,
      batchCount: m.batches.length,
      totalQuantity: m.batches.reduce((sum, b) => sum + b.quantity, 0)
    })))

    // Calculate stock statistics
    let totalMedicines = 0
    let totalStock = 0
    let totalValue = 0
    let lowStockItems = 0
    let outOfStockItems = 0
    let expiringItems = 0

    const stockData: any[] = []
    const lowStockThreshold = 10 // Define low stock threshold
    const expiryWarningDays = 30 // Days before expiry to warn
    const now = new Date()

    for (const medicine of medicines) {
      const totalQuantity = medicine.batches.reduce((sum, batch) => sum + batch.quantity, 0)
      const totalBatchValue = medicine.batches.reduce((sum, batch) => sum + (batch.quantity * batch.purchasePrice), 0)
      
      totalMedicines++
      totalStock += totalQuantity
      totalValue += totalBatchValue

      // Check stock levels
      if (totalQuantity === 0) {
        outOfStockItems++
      } else if (totalQuantity <= lowStockThreshold) {
        lowStockItems++
      }

      // Check for expiring items
      const hasExpiringBatch = medicine.batches.some(batch => {
        if (batch.expiryDate) {
          const daysUntilExpiry = Math.ceil((new Date(batch.expiryDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
          return daysUntilExpiry <= expiryWarningDays && daysUntilExpiry > 0
        }
        return false
      })

      if (hasExpiringBatch) {
        expiringItems++
      }

      // Get latest batch info for display
      const latestBatch = medicine.batches.sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )[0]

      stockData.push({
        id: medicine.id,
        name: medicine.name,
        salt: medicine.salt,
        company: medicine.company.name,
        rackNo: medicine.rackNo,
        totalQuantity,
        totalValue: totalBatchValue,
        averageCostPrice: totalQuantity > 0 ? totalBatchValue / totalQuantity : 0,
        batchCount: medicine.batches.length,
        latestBatch: latestBatch ? {
          batchNo: latestBatch.batchNo,
          expiryDate: latestBatch.expiryDate,
          purchasePrice: latestBatch.purchasePrice,
          salePrice: latestBatch.salePrice
        } : null,
        status: totalQuantity === 0 ? 'OUT_OF_STOCK' : 
                totalQuantity <= lowStockThreshold ? 'LOW_STOCK' : 'IN_STOCK'
      })
    }

    // Sort by different criteria for different views
    const lowStockMedicines = stockData
      .filter(item => item.status === 'LOW_STOCK')
      .sort((a, b) => a.totalQuantity - b.totalQuantity)
      .slice(0, 20)

    const highValueStock = stockData
      .filter(item => item.totalQuantity > 0)
      .sort((a, b) => b.totalValue - a.totalValue)
      .slice(0, 20)

    const outOfStockMedicines = stockData
      .filter(item => item.status === 'OUT_OF_STOCK')
      .slice(0, 20)

    // Calculate category-wise stock (simplified approach)
    const categoryStats = await prisma.medicine.groupBy({
      by: ['categoryId'],
      _count: {
        _all: true
      }
    })

    // Get company-wise stock distribution
    const companyStats: Record<string, any> = {}
    stockData.forEach(item => {
      if (!companyStats[item.company]) {
        companyStats[item.company] = {
          name: item.company,
          medicines: 0,
          totalQuantity: 0,
          totalValue: 0
        }
      }
      companyStats[item.company].medicines++
      companyStats[item.company].totalQuantity += item.totalQuantity
      companyStats[item.company].totalValue += item.totalValue
    })

    const topCompanies = Object.values(companyStats)
      .sort((a: any, b: any) => b.totalValue - a.totalValue)
      .slice(0, 10)

    const reportData = {
      summary: {
        totalMedicines,
        totalStock,
        totalValue,
        lowStockItems,
        outOfStockItems,
        expiringItems,
        averageStockValue: totalMedicines > 0 ? totalValue / totalMedicines : 0
      },
      stockLevels: {
        inStock: totalMedicines - lowStockItems - outOfStockItems,
        lowStock: lowStockItems,
        outOfStock: outOfStockItems
      },
      lowStockMedicines,
      highValueStock,
      outOfStockMedicines,
      topCompanies,
      categoryStats: categoryStats.map(cat => ({
        category: cat.categoryId || 'Uncategorized',
        count: cat._count._all
      }))
    }

    console.log('Stock report data generated:', {
      totalMedicines,
      totalStock,
      totalValue,
      lowStockItems,
      outOfStockItems
    })

    return NextResponse.json({
      success: true,
      data: reportData
    })

  } catch (error) {
    console.error('Error generating stock report:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to generate stock report',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
