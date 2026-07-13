const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
  try {
    console.log('🌱 Seeding database with premium medical store data...')

    // 1. Clear existing records in reverse order to avoid foreign key violations
    console.log('🧹 Clearing old transaction data...')
    await prisma.coldChainLog.deleteMany({})
    await prisma.stockMovement.deleteMany({})
    await prisma.auditLog.deleteMany({})
    await prisma.return.deleteMany({})
    await prisma.saleItem.deleteMany({})
    await prisma.sale.deleteMany({})
    await prisma.purchaseItem.deleteMany({})
    await prisma.purchase.deleteMany({})
    
    await prisma.distributionOrderItem.deleteMany({})
    await prisma.distributionOrder.deleteMany({})
    await prisma.purchaseOrderItem.deleteMany({})
    await prisma.purchaseOrder.deleteMany({})
    await prisma.deliveryRoute.deleteMany({})
    
    await prisma.oCRLineItem.deleteMany({})
    await prisma.invoiceOCRJob.deleteMany({})
    await prisma.warehouseStock.deleteMany({})
    
    await prisma.salesVelocity.deleteMany({})
    await prisma.replenishmentRequest.deleteMany({})
    await prisma.demandForecast.deleteMany({})
    await prisma.drugNetworkAlert.deleteMany({})
    
    await prisma.batch.deleteMany({})
    await prisma.medicine.deleteMany({})
    await prisma.category.deleteMany({})
    await prisma.company.deleteMany({})
    await prisma.supplier.deleteMany({})
    await prisma.customer.deleteMany({})
    await prisma.networkLink.deleteMany({})
    await prisma.user.deleteMany({})
    await prisma.expense.deleteMany({})
    await prisma.organization.deleteMany({})
    console.log('✅ Cleaned up old data.')

    // 2. Seed default organization, distributor, and platform organizations
    console.log('🏢 Creating default organization...')
    const defaultOrg = await prisma.organization.create({
      data: {
        id: 'default-org',
        name: 'Chugtai Medical Store',
        type: 'PHARMACY',
        licenseNumber: 'DRAP-12345',
        gstNumber: 'GST-12-34-5678-901-23',
        ntn: '1234567-8',
        city: 'Islamabad',
        province: 'Federal',
        address: 'G-11 Markaz, Islamabad',
        phone: '+92-300-1234567',
        email: 'info@chugtaimedical.com',
        tier: 'STANDARD',
        isActive: true,
        isVerified: true
      }
    })
    console.log('✅ Default organization created.')

    console.log('🏢 Creating distributor organization...')
    const distributorOrg = await prisma.organization.create({
      data: {
        id: 'distributor-org',
        name: 'Al-Hafiz Distributors',
        type: 'DISTRIBUTOR',
        licenseNumber: 'DRAP-DIST-99',
        gstNumber: 'GST-992312-A',
        ntn: '9876543-2',
        city: 'Rawalpindi',
        province: 'Punjab',
        address: 'Medicine Market, Rawalpindi',
        phone: '+92-300-8551234',
        email: 'distributor@alhafiz.com',
        tier: 'STANDARD',
        isActive: true,
        isVerified: true
      }
    })
    console.log('✅ Distributor organization created.')

    console.log('🏢 Creating platform organization...')
    const platformOrg = await prisma.organization.create({
      data: {
        id: 'platform-org',
        name: 'PharmaNet Central Platform',
        type: 'PLATFORM',
        licenseNumber: 'DRAP-PLAT-00',
        city: 'Islamabad',
        province: 'Federal',
        address: 'HQ Blue Area, Islamabad',
        phone: '+92-51-111-222-333',
        email: 'support@pharmanet.com',
        tier: 'ENTERPRISE',
        isActive: true,
        isVerified: true
      }
    })
    console.log('✅ Platform organization created.')

    // 3. Ensure users exist (upsert)
    const hashedPassword = await bcrypt.hash('password123', 12)
    const usersData = [
      {
        name: 'Pharmacy Admin',
        email: 'pharmacy_admin@chugtaimedical.com',
        password: hashedPassword,
        role: 'PHARMACY_ADMIN',
        phone: '+92-300-1234567',
        isActive: true,
        organizationId: 'default-org'
      },
      {
        name: 'Pharmacy Admin (Old)',
        email: 'admin@chugtaimedical.com',
        password: hashedPassword,
        role: 'ADMIN',
        phone: '+92-300-1234567',
        isActive: true,
        organizationId: 'default-org'
      },
      {
        name: 'Ahmad Khan',
        email: 'pharmacist@chugtaimedical.com', 
        password: hashedPassword,
        role: 'PHARMACIST',
        phone: '+92-300-2345678',
        isActive: true,
        organizationId: 'default-org'
      },
      {
        name: 'Ayesha Malik',
        email: 'salesman@chugtaimedical.com',
        password: hashedPassword,
        role: 'SALESMAN',
        phone: '+92-300-5678901',
        isActive: true,
        organizationId: 'default-org'
      },
      {
        name: 'Distributor Admin',
        email: 'distributor@alhafiz.com',
        password: hashedPassword,
        role: 'DISTRIBUTOR_ADMIN',
        phone: '+92-300-8551234',
        isActive: true,
        organizationId: 'distributor-org'
      },
      {
        name: 'Rider Kamran',
        email: 'rider@alhafiz.com',
        password: hashedPassword,
        role: 'DELIVERY_RIDER',
        phone: '+92-333-5556667',
        isActive: true,
        organizationId: 'distributor-org'
      },
      {
        name: 'Platform Super Admin',
        email: 'support@pharmanet.com',
        password: hashedPassword,
        role: 'PLATFORM_ADMIN',
        phone: '+92-51-111-222-333',
        isActive: true,
        organizationId: 'platform-org'
      }
    ]

    const seededUsers = []
    for (const u of usersData) {
      const user = await prisma.user.upsert({
        where: { email: u.email },
        update: {
          name: u.name,
          password: u.password,
          role: u.role,
          phone: u.phone,
          isActive: u.isActive,
          organizationId: u.organizationId
        },
        create: u
      })
      seededUsers.push(user)
    }
    console.log(`✅ Ensured ${seededUsers.length} users in database.`)

    const adminUser = seededUsers.find(u => u.role === 'ADMIN') || seededUsers[0]
    const salesUser = seededUsers.find(u => u.role === 'SALESMAN') || seededUsers[0]

    // 4. Seed Companies
    console.log('🏢 Seeding Companies...')
    const companies = [
      { name: 'Abbott Laboratories', contactPerson: 'Zahid Hussain', phone: '+92-21-111-222-688', email: 'pk.info@abbott.com', address: 'Landhi Industrial Area, Karachi', gstNumber: '1234567-1' },
      { name: 'GlaxoSmithKline (GSK)', contactPerson: 'Bilal Siddiqui', phone: '+92-21-32316000', email: 'pk.customercare@gsk.com', address: 'West Wharf, Karachi', gstNumber: '2345678-2' },
      { name: 'The Searle Company', contactPerson: 'Salman Ahmed', phone: '+92-21-32833005', email: 'info@searlepakistan.com', address: 'Korangi Industrial Area, Karachi', gstNumber: '3456789-3' },
      { name: 'Getz Pharma', contactPerson: 'Dr. Khalid', phone: '+92-21-111-111-511', email: 'info@getzpharma.com', address: 'Korangi, Karachi', gstNumber: '4567890-4' },
      { name: 'Pfizer Pakistan', contactPerson: 'Sarah Khan', phone: '+92-21-32201011', email: 'pfizer.pk@pfizer.com', address: 'Clifton, Karachi', gstNumber: '5678901-5' },
      { name: 'Hilton Pharma', contactPerson: 'Tariq Saeed', phone: '+92-21-111-111-477', email: 'info@hiltonpharma.com', address: 'Korangi Industrial Area, Karachi', gstNumber: '6789012-6' }
    ]

    const seededCompanies = []
    for (const c of companies) {
      const co = await prisma.company.create({ data: c })
      seededCompanies.push(co)
    }
    console.log(`✅ Seeded ${seededCompanies.length} companies.`)

    // 5. Seed Categories
    console.log('🏷️ Seeding Categories...')
    const categories = [
      { name: 'Tablets', description: 'Solid oral dosage forms' },
      { name: 'Capsules', description: 'Soluble gel container oral dosage forms' },
      { name: 'Syrups', description: 'Liquid oral dosage forms' },
      { name: 'Injections', description: 'Liquid intravenous or intramuscular dosage forms' },
      { name: 'Inhalers', description: 'Respiratory pulmonary aerosol dosage forms' },
      { name: 'Ointments', description: 'Topical cream or gel forms' }
    ]

    const seededCategories = []
    for (const cat of categories) {
      const ct = await prisma.category.create({ data: cat })
      seededCategories.push(ct)
    }
    console.log(`✅ Seeded ${seededCategories.length} categories.`)

    const catTablet = seededCategories.find(c => c.name === 'Tablets')
    const catCapsule = seededCategories.find(c => c.name === 'Capsules')
    const catSyrup = seededCategories.find(c => c.name === 'Syrups')
    const catInjection = seededCategories.find(c => c.name === 'Injections')
    const catInhaler = seededCategories.find(c => c.name === 'Inhalers')
    const catOintment = seededCategories.find(c => c.name === 'Ointments')

    const coAbbott = seededCompanies.find(c => c.name.includes('Abbott'))
    const coGSK = seededCompanies.find(c => c.name.includes('Glaxo'))
    const coSearle = seededCompanies.find(c => c.name.includes('Searle'))
    const coGetz = seededCompanies.find(c => c.name.includes('Getz'))
    const coPfizer = seededCompanies.find(c => c.name.includes('Pfizer'))
    const coHilton = seededCompanies.find(c => c.name.includes('Hilton'))

    // 6. Seed Medicines
    console.log('💊 Seeding Medicines...')
    const medicinesData = [
      { name: 'Panadol 500mg', salt: 'Paracetamol', type: 'TABLET', companyId: coGSK.id, categoryId: catTablet.id, minStock: 20, rackNo: 'A-1', description: 'Analgesic and antipyretic', organizationId: 'default-org' },
      { name: 'Augmentin 375mg', salt: 'Co-Amoxiclav', type: 'TABLET', companyId: coGSK.id, categoryId: catTablet.id, minStock: 10, rackNo: 'C-3', description: 'Broad-spectrum antibiotic', organizationId: 'default-org' },
      { name: 'Flagyl 400mg', salt: 'Metronidazole', type: 'TABLET', companyId: coSearle.id, categoryId: catTablet.id, minStock: 15, rackNo: 'B-1', description: 'Antiprotozoal and antibacterial', organizationId: 'default-org' },
      { name: 'Brufen Syrup 120ml', salt: 'Ibuprofen', type: 'SYRUP', companyId: coAbbott.id, categoryId: catSyrup.id, minStock: 12, rackNo: 'A-4', description: 'Anti-inflammatory syrup', organizationId: 'default-org' },
      { name: 'Surbex Z', salt: 'Multivitamins + Zinc', type: 'TABLET', companyId: coAbbott.id, categoryId: catTablet.id, minStock: 8, rackNo: 'D-2', description: 'Dietary supplement', organizationId: 'default-org' },
      { name: 'Ventolin Inhaler', salt: 'Salbutamol', type: 'INHALER', companyId: coGSK.id, categoryId: catInhaler.id, minStock: 5, rackNo: 'E-1', description: 'Bronchodilator for asthma relief', organizationId: 'default-org' },
      { name: 'Arinac Forte', salt: 'Ibuprofen + Pseudoephedrine', type: 'TABLET', companyId: coAbbott.id, categoryId: catTablet.id, minStock: 10, rackNo: 'A-2', description: 'Decongestant and pain reliever', organizationId: 'default-org' },
      { name: 'Lipitor 10mg', salt: 'Atorvastatin', type: 'TABLET', companyId: coPfizer.id, categoryId: catTablet.id, minStock: 6, rackNo: 'B-5', description: 'Cholesterol lowering medication', organizationId: 'default-org' },
      { name: 'Concor 5mg', salt: 'Bisoprolol Fumarate', type: 'TABLET', companyId: coSearle.id, categoryId: catTablet.id, minStock: 8, rackNo: 'B-6', description: 'Beta-blocker for hypertension', organizationId: 'default-org' },
      { name: 'Polyfax Skin Ointment', salt: 'Polymyxin B + Bacitracin', type: 'OINTMENT', companyId: coHilton.id, categoryId: catOintment.id, minStock: 10, rackNo: 'F-2', description: 'Antibiotic skin ointment', organizationId: 'default-org' },
      { name: 'Risek 40mg Capsule', salt: 'Omeprazole', type: 'CAPSULE', companyId: coGetz.id, categoryId: catCapsule.id, minStock: 15, rackNo: 'C-1', description: 'Proton pump inhibitor for acidity', organizationId: 'default-org' }
    ]

    const seededMedicines = []
    for (const med of medicinesData) {
      const m = await prisma.medicine.create({ data: med })
      seededMedicines.push(m)
    }
    console.log(`✅ Seeded ${seededMedicines.length} medicines.`)

    // Helper to add days
    const addDays = (date, days) => {
      const d = new Date(date)
      d.setDate(d.getDate() + days)
      return d
    }

    // 7. Seed Batches (with stock and expiry dates)
    console.log('📦 Seeding Batches...')
    const now = new Date()

    const batchesData = [
      // Panadol 500mg
      { medicineId: seededMedicines[0].id, batchNo: 'P-101', expiryDate: addDays(now, 365), purchasePrice: 2.1, salePrice: 3.5, mrp: 3.5, quantity: 150, gstPercent: 0, barcode: '89610111001', organizationId: 'default-org' },
      { medicineId: seededMedicines[0].id, batchNo: 'P-102', expiryDate: addDays(now, 15), purchasePrice: 2.1, salePrice: 3.5, mrp: 3.5, quantity: 40, gstPercent: 0, barcode: '89610111002', organizationId: 'default-org' },
      { medicineId: seededMedicines[0].id, batchNo: 'P-100', expiryDate: addDays(now, -10), purchasePrice: 2.0, salePrice: 3.2, mrp: 3.5, quantity: 15, gstPercent: 0, barcode: '89610111000', isExpired: true, organizationId: 'default-org' },

      // Augmentin 375mg
      { medicineId: seededMedicines[1].id, batchNo: 'AUG-402', expiryDate: addDays(now, 450), purchasePrice: 18.5, salePrice: 25.0, mrp: 25.0, quantity: 80, gstPercent: 18, barcode: '89610222001', organizationId: 'default-org' },
      { medicineId: seededMedicines[1].id, batchNo: 'AUG-401', expiryDate: addDays(now, 22), purchasePrice: 18.0, salePrice: 24.0, mrp: 25.0, quantity: 8, gstPercent: 18, barcode: '89610222002', organizationId: 'default-org' },

      // Flagyl 400mg
      { medicineId: seededMedicines[2].id, batchNo: 'FLG-701', expiryDate: addDays(now, 280), purchasePrice: 6.5, salePrice: 9.8, mrp: 10.0, quantity: 120, gstPercent: 0, barcode: '89610333001', organizationId: 'default-org' },
      { medicineId: seededMedicines[2].id, batchNo: 'FLG-700', expiryDate: addDays(now, -40), purchasePrice: 6.2, salePrice: 9.5, mrp: 10.0, quantity: 20, gstPercent: 0, barcode: '89610333000', isExpired: true, organizationId: 'default-org' },

      // Brufen Syrup 120ml
      { medicineId: seededMedicines[3].id, batchNo: 'BRF-201', expiryDate: addDays(now, 180), purchasePrice: 65.0, salePrice: 85.0, mrp: 90.0, quantity: 45, gstPercent: 0, barcode: '89610444001', organizationId: 'default-org' },
      { medicineId: seededMedicines[3].id, batchNo: 'BRF-202', expiryDate: addDays(now, 12), purchasePrice: 65.0, salePrice: 85.0, mrp: 90.0, quantity: 3, gstPercent: 0, barcode: '89610444002', organizationId: 'default-org' },

      // Surbex Z
      { medicineId: seededMedicines[4].id, batchNo: 'SRB-01', expiryDate: addDays(now, 500), purchasePrice: 220.0, salePrice: 280.0, mrp: 300.0, quantity: 30, gstPercent: 18, barcode: '89610555001', organizationId: 'default-org' },

      // Ventolin Inhaler
      { medicineId: seededMedicines[5].id, batchNo: 'VNT-99', expiryDate: addDays(now, 600), purchasePrice: 195.0, salePrice: 260.0, mrp: 260.0, quantity: 2, gstPercent: 0, barcode: '89610666001', organizationId: 'default-org' },

      // Arinac Forte
      { medicineId: seededMedicines[6].id, batchNo: 'ARN-11', expiryDate: addDays(now, 300), purchasePrice: 8.5, salePrice: 12.0, mrp: 12.0, quantity: 95, gstPercent: 0, barcode: '89610777001', organizationId: 'default-org' },

      // Lipitor 10mg
      { medicineId: seededMedicines[7].id, batchNo: 'LIP-88', expiryDate: addDays(now, 730), purchasePrice: 120.0, salePrice: 165.0, mrp: 170.0, quantity: 25, gstPercent: 18, barcode: '89610888001', organizationId: 'default-org' },

      // Concor 5mg
      { medicineId: seededMedicines[8].id, batchNo: 'CON-55', expiryDate: addDays(now, 320), purchasePrice: 18.0, salePrice: 25.0, mrp: 25.0, quantity: 15, gstPercent: 18, barcode: '89610999001', organizationId: 'default-org' },

      // Polyfax Ointment
      { medicineId: seededMedicines[9].id, batchNo: 'PFX-33', expiryDate: addDays(now, 400), purchasePrice: 62.0, salePrice: 80.0, mrp: 80.0, quantity: 40, gstPercent: 18, barcode: '89611000001', organizationId: 'default-org' },

      // Risek 40mg Capsule
      { medicineId: seededMedicines[10].id, batchNo: 'RSK-22', expiryDate: addDays(now, 540), purchasePrice: 28.0, salePrice: 38.0, mrp: 40.0, quantity: 110, gstPercent: 18, barcode: '89611111001', organizationId: 'default-org' }
    ]

    const seededBatches = []
    for (const b of batchesData) {
      const ba = await prisma.batch.create({ data: b })
      seededBatches.push(ba)
    }
    console.log(`✅ Seeded ${seededBatches.length} batches.`)

    // Seed Warehouse Stock for Al-Hafiz Distributors (distributor-org)
    console.log('🏭 Seeding Warehouse Stock...')
    const warehouseStockData = [
      { organizationId: 'distributor-org', medicineId: seededMedicines[0].id, batchNo: 'W-PAN-101', expiryDate: addDays(now, 730), purchasePrice: 1.8, tradePrice: 2.1, mrp: 3.5, availableQty: 5000, minOrderQty: 100, gstPercent: 0 },
      { organizationId: 'distributor-org', medicineId: seededMedicines[1].id, batchNo: 'W-AUG-102', expiryDate: addDays(now, 540), purchasePrice: 15.0, tradePrice: 18.5, mrp: 25.0, availableQty: 2500, minOrderQty: 10, gstPercent: 18 },
      { organizationId: 'distributor-org', medicineId: seededMedicines[2].id, batchNo: 'W-FLG-103', expiryDate: addDays(now, 400), purchasePrice: 5.0, tradePrice: 6.5, mrp: 10.0, availableQty: 3000, minOrderQty: 50, gstPercent: 0 },
      { organizationId: 'distributor-org', medicineId: seededMedicines[3].id, batchNo: 'W-BRF-104', expiryDate: addDays(now, 365), purchasePrice: 52.0, tradePrice: 65.0, mrp: 90.0, availableQty: 1200, minOrderQty: 5, gstPercent: 0 },
      { organizationId: 'distributor-org', medicineId: seededMedicines[4].id, batchNo: 'W-SRB-105', expiryDate: addDays(now, 480), purchasePrice: 180.0, tradePrice: 220.0, mrp: 300.0, availableQty: 800, minOrderQty: 5, gstPercent: 18 },
      { organizationId: 'distributor-org', medicineId: seededMedicines[5].id, batchNo: 'W-VNT-106', expiryDate: addDays(now, 600), purchasePrice: 160.0, tradePrice: 195.0, mrp: 260.0, availableQty: 1500, minOrderQty: 2, gstPercent: 0 }
    ]

    for (const w of warehouseStockData) {
      await prisma.warehouseStock.create({ data: w })
    }
    console.log('✅ Warehouse stock seeded.')

    // 8. Seed Customers
    console.log('👥 Seeding Customers...')
    const customersData = [
      { name: 'Muhammad Bilal', phone: '+923009876543', email: 'bilal.khan@gmail.com', address: 'G-11, Islamabad', totalSpent: 1250, totalVisits: 3, discountTier: 'REGULAR', organizationId: 'default-org' },
      { name: 'Aisha Bibi', phone: '+923123456789', email: 'aisha.bibi@yahoo.com', address: 'Johar Town, Lahore', totalSpent: 4800, totalVisits: 8, discountTier: 'SILVER', organizationId: 'default-org' },
      { name: 'Dr. Farooq Shah', phone: '+923334567890', email: 'farooq.med@hotmail.com', address: 'F-8 Medical Center, Islamabad', totalSpent: 18200, totalVisits: 15, discountTier: 'GOLD', organizationId: 'default-org' },
      { name: 'Zainab Ahmed', phone: '+923456789012', email: 'zainab.a@outlook.com', address: 'Clifton, Karachi', totalSpent: 0, totalVisits: 0, discountTier: 'REGULAR', organizationId: 'default-org' }
    ]

    const seededCustomers = []
    for (const cust of customersData) {
      const c = await prisma.customer.create({ data: cust })
      seededCustomers.push(c)
    }
    console.log(`✅ Seeded ${seededCustomers.length} customers.`)

    // 9. Seed Suppliers
    console.log('🤝 Seeding Suppliers...')
    const suppliersData = [
      { name: 'Al-Hafiz Distributors', contactPerson: 'Haji Hafiz', phone: '+92-300-8551234', email: 'hafiz.dist@gmail.com', address: 'Medicine Market, Rawalpindi', gstNumber: 'GST-992312-A', paymentTerms: 'CREDIT', creditDays: 30, totalOutstanding: 145000, organizationId: 'default-org' },
      { name: 'Zia Pharmacy Distributors', contactPerson: 'Zia-ur-Rehman', phone: '+92-321-7788990', email: 'zia.pharma@yahoo.com', address: 'Katchery Bazaar, Faisalabad', gstNumber: 'GST-441232-B', paymentTerms: 'CASH', creditDays: 0, totalOutstanding: 0, organizationId: 'default-org' },
      { name: 'Shaheen Pharma Agencies', contactPerson: 'Asim Jamil', phone: '+92-333-5112233', email: 'Shaheen.agencies@gmail.com', address: 'Blue Area, Islamabad', gstNumber: 'GST-112233-C', paymentTerms: 'CREDIT', creditDays: 15, totalOutstanding: 35000, organizationId: 'default-org' }
    ]

    const seededSuppliers = []
    for (const sup of suppliersData) {
      const s = await prisma.supplier.create({ data: sup })
      seededSuppliers.push(s)
    }
    console.log(`✅ Seeded ${seededSuppliers.length} suppliers.`)

    // 10. Seed Purchases
    console.log('🧾 Seeding Purchases...')
    const purchasesData = [
      {
        invoiceNo: 'PUR-2026-001',
        date: addDays(now, -10),
        userId: adminUser.id,
        supplierId: seededSuppliers[0].id,
        subtotal: 1520,
        gstAmount: 273.6,
        totalAmount: 1793.6,
        paidAmount: 1000,
        balanceAmount: 793.6,
        paymentStatus: 'PARTIAL',
        remarks: 'Received in good condition. Bal to be paid next week.',
        organizationId: 'default-org'
      },
      {
        invoiceNo: 'PUR-2026-002',
        date: addDays(now, -3),
        userId: adminUser.id,
        supplierId: seededSuppliers[1].id,
        subtotal: 9800,
        gstAmount: 0,
        totalAmount: 9800,
        paidAmount: 9800,
        balanceAmount: 0,
        paymentStatus: 'PAID',
        remarks: 'Cash purchase.',
        organizationId: 'default-org'
      }
    ]

    for (const p of purchasesData) {
      const purchase = await prisma.purchase.create({ data: p })
      
      // Seed Purchase Items
      if (p.invoiceNo === 'PUR-2026-001') {
        const item1 = await prisma.purchaseItem.create({
          data: {
            purchaseId: purchase.id,
            medicineId: seededMedicines[0].id, // Panadol
            batchId: seededBatches[0].id,      // P-101
            quantity: 100,
            rate: 2.1,
            gstAmount: 0,
            total: 210
          }
        })
        const item2 = await prisma.purchaseItem.create({
          data: {
            purchaseId: purchase.id,
            medicineId: seededMedicines[1].id, // Augmentin
            batchId: seededBatches[3].id,      // AUG-402
            quantity: 70,
            rate: 18.7,
            gstAmount: 235.62,
            total: 1544.62
          }
        })

        // Log Stock Movements
        await prisma.stockMovement.create({ data: { batchId: seededBatches[0].id, type: 'PURCHASE', quantity: 100, reason: 'Purchase PUR-2026-001', referenceId: purchase.id, date: p.date } })
        await prisma.stockMovement.create({ data: { batchId: seededBatches[3].id, type: 'PURCHASE', quantity: 70, reason: 'Purchase PUR-2026-001', referenceId: purchase.id, date: p.date } })
      } else {
        const item = await prisma.purchaseItem.create({
          data: {
            purchaseId: purchase.id,
            medicineId: seededMedicines[10].id, // Risek
            batchId: seededBatches[13].id,      // RSK-22
            quantity: 350,
            rate: 28.0,
            gstAmount: 0,
            total: 9800
          }
        })

        await prisma.stockMovement.create({ data: { batchId: seededBatches[13].id, type: 'PURCHASE', quantity: 350, reason: 'Purchase PUR-2026-002', referenceId: purchase.id, date: p.date } })
      }
    }
    console.log('✅ Seeded purchase transactions and stock movements.')

    // 11. Seed Sales
    console.log('🛒 Seeding Sales...')
    const salesData = [
      {
        invoiceNo: 'CMS-SALE-001',
        date: addDays(now, -4),
        userId: salesUser.id,
        customerId: seededCustomers[0].id,
        subtotal: 70.0,
        discount: 5.0,
        discountType: 'FLAT',
        gstAmount: 0,
        totalAmount: 65.0,
        paidAmount: 65.0,
        balanceAmount: 0,
        paymentMode: 'CASH',
        paymentStatus: 'PAID',
        remarks: 'Direct cash sale'
      },
      {
        invoiceNo: 'CMS-SALE-002',
        date: addDays(now, -2),
        userId: salesUser.id,
        customerId: seededCustomers[1].id,
        subtotal: 580.0,
        discount: 58.0,
        discountType: 'PERCENT',
        gstAmount: 93.96,
        totalAmount: 615.96,
        paidAmount: 615.96,
        balanceAmount: 0,
        paymentMode: 'CARD',
        paymentStatus: 'PAID',
        remarks: 'Regular customer discount applied'
      },
      {
        invoiceNo: 'CMS-SALE-003',
        date: addDays(now, -1),
        userId: salesUser.id,
        customerId: seededCustomers[2].id,
        subtotal: 1240.0,
        discount: 100.0,
        discountType: 'FLAT',
        gstAmount: 0,
        totalAmount: 1140.0,
        paidAmount: 1000.0,
        balanceAmount: 140.0,
        paymentMode: 'CREDIT',
        paymentStatus: 'PARTIAL',
        remarks: 'Doctor discount. Remaining balance outstanding.'
      },
      {
        invoiceNo: 'CMS-SALE-004',
        date: now,
        userId: salesUser.id,
        customerId: null,
        subtotal: 170.0,
        discount: 0,
        discountType: 'FLAT',
        gstAmount: 0,
        totalAmount: 170.0,
        paidAmount: 170.0,
        balanceAmount: 0,
        paymentMode: 'CASH',
        paymentStatus: 'PAID',
        remarks: 'Walk-in customer'
      },
      {
        invoiceNo: 'CMS-SALE-005',
        date: now,
        userId: salesUser.id,
        customerId: seededCustomers[0].id,
        subtotal: 380.0,
        discount: 20.0,
        discountType: 'FLAT',
        gstAmount: 64.8,
        totalAmount: 424.8,
        paidAmount: 500.0,
        balanceAmount: -75.2,
        paymentMode: 'CASH',
        paymentStatus: 'PAID',
        remarks: 'Simulated WhatsApp Sync checkout'
      }
    ]

    for (const s of salesData) {
      const sale = await prisma.sale.create({
        data: {
          invoiceNo: s.invoiceNo,
          date: s.date,
          userId: s.userId,
          customerId: s.customerId,
          subtotal: s.subtotal,
          discount: s.discount,
          discountType: s.discountType,
          gstAmount: s.gstAmount,
          totalAmount: s.totalAmount,
          paidAmount: s.paidAmount,
          balanceAmount: Math.max(0, s.balanceAmount),
          paymentMode: s.paymentMode,
          paymentStatus: s.paymentStatus,
          remarks: s.remarks,
          createdAt: s.date,
          updatedAt: s.date,
          organizationId: 'default-org'
        }
      })

      if (s.invoiceNo === 'CMS-SALE-001') {
        await prisma.saleItem.create({ data: { saleId: sale.id, medicineId: seededMedicines[0].id, batchId: seededBatches[0].id, quantity: 20, rate: 3.5, discount: 0, gstAmount: 0, total: 70.0 } })
        await prisma.stockMovement.create({ data: { batchId: seededBatches[0].id, type: 'SALE', quantity: -20, reason: 'Sale CMS-SALE-001', referenceId: sale.id, date: s.date } })
      } else if (s.invoiceNo === 'CMS-SALE-002') {
        await prisma.saleItem.create({ data: { saleId: sale.id, medicineId: seededMedicines[1].id, batchId: seededBatches[3].id, quantity: 12, rate: 25.0, discount: 0, gstAmount: 54.0, total: 300.0 } })
        await prisma.stockMovement.create({ data: { batchId: seededBatches[3].id, type: 'SALE', quantity: -12, reason: 'Sale CMS-SALE-002', referenceId: sale.id, date: s.date } })

        await prisma.saleItem.create({ data: { saleId: sale.id, medicineId: seededMedicines[3].id, batchId: seededBatches[7].id, quantity: 2, rate: 85.0, discount: 0, gstAmount: 0, total: 170.0 } })
        await prisma.stockMovement.create({ data: { batchId: seededBatches[7].id, type: 'SALE', quantity: -2, reason: 'Sale CMS-SALE-002', referenceId: sale.id, date: s.date } })

        await prisma.saleItem.create({ data: { saleId: sale.id, medicineId: seededMedicines[4].id, batchId: seededBatches[9].id, quantity: 1, rate: 280.0, discount: 0, gstAmount: 50.4, total: 280.0 } })
        await prisma.stockMovement.create({ data: { batchId: seededBatches[9].id, type: 'SALE', quantity: -1, reason: 'Sale CMS-SALE-002', referenceId: sale.id, date: s.date } })
      } else if (s.invoiceNo === 'CMS-SALE-003') {
        await prisma.saleItem.create({ data: { saleId: sale.id, medicineId: seededMedicines[10].id, batchId: seededBatches[13].id, quantity: 20, rate: 38.0, discount: 0, gstAmount: 136.8, total: 760.0 } })
        await prisma.stockMovement.create({ data: { batchId: seededBatches[13].id, type: 'SALE', quantity: -20, reason: 'Sale CMS-SALE-003', referenceId: sale.id, date: s.date } })

        await prisma.saleItem.create({ data: { saleId: sale.id, medicineId: seededMedicines[5].id, batchId: seededBatches[10].id, quantity: 1, rate: 260.0, discount: 0, gstAmount: 0, total: 260.0 } })
        await prisma.stockMovement.create({ data: { batchId: seededBatches[10].id, type: 'SALE', quantity: -1, reason: 'Sale CMS-SALE-003', referenceId: sale.id, date: s.date } })
      } else if (s.invoiceNo === 'CMS-SALE-004') {
        await prisma.saleItem.create({ data: { saleId: sale.id, medicineId: seededMedicines[3].id, batchId: seededBatches[7].id, quantity: 2, rate: 85.0, discount: 0, gstAmount: 0, total: 170.0 } })
        await prisma.stockMovement.create({ data: { batchId: seededBatches[7].id, type: 'SALE', quantity: -2, reason: 'Sale CMS-SALE-004', referenceId: sale.id, date: s.date } })
      } else if (s.invoiceNo === 'CMS-SALE-005') {
        await prisma.saleItem.create({ data: { saleId: sale.id, medicineId: seededMedicines[0].id, batchId: seededBatches[0].id, quantity: 20, rate: 3.5, discount: 0, gstAmount: 0, total: 70.0 } })
        await prisma.stockMovement.create({ data: { batchId: seededBatches[0].id, type: 'SALE', quantity: -20, reason: 'Sale CMS-SALE-005', referenceId: sale.id, date: s.date } })

        await prisma.saleItem.create({ data: { saleId: sale.id, medicineId: seededMedicines[10].id, batchId: seededBatches[13].id, quantity: 10, rate: 38.0, discount: 0, gstAmount: 68.4, total: 380.0 } })
        await prisma.stockMovement.create({ data: { batchId: seededBatches[13].id, type: 'SALE', quantity: -10, reason: 'Sale CMS-SALE-005', referenceId: sale.id, date: s.date } })
      }
    }
    console.log('✅ Seeded sales transactions and stock movements.')

    // 12. Seed Expenses
    console.log('💸 Seeding Expenses...')
    const expensesData = [
      { title: 'Shop Monthly Rent', amount: 35000, category: 'RENT', description: 'Rent payment for G-11 shop space', date: addDays(now, -15), organizationId: 'default-org' },
      { title: 'Electricity Bill - May 2026', amount: 18400, category: 'UTILITIES', description: 'IESCO electricity bill', date: addDays(now, -8), organizationId: 'default-org' },
      { title: 'Internet & Telephone', amount: 3200, category: 'UTILITIES', description: 'PTCL broadband connection', date: addDays(now, -5), organizationId: 'default-org' },
      { title: 'Stationery & Receipt Paper rolls', amount: 1500, category: 'OFFICE_EXPENSE', description: 'Bought 10 rolls of thermal printing paper', date: addDays(now, -2), organizationId: 'default-org' }
    ]

    for (const exp of expensesData) {
      await prisma.expense.create({ data: exp })
    }
    console.log('✅ Seeded expenses.')

    // 13. Seed Returns
    console.log('🔄 Seeding Returns...')
    const returnSale = await prisma.sale.findFirst({ where: { invoiceNo: 'CMS-SALE-001' } })
    if (returnSale) {
      await prisma.return.create({
        data: {
          type: 'SALE',
          saleId: returnSale.id,
          reason: 'Customer requested refund. Unopened strip.',
          quantity: 10,
          amount: 35.0,
          status: 'COMPLETED',
          date: addDays(now, -3),
          organizationId: 'default-org'
        }
      })
    }
    console.log('✅ Seeded return transactions.')

    console.log('\n🎉 Seeding finished successfully!')
  } catch (error) {
    console.error('❌ Error during seeding:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main()
