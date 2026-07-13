import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// GET /api/companies - List all companies
export async function GET() {
  try {
    const companies = await prisma.company.findMany({
      orderBy: { name: 'asc' }
    })

    return NextResponse.json(companies)
  } catch (error) {
    console.error('Error fetching companies:', error)
    return NextResponse.json(
      { error: 'Failed to fetch companies' },
      { status: 500 }
    )
  }
}

// POST /api/companies - Create new company
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, contactPerson, phone, email, address, gstNumber } = body

    if (!name) {
      return NextResponse.json(
        { error: 'Company name is required' },
        { status: 400 }
      )
    }

    // Check if company with this name already exists
    const existingCompany = await prisma.company.findFirst({
      where: { name: { equals: name } }
    })

    if (existingCompany) {
      return NextResponse.json(existingCompany, { status: 200 })
    }

    // Create new company with all fields (matching Prisma schema)
    const company = await prisma.company.create({
      data: {
        name,
        contactPerson,
        phone,
        email,
        address,
        gstNumber
      }
    })

    return NextResponse.json(company, { status: 201 })
  } catch (error) {
    console.error('Error creating company:', error)
    return NextResponse.json(
      { error: 'Failed to create company' },
      { status: 500 }
    )
  }
}
