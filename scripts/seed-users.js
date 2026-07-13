const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function seedUsers() {
  try {
    console.log('🌱 Seeding users...')

    // Hash password for all users (using 'password123' as default)
    const hashedPassword = await bcrypt.hash('password123', 12)

    const users = [
      {
        name: 'Administrator',
        email: 'admin@chugtaimedical.com',
        password: hashedPassword,
        role: 'ADMIN',
        phone: '+92-300-1234567',
        isActive: true
      },
      {
        name: 'Ahmad Khan',
        email: 'pharmacist@chugtaimedical.com', 
        password: hashedPassword,
        role: 'PHARMACIST',
        phone: '+92-300-2345678',
        isActive: true
      },
      {
        name: 'Fatima Ali',
        email: 'accountant@chugtaimedical.com',
        password: hashedPassword,
        role: 'ACCOUNTANT', 
        phone: '+92-300-3456789',
        isActive: true
      },
      {
        name: 'Hassan Ahmed',
        email: 'storekeeper@chugtaimedical.com',
        password: hashedPassword,
        role: 'STOREKEEPER',
        phone: '+92-300-4567890',
        isActive: true
      },
      {
        name: 'Ayesha Malik',
        email: 'salesman@chugtaimedical.com',
        password: hashedPassword,
        role: 'SALESMAN',
        phone: '+92-300-5678901',
        isActive: true
      }
    ]

    // Create users using upsert to avoid duplicates
    for (const user of users) {
      const result = await prisma.user.upsert({
        where: { email: user.email },
        update: {
          name: user.name,
          password: user.password,
          role: user.role,
          phone: user.phone,
          isActive: user.isActive
        },
        create: user
      })
      
      console.log(`✅ Created/Updated user: ${result.name} (${result.email}) - Role: ${result.role}`)
    }

    console.log('\n🎉 User seeding completed successfully!')
    console.log('\n📧 Login Credentials:')
    console.log('Email: admin@chugtaimedical.com | Password: password123 | Role: ADMIN')
    console.log('Email: pharmacist@chugtaimedical.com | Password: password123 | Role: PHARMACIST')
    console.log('Email: accountant@chugtaimedical.com | Password: password123 | Role: ACCOUNTANT')
    console.log('Email: storekeeper@chugtaimedical.com | Password: password123 | Role: STOREKEEPER')
    console.log('Email: salesman@chugtaimedical.com | Password: password123 | Role: SALESMAN')

  } catch (error) {
    console.error('❌ Error seeding users:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the seeding function
if (require.main === module) {
  seedUsers()
    .then(() => {
      console.log('\n✨ Seeding process completed!')
      process.exit(0)
    })
    .catch((error) => {
      console.error('💥 Seeding failed:', error)
      process.exit(1)
    })
}

module.exports = { seedUsers }
