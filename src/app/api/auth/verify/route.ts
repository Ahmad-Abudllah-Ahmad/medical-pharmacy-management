import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'
import { prisma } from '@/lib/prisma'

const JWT_SECRET = process.env.JWT_SECRET || 'chugtai-medical-store-jwt-secret-2024'

export async function POST(request: NextRequest) {
  try {
    console.log('Token verification API called')
    
    const body = await request.json()
    const { token } = body
    
    console.log('Verifying token:', token ? 'Token provided' : 'No token provided')

    if (!token) {
      console.log('No token provided in request')
      return NextResponse.json(
        { success: false, error: 'Token is required' },
        { status: 400 }
      )
    }

    console.log('Attempting to verify JWT token...')
    
    // Verify JWT token
    const decoded = jwt.verify(token, JWT_SECRET) as any
    
    console.log('JWT token decoded successfully, userId:', decoded.userId)

    console.log('Looking up user in database...')
    
    // Check if user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        name: true,
        email: true,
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

    console.log('User lookup result:', user ? 'User found' : 'User not found')

    if (!user) {
      console.log('User not found in database')
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 401 }
      )
    }

    if (!user.isActive) {
      console.log('User account is inactive')
      return NextResponse.json(
        { success: false, error: 'Account is deactivated' },
        { status: 401 }
      )
    }

    console.log('Token verification successful for user:', user.email)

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
    
    return NextResponse.json({
      success: true,
      data: {
        user: userData,
        tokenValid: true
      }
    })

  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      console.error('JWT Error:', error.message)
      return NextResponse.json(
        { success: false, error: 'Invalid token format' },
        { status: 401 }
      )
    } else if (error instanceof jwt.TokenExpiredError) {
      console.error('JWT Expired:', error.message)
      return NextResponse.json(
        { success: false, error: 'Token has expired' },
        { status: 401 }
      )
    } else {
      console.error('Token verification error details:', error)
      console.error('Error message:', error instanceof Error ? error.message : 'Unknown error')
      return NextResponse.json(
        { success: false, error: 'Invalid or expired token' },
        { status: 401 }
      )
    }
  }
}

// Helper function moved to avoid invalid export in API route
// This function should be moved to a separate utility file if needed elsewhere
