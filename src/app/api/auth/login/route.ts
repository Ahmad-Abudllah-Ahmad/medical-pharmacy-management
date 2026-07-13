import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'chugtai-medical-store-jwt-secret-2024'

export async function POST(request: NextRequest) {
  try {
    console.log('Login API called')
    
    const body = await request.json()
    const { email, password } = body
    
    console.log('Login attempt for email:', email)

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required' },
        { status: 400 }
      )
    }

    console.log('Attempting to connect to database...')
    
    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        role: true,
        isActive: true,
        phone: true,
        createdAt: true,
        organizationId: true,
        organization: {
          select: {
            type: true,
            name: true
          }
        }
      }
    })

    console.log('User found:', user ? 'Yes' : 'No')

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    if (!user.isActive) {
      return NextResponse.json(
        { success: false, error: 'Account is deactivated. Please contact administrator.' },
        { status: 401 }
      )
    }

    console.log('Verifying password...')
    
    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password)
    
    console.log('Password valid:', isValidPassword)
    
    if (!isValidPassword) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    console.log('Generating JWT token...')
    
    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
        name: user.name
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    )

    // Create user data for response (excluding password)
    const userData = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      isActive: user.isActive,
      createdAt: user.createdAt,
      organizationId: user.organizationId,
      organizationType: user.organization.type,
      organizationName: user.organization.name
    }

    // Try to create audit log (optional - skip if table doesn't exist)
    try {
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: 'LOGIN',
          tableName: 'users',
          recordId: user.id,
          newData: { loginTime: new Date() },
          ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
        }
      })
      console.log('Audit log created successfully')
    } catch (auditError) {
      console.log('Audit log creation failed (table may not exist):', auditError)
      // Continue without audit log
    }

    console.log('Login successful for user:', user.email)
    
    return NextResponse.json({
      success: true,
      data: {
        token,
        user: userData
      },
      message: 'Login successful'
    })

  } catch (error) {
    console.error('Login error details:', error)
    console.error('Error message:', error instanceof Error ? error.message : 'Unknown error')
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace')
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
