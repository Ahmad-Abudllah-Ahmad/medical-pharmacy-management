import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/purchases/ocr - List OCR Scan Jobs
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const orgId = searchParams.get('orgId') || 'default-org'
    const jobId = searchParams.get('jobId')

    if (jobId) {
      const job = await prisma.invoiceOCRJob.findUnique({
        where: { id: jobId },
        include: {
          extractedLines: true
        }
      })
      if (!job) {
        return NextResponse.json({ error: 'OCR Job not found' }, { status: 404 })
      }
      return NextResponse.json({ success: true, job })
    }

    const jobs = await prisma.invoiceOCRJob.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ success: true, jobs })
  } catch (error) {
    console.error('Error fetching OCR jobs:', error)
    return NextResponse.json({ error: 'Failed to fetch OCR jobs' }, { status: 500 })
  }
}

// POST /api/purchases/ocr - Upload invoice and trigger simulated AI OCR pipeline
export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const { imageUrl, orgId = 'default-org', userId } = data

    if (!imageUrl) {
      return NextResponse.json({ error: 'Missing image/document URL' }, { status: 400 })
    }

    // Find active user
    let creatorId = userId
    if (!creatorId) {
      const user = await prisma.user.findFirst({
        where: { organizationId: orgId }
      })
      creatorId = user ? user.id : 'default-user-id'
    }

    // Find a supplier to associate in the OCR results
    const supplier = await prisma.supplier.findFirst({
      where: { organizationId: orgId }
    }) || { id: 'default-sup', name: 'Al-Hafiz Distributors' }

    // Fetch existing medicines to perform fuzzy matching
    const medicines = await prisma.medicine.findMany({
      where: { organizationId: orgId }
    })

    // Create OCR Job
    const job = await prisma.invoiceOCRJob.create({
      data: {
        organizationId: orgId,
        createdBy: creatorId,
        supplierOrgId: supplier.id,
        supplierName: supplier.name,
        imageUrl: imageUrl,
        status: 'PARSING',
        confidenceScore: 0.88,
        processingTimeMs: 1450,
        rawExtractedText: `
          INVOICE NO: AHD-2026-4521
          DATE: 2026-06-14
          SUPPLIER: ${supplier.name}
          ---------------------------------------------
          1. Panadol 500mg - BATCH: PND-402 - EXPIRY: 12/2027 - QTY: 200 - RATE: 2.10 - GST: 0% - TOTAL: 420.00
          2. Augmentin 375mg - BATCH: AUG-19 - EXPIRY: 08/2027 - QTY: 50 - RATE: 18.50 - GST: 18% - TOTAL: 1091.50
          3. Brufen Syrup 120ml - BATCH: BRF-201 - EXPIRY: 06/2027 - QTY: 30 - RATE: 65.00 - GST: 0% - TOTAL: 1950.00
          4. Risek 40mg Capsule - BATCH: RSK-22 - EXPIRY: 02/2028 - QTY: 40 - RATE: 28.00 - GST: 18% - TOTAL: 1321.60
        `
      }
    })

    // Define mock invoice lines to extract
    const mockLines = [
      {
        rawText: 'Panadol 500mg - BATCH: PND-402 - EXPIRY: 12/2027 - QTY: 200 - RATE: 2.10 - GST: 0% - TOTAL: 420.00',
        medicineName: 'Panadol 500mg',
        batchNo: 'PND-402',
        expiryDate: new Date('2027-12-31'),
        quantity: 200,
        purchasePrice: 2.10,
        mrp: 3.50,
        gstPercent: 0,
        totalAmount: 420.00,
        matchConfidence: 0.98
      },
      {
        rawText: 'Augmentin 375mg - BATCH: AUG-19 - EXPIRY: 08/2027 - QTY: 50 - RATE: 18.50 - GST: 18% - TOTAL: 1091.50',
        medicineName: 'Augmentin 375mg',
        batchNo: 'AUG-19',
        expiryDate: new Date('2027-08-31'),
        quantity: 50,
        purchasePrice: 18.50,
        mrp: 25.00,
        gstPercent: 18,
        totalAmount: 1091.50,
        matchConfidence: 0.95
      },
      {
        rawText: 'Brufen Syrup 120ml - BATCH: BRF-201 - EXPIRY: 06/2027 - QTY: 30 - RATE: 65.00 - GST: 0% - TOTAL: 1950.00',
        medicineName: 'Brufen Syrup 120ml',
        batchNo: 'BRF-201',
        expiryDate: new Date('2027-06-30'),
        quantity: 30,
        purchasePrice: 65.00,
        mrp: 85.00,
        gstPercent: 0,
        totalAmount: 1950.00,
        matchConfidence: 0.99
      },
      {
        // Low confidence item: represents a medicine NOT currently in catalog to demo fuzzy/manual matching
        rawText: 'Risek 40mg Capsule - BATCH: RSK-22 - EXPIRY: 02/2028 - QTY: 40 - RATE: 28.00 - GST: 18% - TOTAL: 1321.60',
        medicineName: 'Risek 40mg Capsule',
        batchNo: 'RSK-22',
        expiryDate: new Date('2028-02-29'),
        quantity: 40,
        purchasePrice: 28.00,
        mrp: 38.00,
        gstPercent: 18,
        totalAmount: 1321.60,
        matchConfidence: 0.65 // Low confidence triggers review needed status
      }
    ]

    // Create OCR Line Items
    for (const line of mockLines) {
      // Fuzzy match name
      const match = medicines.find(m => m.name.toLowerCase().includes(line.medicineName.toLowerCase()) || line.medicineName.toLowerCase().includes(m.name.toLowerCase()))
      
      await prisma.oCRLineItem.create({
        data: {
          jobId: job.id,
          rawText: line.rawText,
          medicineName: line.medicineName,
          matchedMedicineId: match ? match.id : null,
          batchNo: line.batchNo,
          expiryDate: line.expiryDate,
          quantity: line.quantity,
          purchasePrice: line.purchasePrice,
          mrp: line.mrp,
          gstPercent: line.gstPercent,
          totalAmount: line.totalAmount,
          matchConfidence: line.matchConfidence
        }
      })
    }

    // Set final status based on low confidence items
    const finalStatus = mockLines.some(l => l.matchConfidence < 0.8) ? 'REVIEW_NEEDED' : 'CONFIRMED'
    
    const updatedJob = await prisma.invoiceOCRJob.update({
      where: { id: job.id },
      data: { status: finalStatus },
      include: { extractedLines: true }
    })

    return NextResponse.json({ success: true, job: updatedJob })
  } catch (error) {
    console.error('Error starting OCR job:', error)
    return NextResponse.json({ error: 'Failed to process invoice OCR' }, { status: 500 })
  }
}

