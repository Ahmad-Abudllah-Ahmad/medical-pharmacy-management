import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')
    const type = searchParams.get('type') // 'sold' or 'purchased'

    console.log('Medicine search API called with:', { query, type })

    if (!query || query.length < 2) {
      return NextResponse.json({ medicines: [] })
    }

    let medicines: any[] = []

    if (type === 'sold') {
      // For customer returns - search medicines that have been sold
      const saleItems = await prisma.saleItem.findMany({
        where: {
          batch: {
            medicine: {
              name: {
                contains: query
              }
            }
          }
        },
        include: {
          batch: {
            include: {
              medicine: {
                include: {
                  company: true
                }
              }
            }
          },
          sale: {
            select: {
              id: true,
              invoiceNo: true,
              date: true
            }
          }
        },
        distinct: ['batchId'],
        take: 10,
        orderBy: {
          sale: {
            date: 'desc'
          }
        }
      })

      medicines = saleItems.map(item => ({
        id: item.batch.medicine.id,
        name: item.batch.medicine.name,
        salt: item.batch.medicine.salt,
        company: item.batch.medicine.company?.name,
        batchNo: item.batch.batchNo,
        saleId: item.sale.id,
        invoiceNo: item.sale.invoiceNo,
        saleDate: item.sale.date,
        type: 'sold'
      }))
      
      console.log('Found sold medicines:', medicines.length)
    } else if (type === 'purchased') {
      // For supplier returns - search medicines that have been purchased
      const batches = await prisma.batch.findMany({
        where: {
          medicine: {
            name: {
              contains: query
            }
          },
          quantity: {
            gt: 0 // Only show medicines with stock
          }
        },
        include: {
          medicine: {
            include: {
              company: true
            }
          },
          purchaseItems: {
            include: {
              purchase: {
                select: {
                  id: true,
                  invoiceNo: true,
                  date: true
                }
              }
            },
            take: 1,
            orderBy: {
              purchase: {
                date: 'desc'
              }
            }
          }
        },
        take: 10,
        orderBy: {
          createdAt: 'desc'
        }
      })

      medicines = batches.map(batch => ({
        id: batch.medicine.id,
        name: batch.medicine.name,
        salt: batch.medicine.salt,
        company: batch.medicine.company?.name,
        batchNo: batch.batchNo,
        expiryDate: batch.expiryDate,
        quantity: batch.quantity,
        purchaseId: batch.purchaseItems[0]?.purchase?.id,
        invoiceNo: batch.purchaseItems[0]?.purchase?.invoiceNo,
        purchaseDate: batch.purchaseItems[0]?.purchase?.date,
        type: 'purchased'
      }))
      
      console.log('Found purchased medicines:', medicines.length)
    } else {
      // General search - all medicines in inventory
      const allMedicines = await prisma.medicine.findMany({
        where: {
          name: {
            contains: query
          }
        },
        include: {
          company: true,
          batches: {
            where: {
              quantity: {
                gt: 0
              }
            },
            take: 1,
            orderBy: {
              expiryDate: 'asc'
            }
          }
        },
        take: 10,
        orderBy: {
          name: 'asc'
        }
      })

      medicines = allMedicines.map(medicine => ({
        id: medicine.id,
        name: medicine.name,
        salt: medicine.salt,
        company: medicine.company?.name,
        batchNo: medicine.batches[0]?.batchNo,
        quantity: medicine.batches[0]?.quantity,
        type: 'general'
      }))
    }

    return NextResponse.json({ medicines })
  } catch (error) {
    console.error('Error searching medicines:', error)
    return NextResponse.json(
      { error: 'Failed to search medicines' },
      { status: 500 }
    )
  }
}
