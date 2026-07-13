import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

let dbUrl = process.env.DATABASE_URL

// Check if running on Vercel or in serverless environment
if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
  const tempDbPath = '/tmp/dev.db'
  const seedDbPath = path.join(process.cwd(), 'prisma', 'seed.db')
  
  try {
    // Check if the database file already exists in /tmp
    if (!fs.existsSync(tempDbPath)) {
      console.log('Copying seed database to /tmp...')
      if (fs.existsSync(seedDbPath)) {
        fs.copyFileSync(seedDbPath, tempDbPath)
        console.log('Seed database copied successfully.')
      } else {
        console.error('Seed database not found at:', seedDbPath)
      }
    } else {
      console.log('Seed database already exists in /tmp.')
    }
    // Set the dbUrl to point to the temp database
    dbUrl = `file:${tempDbPath}`
  } catch (error) {
    console.error('Failed to set up SQLite in /tmp:', error)
  }
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['query'],
    ...(dbUrl ? { datasources: { db: { url: dbUrl } } } : {})
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