// PATCH /api/purchases/ocr - Confirm invoice import, create purchase and batch records
export async function PATCH(request: NextRequest) {
  try {
    const data = await request.json()
    const { jobId, supplierId, invoiceNo, items, orgId = 'default-org', userId } = data

    if (!jobId || !supplierId || !invoiceNo || !items || !items.length) {
      return NextResponse.json({ error: 'Missing required parameters to import invoice' }, { status: 400 })
    }

    // 1. Check if job exists
    const job = await prisma.invoiceOCRJob.findUnique({
      where: { id: jobId }
    })

    if (!job) {
      return NextResponse.json({ error: 'OCR Job not found' }, { status: 404 })
    }

    if (job.importedToBatches) {
      return NextResponse.json({ error: 'Invoice already imported' }, { status: 400 })
    }

    let creatorId = userId
    if (!creatorId) {
      const user = await prisma.user.findFirst({
        where: { organizationId: orgId }
      })
      creatorId = user ? user.id : 'default-user-id'
    }

    // Calculate total amount
    const totalAmount = items.reduce((sum: number, item: any) => sum + (item.quantity * item.purchasePrice * (1 + (item.gstPercent || 0) / 100)), 0)

    // Run transaction
    const purchase = await prisma.$transaction(async (tx) => {
      // A. Create Purchase record
      const newPurchase = await tx.purchase.create({
        data: {
          invoiceNo,
          date: new Date(),
          supplierId,
          userId: creatorId,
          subtotal: totalAmount,
          gstAmount: items.reduce((sum: number, item: any) => sum + (item.quantity * item.purchasePrice * ((item.gstPercent || 0) / 100)), 0),
          totalAmount,
          paidAmount: 0,
          balanceAmount: totalAmount,
          paymentStatus: 'PENDING',
          remarks: 'OCR Vision Invoice Import',
          organizationId: orgId
        }
      })

      // B. For each item, update/create Medicine, Batch, and PurchaseItem
      for (const item of items) {
        let medicineId = item.matchedMedicineId

        // If medicine doesn't exist, create it
        if (!medicineId) {
          // Get default category and company
          const defaultCategory = await tx.category.findFirst() || await tx.category.create({ data: { name: 'General' } })
          const defaultCompany = await tx.company.findFirst() || await tx.company.create({ data: { name: 'Generic Manufacturer' } })

          const newMed = await tx.medicine.create({
            data: {
              organizationId: orgId,
              name: item.medicineName,
              salt: 'Paracetamol / Active Ingredient',
              companyId: defaultCompany.id,
              categoryId: defaultCategory.id
            }
          })
          medicineId = newMed.id
        }

        // Check if batch exists
        const existingBatch = await tx.batch.findFirst({
          where: {
            medicineId,
            batchNo: item.batchNo
          }
        })

        let batchId = ''
        if (existingBatch) {
          const updatedBatch = await tx.batch.update({
            where: { id: existingBatch.id },
            data: {
              quantity: existingBatch.quantity + item.quantity,
              expiryDate: new Date(item.expiryDate),
              purchasePrice: item.purchasePrice,
              salePrice: item.mrp || (item.purchasePrice * 1.2),
              isExpired: false
            }
          })
          batchId = updatedBatch.id
        } else {
          const newBatch = await tx.batch.create({
            data: {
              organizationId: orgId,
              medicineId,
              batchNo: item.batchNo,
              expiryDate: new Date(item.expiryDate),
              purchasePrice: item.purchasePrice,
              salePrice: item.mrp || (item.purchasePrice * 1.2),
              quantity: item.quantity
            }
          })
          batchId = newBatch.id
        }

        // Create Purchase Item
        await tx.purchaseItem.create({
          data: {
            purchaseId: newPurchase.id,
            medicineId,
            batchId,
            quantity: item.quantity,
            rate: item.purchasePrice,
            total: item.quantity * item.purchasePrice
          }
        })

        // Log Stock Movement
        await tx.stockMovement.create({
          data: {
            batchId,
            type: 'PURCHASE',
            quantity: item.quantity,
            reason: `OCR Invoice Import ${invoiceNo}`,
            referenceId: newPurchase.id
          }
        })
      }

      // Update OCR job status to imported
      await tx.invoiceOCRJob.update({
        where: { id: jobId },
        data: {
          status: 'IMPORTED',
          importedToBatches: true,
          reviewedAt: new Date(),
          reviewedBy: creatorId
        }
      })

      return newPurchase
    })

    return NextResponse.json({ success: true, purchase })
  } catch (error) {
    console.error('Error importing OCR invoice:', error)
    return NextResponse.json({ error: `Failed to import invoice: ${error instanceof Error ? error.message : 'Unknown error'}` }, { status: 500 })
  }
}
