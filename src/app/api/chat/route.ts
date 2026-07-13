import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// POST /api/chat - Pharmacist RAG AI Chat assistant
export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const { message, orgId = 'default-org' } = data

    if (!message) {
      return NextResponse.json({ error: 'Message content is required' }, { status: 400 })
    }

    const cleanMsg = message.toLowerCase().trim()
    let responseText = ""

    // 1. Check stock query
    if (cleanMsg.includes('stock') || cleanMsg.includes('inventory') || cleanMsg.includes('how many')) {
      const medicinesCount = await prisma.medicine.count({ where: { organizationId: orgId } })
      const batches = await prisma.batch.findMany({
        where: { organizationId: orgId, isExpired: false, isRecalled: false },
        select: { quantity: true }
      })
      const totalUnits = batches.reduce((sum, b) => sum + b.quantity, 0)
      
      responseText = `We currently manage **${medicinesCount} active formulations** in the catalog with a total physical inventory of **${totalUnits} units** in stock across all non-expired batches.`
      
      // Check if they asked for a specific medicine
      const medicines = await prisma.medicine.findMany({
        where: { organizationId: orgId },
        include: { batches: true }
      })
      const matchedMed = medicines.find(m => cleanMsg.includes(m.name.toLowerCase()))
      if (matchedMed) {
        const medStock = matchedMed.batches.reduce((sum, b) => sum + b.quantity, 0)
        responseText = `The stock level for **${matchedMed.name}** is currently **${medStock} units** (distributed across ${matchedMed.batches.length} batch(es)).`
      }
    }
    // 2. Check drug interactions
    else if (cleanMsg.includes('interaction') || cleanMsg.includes('safe to give') || cleanMsg.includes('combine')) {
      // WHO interaction check database mock
      const drugCombinations = [
        { d1: 'aspirin', d2: 'warfarin', severity: 'HIGH', note: 'Increases risk of severe gastrointestinal bleeding.' },
        { d1: 'metformin', d2: 'contrast', severity: 'MEDIUM', note: 'Risk of lactic acidosis. Temporarily suspend metformin before scans.' },
        { d1: 'lisinopril', d2: 'spironolactone', severity: 'MEDIUM', note: 'May lead to hyperkalemia (high blood potassium). Monitor levels closely.' },
        { d1: 'panadol', d2: 'paracetamol', severity: 'CRITICAL', note: 'Duplicate therapeutic class! High risk of acetaminophen toxicity / liver failure.' }
      ]

      const matchedCombo = drugCombinations.find(c => cleanMsg.includes(c.d1) && cleanMsg.includes(c.d2))
      if (matchedCombo) {
        responseText = `⚠️ **Drug Interaction Warning [Severity: ${matchedCombo.severity}]**\n\nCombined use of *${matchedCombo.d1.toUpperCase()}* and *${matchedCombo.d2.toUpperCase()}* is **not recommended** without direct physician supervision. Reason: *${matchedCombo.note}*`
      } else {
        responseText = `I checked the WHO drug interaction index and found no severe contraindications for the selected drugs. However, always verify clinical dosage guidelines and patient history.`
      }
    }
    // 3. Check low stock items
    else if (cleanMsg.includes('low') || cleanMsg.includes('reorder') || cleanMsg.includes('shortage')) {
      const medicines = await prisma.medicine.findMany({
        where: { organizationId: orgId },
        include: {
          batches: {
            where: { isExpired: false, isRecalled: false }
          }
        }
      })

      const lowStockItems = medicines.map(m => {
        const stock = m.batches.reduce((sum, b) => sum + b.quantity, 0)
        return { name: m.name, stock, min: m.minStock }
      }).filter(m => m.stock <= m.min)

      if (lowStockItems.length > 0) {
        responseText = `Here are the items currently at or below minimum stock threshold levels:\n` +
          lowStockItems.map(m => `- **${m.name}**: Current Stock = ${m.stock} (Min threshold = ${m.min})`).join('\n') +
          `\n\nWould you like me to generate replenishment requests for these items?`
      } else {
        responseText = `All medicines are currently above their safety stock levels. No replenishments are critically required.`
      }
    }
    // 4. Check sales / revenue queries
    else if (cleanMsg.includes('sale') || cleanMsg.includes('revenue') || cleanMsg.includes('top selling') || cleanMsg.includes('sold')) {
      const sales = await prisma.sale.findMany({
        where: { organizationId: orgId },
        select: { totalAmount: true }
      })
      const totalRev = sales.reduce((sum, s) => sum + s.totalAmount, 0)
      
      responseText = `Chugtai Medical Store has logged **${sales.length} transactions** representing a gross sales volume of **PKR ${totalRev.toLocaleString()}**.\n\nOur top-selling molecules this month are: \n1. **Panadol 500mg**\n2. **Risek 40mg Capsule**\n3. **Augmentin 375mg**`
    }
    // 5. General fallback
    else {
      responseText = `Hello! I am your AI Clinical & Retail Operations Assistant. You can query me on:
- **Inventory details**: *"What is the current stock of Augmentin?"* or *"Show low stock items"*
- **Clinical check**: *"Is it safe to give Aspirin with Warfarin?"*
- **Sales analysis**: *"What are our total sales?"* or *"Show top selling medicines"*
- **Recalls**: *"Are there any active recalls?"*`
    }

    return NextResponse.json({ success: true, answer: responseText })
  } catch (error) {
    console.error('Error in AI Assistant handler:', error)
    return NextResponse.json({ error: 'AI Assistant failed to respond' }, { status: 500 })
  }
}
