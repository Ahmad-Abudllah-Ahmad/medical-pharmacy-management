import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const notifications: any[] = []

    // Get all medicines with their batches
    const medicines = await prisma.medicine.findMany({
      include: {
        company: true,
        batches: {
          orderBy: { expiryDate: 'asc' }
        }
      }
    })

    const currentDate = new Date()

    medicines.forEach(medicine => {
      const totalStock = medicine.batches.reduce((sum, batch) => sum + batch.quantity, 0)
      const minStock = medicine.minStock || 10

      // Out of stock
      if (totalStock === 0) {
        notifications.push({
          id: `out-of-stock-${medicine.id}`,
          type: 'out-of-stock',
          priority: 'high',
          title: 'Out of Stock',
          message: `${medicine.name} is completely out of stock`,
          medicineId: medicine.id,
          medicineName: medicine.name,
          company: medicine.company.name,
          stock: 0,
          minStock,
          createdAt: new Date()
        })
      }
      // Low stock
      else if (totalStock <= minStock) {
        notifications.push({
          id: `low-stock-${medicine.id}`,
          type: 'low-stock',
          priority: 'medium',
          title: 'Low Stock Alert',
          message: `${medicine.name} is running low (${totalStock} left)`,
          medicineId: medicine.id,
          medicineName: medicine.name,
          company: medicine.company.name,
          stock: totalStock,
          minStock,
          createdAt: new Date()
        })
      }

      // Check for expiring batches
      medicine.batches.forEach(batch => {
        if (batch.quantity > 0) {
          const expiryDate = new Date(batch.expiryDate)
          const daysToExpiry = Math.ceil((expiryDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24))

          let priority = 'low'
          let title = 'Expiry Alert'
          
          if (daysToExpiry < 0) {
            priority = 'critical'
            title = 'Expired Medicine'
            notifications.push({
              id: `expired-${batch.id}`,
              type: 'expired',
              priority,
              title,
              message: `${medicine.name} (Batch: ${batch.batchNo}) expired ${Math.abs(daysToExpiry)} days ago`,
              medicineId: medicine.id,
              medicineName: medicine.name,
              company: medicine.company.name,
              batchId: batch.id,
              batchNumber: batch.batchNo,
              expiryDate: batch.expiryDate,
              daysToExpiry,
              quantity: batch.quantity,
              createdAt: new Date()
            })
          } else if (daysToExpiry <= 7) {
            priority = 'high'
            title = 'Critical Expiry'
            notifications.push({
              id: `expiring-critical-${batch.id}`,
              type: 'expiring-critical',
              priority,
              title,
              message: `${medicine.name} (Batch: ${batch.batchNo}) expires in ${daysToExpiry} days`,
              medicineId: medicine.id,
              medicineName: medicine.name,
              company: medicine.company.name,
              batchId: batch.id,
              batchNumber: batch.batchNo,
              expiryDate: batch.expiryDate,
              daysToExpiry,
              quantity: batch.quantity,
              createdAt: new Date()
            })
          } else if (daysToExpiry <= 30) {
            priority = 'medium'
            title = 'Expiring Soon'
            notifications.push({
              id: `expiring-warning-${batch.id}`,
              type: 'expiring-warning',
              priority,
              title,
              message: `${medicine.name} (Batch: ${batch.batchNo}) expires in ${daysToExpiry} days`,
              medicineId: medicine.id,
              medicineName: medicine.name,
              company: medicine.company.name,
              batchId: batch.id,
              batchNumber: batch.batchNo,
              expiryDate: batch.expiryDate,
              daysToExpiry,
              quantity: batch.quantity,
              createdAt: new Date()
            })
          } else if (daysToExpiry <= 60) {
            notifications.push({
              id: `expiring-info-${batch.id}`,
              type: 'expiring-info',
              priority: 'low',
              title: 'Expiry Notice',
              message: `${medicine.name} (Batch: ${batch.batchNo}) expires in ${daysToExpiry} days`,
              medicineId: medicine.id,
              medicineName: medicine.name,
              company: medicine.company.name,
              batchId: batch.id,
              batchNumber: batch.batchNo,
              expiryDate: batch.expiryDate,
              daysToExpiry,
              quantity: batch.quantity,
              createdAt: new Date()
            })
          }
        }
      })
    })

    // Sort notifications by priority and date
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 }
    notifications.sort((a, b) => {
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority]
      if (priorityDiff !== 0) return priorityDiff
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })

    const summary = {
      total: notifications.length,
      critical: notifications.filter(n => n.priority === 'critical').length,
      high: notifications.filter(n => n.priority === 'high').length,
      medium: notifications.filter(n => n.priority === 'medium').length,
      low: notifications.filter(n => n.priority === 'low').length,
      outOfStock: notifications.filter(n => n.type === 'out-of-stock').length,
      lowStock: notifications.filter(n => n.type === 'low-stock').length,
      expired: notifications.filter(n => n.type === 'expired').length,
      expiring: notifications.filter(n => n.type.startsWith('expiring')).length
    }

    return NextResponse.json({
      notifications,
      summary
    })
  } catch (error) {
    console.error('Notifications error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch notifications' },
      { status: 500 }
    )
  }
}
