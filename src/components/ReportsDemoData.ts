// Chugtai Medical Store - Reports Demo/Mock Datasets

export const demoSalesData = {
  summary: {
    totalSales: 2450890,
    totalTransactions: 1240,
    totalProfit: 490178,
    averageOrderValue: 1976.52
  },
  fixedPeriods: {
    daily: { sales: 82450, transactions: 42, profit: 16490 },
    weekly: { sales: 574200, transactions: 290, profit: 114840 },
    monthly: { sales: 2450890, transactions: 1240, profit: 490178 }
  },
  periods: {
    daily: { sales: 82450, transactions: 42, profit: 16490 },
    weekly: { sales: 574200, transactions: 290, profit: 114840 },
    monthly: { sales: 2450890, transactions: 1240, profit: 490178 }
  },
  topProducts: [
    { name: 'Panadol 500mg (GSK)', quantity: 450, revenue: 6750 },
    { name: 'Augmentin 625mg (Pfizer)', quantity: 380, revenue: 144400 },
    { name: 'Arinac Forte (Abbott)', quantity: 310, revenue: 9300 },
    { name: 'Surbex-Z Tablets (Abbott)', quantity: 280, revenue: 98000 },
    { name: 'Softin 10mg (Ferozsons)', quantity: 240, revenue: 12000 },
    { name: 'Loprin 75mg (Pharmedic)', quantity: 210, revenue: 3150 },
    { name: 'Brufen 400mg (Abbott)', quantity: 190, revenue: 7600 },
    { name: 'Risek 40mg (Getz)', quantity: 180, revenue: 86400 },
    { name: 'Klaricid 250mg (Abbott)', quantity: 150, revenue: 67500 },
    { name: 'Ventolin Inhaler (GSK)', quantity: 130, revenue: 45500 }
  ],
  // Chart Data
  dailyTrend: [
    { label: 'Jun 01', value: 72000 },
    { label: 'Jun 05', value: 78000 },
    { label: 'Jun 10', value: 85000 },
    { label: 'Jun 15', value: 81000 },
    { label: 'Jun 20', value: 92000 },
    { label: 'Jun 25', value: 82450 }
  ],
  categoryBreakdown: [
    { label: 'Tablets', value: 1245000, percentage: 50.8, color: '#3B82F6' },
    { label: 'Syrups', value: 490178, percentage: 20.0, color: '#10B981' },
    { label: 'Injections', value: 367633, percentage: 15.0, color: '#F59E0B' },
    { label: 'Capsules', value: 245089, percentage: 10.0, color: '#8B5CF6' },
    { label: 'Others', value: 102990, percentage: 4.2, color: '#EC4899' }
  ],
  orderValueDistribution: [
    { label: '0 - 500 PKR', value: 450 },
    { label: '500 - 2k PKR', value: 520 },
    { label: '2k - 5k PKR', value: 210 },
    { label: '5k+ PKR', value: 60 }
  ],
  hourlyPeak: [
    { label: '09 AM', value: 15 },
    { label: '11 AM', value: 35 },
    { label: '01 PM', value: 45 },
    { label: '04 PM', value: 85 },
    { label: '07 PM', value: 125 },
    { label: '09 PM', value: 95 }
  ],
  profitMarginTrend: [
    { label: 'Jan', value: 19.8 },
    { label: 'Feb', value: 20.1 },
    { label: 'Mar', value: 19.5 },
    { label: 'Apr', value: 20.4 },
    { label: 'May', value: 20.0 },
    { label: 'Jun', value: 20.2 }
  ]
}

export const demoPurchaseData = {
  summary: {
    totalPurchases: 86,
    totalAmount: 1845000,
    totalItems: 4200,
    averageOrderValue: 21453.48
  },
  periods: {
    daily: { purchases: 2, amount: 45000 },
    weekly: { purchases: 15, amount: 320000 },
    monthly: { purchases: 86, amount: 1845000 }
  },
  topSuppliers: [
    { name: 'GSK Pakistan Distribution', totalPurchases: 24, totalAmount: 580000, totalItems: 1200 },
    { name: 'Pfizer Pakistan', totalPurchases: 18, totalAmount: 490000, totalItems: 850 },
    { name: 'Abbott Laboratories', totalPurchases: 15, totalAmount: 380000, totalItems: 980 },
    { name: 'Getz Pharma', totalPurchases: 12, totalAmount: 220000, totalItems: 670 },
    { name: 'Ferozsons Laboratories', totalPurchases: 10, totalAmount: 125000, totalItems: 400 },
    { name: 'Searle Company Ltd', totalPurchases: 7, totalAmount: 50000, totalItems: 100 }
  ],
  topMedicines: [
    { medicineName: 'Augmentin 625mg', supplierName: 'Pfizer Pakistan', quantity: 200, rate: 320, totalAmount: 64000, purchaseDate: '2026-06-20', invoiceNo: 'PFI-9921' },
    { medicineName: 'Surbex-Z Tablets', supplierName: 'Abbott Laboratories', quantity: 150, rate: 290, totalAmount: 43500, purchaseDate: '2026-06-18', invoiceNo: 'ABB-4021' },
    { medicineName: 'Panadol 500mg', supplierName: 'GSK Pakistan Distribution', quantity: 1000, rate: 12, totalAmount: 12000, purchaseDate: '2026-06-24', invoiceNo: 'GSK-1120' },
    { medicineName: 'Risek 40mg', supplierName: 'Getz Pharma', quantity: 80, rate: 410, totalAmount: 32800, purchaseDate: '2026-06-22', invoiceNo: 'GTZ-7731' },
    { medicineName: 'Klaricid 250mg', supplierName: 'Abbott Laboratories', quantity: 50, rate: 380, totalAmount: 19000, purchaseDate: '2026-06-15', invoiceNo: 'ABB-3982' }
  ],
  // Chart Data
  monthlyVolume: [
    { label: 'Jan', value: 240000 },
    { label: 'Feb', value: 290000 },
    { label: 'Mar', value: 310000 },
    { label: 'Apr', value: 280000 },
    { label: 'May', value: 350000 },
    { label: 'Jun', value: 375000 }
  ],
  supplierShares: [
    { label: 'GSK', value: 580000, percentage: 31.4, color: '#3B82F6' },
    { label: 'Pfizer', value: 490000, percentage: 26.6, color: '#10B981' },
    { label: 'Abbott', value: 380000, percentage: 20.6, color: '#F59E0B' },
    { label: 'Getz', value: 220000, percentage: 11.9, color: '#8B5CF6' },
    { label: 'Others', value: 175000, percentage: 9.5, color: '#EC4899' }
  ],
  leadTimes: [
    { label: 'GSK Pakistan', value: 2 },
    { label: 'Pfizer Pak', value: 3 },
    { label: 'Abbott Lab', value: 2 },
    { label: 'Getz Pharma', value: 4 },
    { label: 'Ferozsons', value: 5 },
    { label: 'Searle Company', value: 3 }
  ],
  paymentTerms: [
    { label: 'Cash On Delivery', value: 45, percentage: 52.3, color: '#10B981' },
    { label: '30 Days Credit', value: 31, percentage: 36.0, color: '#3B82F6' },
    { label: 'Advance Payment', value: 10, percentage: 11.7, color: '#F59E0B' }
  ],
  categoryPurchaseDistribution: [
    { label: 'Tablets', value: 850000 },
    { label: 'Capsules', value: 420000 },
    { label: 'Syrups', value: 380000 },
    { label: 'Injections', value: 195000 }
  ]
}

export const demoStockData = {
  summary: {
    totalMedicines: 450,
    totalStock: 18900,
    totalValue: 3450000,
    lowStockItems: 18,
    outOfStockItems: 5
  },
  lowStockMedicines: [
    { name: 'Augmentin Syrup 156mg', currentStock: 4, minStock: 15, value: 1040, status: 'LOW_STOCK' },
    { name: 'Ventolin Inhaler', currentStock: 3, minStock: 10, value: 1050, status: 'LOW_STOCK' },
    { name: 'Polyfax Skin Ointment', currentStock: 2, minStock: 8, value: 240, status: 'LOW_STOCK' },
    { name: 'Amoxil 250mg Capsules', currentStock: 5, minStock: 20, value: 750, status: 'LOW_STOCK' },
    { name: 'Brufen 200mg Syrup', currentStock: 6, minStock: 15, value: 540, status: 'LOW_STOCK' }
  ],
  outOfStockMedicines: [
    { name: 'Calpol Syrup', currentStock: 0, minStock: 25, value: 0, status: 'OUT_OF_STOCK' },
    { name: 'Flagyl 400mg Tablets', currentStock: 0, minStock: 50, value: 0, status: 'OUT_OF_STOCK' },
    { name: 'Gaviscon Liquid 150ml', currentStock: 0, minStock: 12, value: 0, status: 'OUT_OF_STOCK' },
    { name: 'Panadol Extra Tablets', currentStock: 0, minStock: 100, value: 0, status: 'OUT_OF_STOCK' },
    { name: 'Loprin 75mg Tablets', currentStock: 0, minStock: 30, value: 0, status: 'OUT_OF_STOCK' }
  ],
  medicines: [
    { name: 'Panadol 500mg', currentStock: 1200, minStock: 200, value: 18000, status: 'IN_STOCK' },
    { name: 'Augmentin 625mg', currentStock: 180, minStock: 30, value: 68400, status: 'IN_STOCK' },
    { name: 'Surbex-Z Tablets', currentStock: 240, minStock: 40, value: 84000, status: 'IN_STOCK' },
    { name: 'Brufen 400mg', currentStock: 600, minStock: 100, value: 24000, status: 'IN_STOCK' },
    { name: 'Risek 40mg Capsules', currentStock: 350, minStock: 50, value: 168000, status: 'IN_STOCK' }
  ],
  // Chart Data
  categoryValuation: [
    { label: 'Tablets', value: 1850000 },
    { label: 'Capsules', value: 720000 },
    { label: 'Injections', value: 480000 },
    { label: 'Syrups', value: 310000 },
    { label: 'Others', value: 90000 }
  ],
  stockStatus: [
    { label: 'In Stock', value: 427, percentage: 94.9, color: '#10B981' },
    { label: 'Low Stock', value: 18, percentage: 4.0, color: '#F59E0B' },
    { label: 'Out of Stock', value: 5, percentage: 1.1, color: '#EF4444' }
  ],
  highValueMedicines: [
    { label: 'Risek 40mg', value: 168000 },
    { label: 'Augmentin 625', value: 68400 },
    { label: 'Surbex-Z Tab', value: 84000 },
    { label: 'Zinacef 750mg Inj', value: 52000 },
    { label: 'Lipitor 10mg Tab', value: 48000 }
  ],
  stockAgeing: [
    { label: '< 30 Days', value: 55, percentage: 55.0, color: '#10B981' },
    { label: '30 - 90 Days', value: 30, percentage: 30.0, color: '#3B82F6' },
    { label: '90 - 180 Days', value: 12, percentage: 12.0, color: '#F59E0B' },
    { label: '180+ Days', value: 3, percentage: 3.0, color: '#EF4444' }
  ],
  rackOccupancy: [
    { label: 'Rack A (Tab)', value: 85 },
    { label: 'Rack B (Syr)', value: 72 },
    { label: 'Rack C (Caps)', value: 64 },
    { label: 'Rack D (Gen)', value: 48 },
    { label: 'Cold Storage', value: 78 }
  ]
}

export const demoExpiryData = {
  summary: {
    totalExpiring: 45,
    expiredItems: 8,
    expiredCount: 8,
    criticalCount: 5,
    warningCount: 12,
    sixtyDayCount: 20,
    totalValue: 98400,
    totalAtRiskValue: 42500,
    totalSixtyDayValue: 31200
  },
  categories: {
    expired: [
      { name: 'Brufen Syrup 120ml', batchNumber: 'BR-8821', expiryDate: '2026-05-15', daysLeft: -42, daysOverdue: 42, quantity: 24, value: 2400, company: 'Abbott Laboratories' },
      { name: 'Polyfax Eye Ointment', batchNumber: 'PL-3920', expiryDate: '2026-06-01', daysLeft: -25, daysOverdue: 25, quantity: 15, value: 1200, company: 'GSK Pakistan' },
      { name: 'Disprin Tablets', batchNumber: 'DIS-993', expiryDate: '2026-05-20', daysLeft: -37, daysOverdue: 37, quantity: 200, value: 1000, company: 'Reckitt Benckiser' }
    ],
    critical: [
      { name: 'Calpol Syrup 120ml', batchNumber: 'CP-1024', expiryDate: '2026-06-28', daysLeft: 2, quantity: 45, value: 4500, company: 'GSK Pakistan' },
      { name: 'Flagyl 200mg Syrup', batchNumber: 'FLG-483', expiryDate: '2026-06-30', daysLeft: 4, quantity: 30, value: 3100, company: 'Sanofi Aventis' },
      { name: 'Cravit 250mg Tablets', batchNumber: 'CRV-029', expiryDate: '2026-07-02', daysLeft: 6, quantity: 15, value: 9000, company: 'Getz Pharma' }
    ],
    warning: [
      { name: 'Augmentin 375mg Tablets', batchNumber: 'AUG-112', expiryDate: '2026-07-15', daysLeft: 19, quantity: 25, value: 12500, company: 'Pfizer Pakistan' },
      { name: 'Surbex-Z Tablets', batchNumber: 'SBZ-902', expiryDate: '2026-07-22', daysLeft: 26, quantity: 30, value: 10500, company: 'Abbott Laboratories' },
      { name: 'Entamizole Tablets', batchNumber: 'ENT-442', expiryDate: '2026-07-25', daysLeft: 29, quantity: 50, value: 4200, company: 'Abbott Laboratories' }
    ],
    sixtyDay: [
      { name: 'Risek 20mg Capsules', batchNumber: 'RSK-9921', expiryDate: '2026-08-10', daysLeft: 45, quantity: 80, value: 24000, company: 'Getz Pharma' },
      { name: 'Secnidazole Tablets', batchNumber: 'SEC-391', expiryDate: '2026-08-18', daysLeft: 53, quantity: 15, value: 3200, company: 'Searle Company' },
      { name: 'Amlocard 5mg Tablets', batchNumber: 'AML-002', expiryDate: '2026-08-25', daysLeft: 60, quantity: 40, value: 4000, company: 'Searle Company' }
    ]
  },
  // Chart Data
  expiryTimeline: [
    { label: 'Expired', value: 8 },
    { label: '≤7 Days', value: 5 },
    { label: '8-30 Days', value: 12 },
    { label: '31-60 Days', value: 20 },
    { label: '60+ Days', value: 45 }
  ],
  riskValueByManufacturer: [
    { label: 'Pfizer Pak', value: 12500, percentage: 29.4, color: '#3B82F6' },
    { label: 'Getz Pharma', value: 33000, percentage: 33.5, color: '#10B981' },
    { label: 'GSK Pakistan', value: 6700, percentage: 15.8, color: '#F59E0B' },
    { label: 'Abbott Lab', value: 11900, percentage: 12.1, color: '#8B5CF6' },
    { label: 'Others', value: 34300, percentage: 9.2, color: '#EC4899' }
  ],
  categoryExposure: [
    { label: 'Tablets', value: 48000 },
    { label: 'Capsules', value: 27200 },
    { label: 'Syrups', value: 18000 },
    { label: 'Injections', value: 5200 }
  ],
  batchStatusDistribution: [
    { label: 'Expired', value: 8, percentage: 17.8, color: '#EF4444' },
    { label: 'Critical', value: 5, percentage: 11.1, color: '#F97316' },
    { label: 'Warning', value: 12, percentage: 26.7, color: '#EAB308' },
    { label: 'Sixty Day', value: 20, percentage: 44.4, color: '#3B82F6' }
  ],
  clearanceSales: [
    { label: 'Jan', value: 12000 },
    { label: 'Feb', value: 18000 },
    { label: 'Mar', value: 14000 },
    { label: 'Apr', value: 22000 },
    { label: 'May', value: 28000 },
    { label: 'Jun', value: 35000 }
  ]
}

export const demoCustomerData = {
  summary: {
    totalCustomers: 850,
    activeCustomers: 620,
    totalSales: 2450890,
    totalRevenue: 2450890,
    averageOrderValue: 1976.52,
    averageCustomerValue: 3953.05,
    newCustomers: 45
  },
  topCustomers: [
    { id: '1', name: 'Dr. Muhammad Farooq', phone: '+923331122334', tier: 'VIP', totalPurchases: 48, totalAmount: 185000, lastPurchase: '2026-06-25', averageOrderValue: 3854 },
    { id: '2', name: 'Zahid Khan', phone: '+923004567890', tier: 'GOLD', totalPurchases: 32, totalAmount: 92400, lastPurchase: '2026-06-24', averageOrderValue: 2887 },
    { id: '3', name: 'Ayesha Bibi', phone: '+923219876543', tier: 'GOLD', totalPurchases: 25, totalAmount: 76000, lastPurchase: '2026-06-20', averageOrderValue: 3040 },
    { id: '4', name: 'Muhammad Bilal', phone: '+923009876543', tier: 'SILVER', totalPurchases: 18, totalAmount: 48000, lastPurchase: '2026-06-22', averageOrderValue: 2666 },
    { id: '5', name: 'Tariq Mahmood', phone: '+923456789012', tier: 'REGULAR', totalPurchases: 12, totalAmount: 24500, lastPurchase: '2026-06-15', averageOrderValue: 2041 }
  ],
  tierSummary: [
    { tier: 'VIP', count: 18, totalRevenue: 480000, averageSpent: 26666 },
    { tier: 'GOLD', count: 85, totalRevenue: 980000, averageSpent: 11529 },
    { tier: 'SILVER', count: 210, totalRevenue: 640000, averageSpent: 3047 },
    { tier: 'REGULAR', count: 537, totalRevenue: 350890, averageSpent: 653 }
  ],
  // Chart Data
  tierDistribution: [
    { label: 'Regular', value: 537, percentage: 63.2, color: '#3B82F6' },
    { label: 'Silver', value: 210, percentage: 24.7, color: '#10B981' },
    { label: 'Gold', value: 85, percentage: 10.0, color: '#F59E0B' },
    { label: 'VIP', value: 18, percentage: 2.1, color: '#8B5CF6' }
  ],
  retentionRate: [
    { label: 'Jan', value: 68 },
    { label: 'Feb', value: 72 },
    { label: 'Mar', value: 70 },
    { label: 'Apr', value: 75 },
    { label: 'May', value: 78 },
    { label: 'Jun', value: 82 }
  ],
  paymentModes: [
    { label: 'Cash', value: 740, percentage: 59.6, color: '#10B981' },
    { label: 'Debit Card', value: 248, percentage: 20.0, color: '#3B82F6' },
    { label: 'EasyPaisa', value: 186, percentage: 15.0, color: '#F59E0B' },
    { label: 'JazzCash', value: 66, percentage: 5.4, color: '#8B5CF6' }
  ],
  visitFrequency: [
    { label: '1 Visit', value: 350 },
    { label: '2 - 5 Visits', value: 310 },
    { label: '6 - 10 Visits', value: 130 },
    { label: '10+ Visits', value: 60 }
  ],
  topSpendCustomers: [
    { label: 'Dr. Farooq', value: 185000 },
    { label: 'Zahid Khan', value: 92400 },
    { label: 'Ayesha Bibi', value: 76000 },
    { label: 'M. Bilal', value: 48000 },
    { label: 'Tariq M.', value: 24500 }
  ]
}

export const demoSupplierData = {
  summary: {
    totalSuppliers: 15,
    activeSuppliers: 12,
    totalPurchases: 86,
    totalAmount: 1845000,
    currentStockValue: 3450000
  },
  topByRevenue: [
    { name: 'GSK Pakistan Distribution', contact: '+9221111475727', totalOrders: 24, totalAmount: 580000, lastPurchase: '2026-06-24', performanceRating: 'Excellent', outstandingBalance: 45000 },
    { name: 'Pfizer Pakistan', contact: '+922132635021', totalOrders: 18, totalAmount: 490000, lastPurchase: '2026-06-20', performanceRating: 'Excellent', outstandingBalance: 12000 },
    { name: 'Abbott Laboratories Ltd', contact: '+9221111222688', totalOrders: 15, totalAmount: 380000, lastPurchase: '2026-06-18', performanceRating: 'Good', outstandingBalance: 32000 },
    { name: 'Getz Pharma Pvt Ltd', contact: '+9221111114389', totalOrders: 12, totalAmount: 220000, lastPurchase: '2026-06-22', performanceRating: 'Good', outstandingBalance: 15000 },
    { name: 'Ferozsons Laboratories', contact: '+924236301301', totalOrders: 10, totalAmount: 125000, lastPurchase: '2026-06-14', performanceRating: 'Average', outstandingBalance: 0 },
    { name: 'Searle Company Ltd', contact: '+9221111732753', totalOrders: 7, totalAmount: 50000, lastPurchase: '2026-06-10', performanceRating: 'Average', outstandingBalance: 8000 }
  ],
  // Chart Data
  fulfillmentRates: [
    { label: 'GSK Pakistan', value: 98 },
    { label: 'Pfizer Pak', value: 95 },
    { label: 'Abbott Lab', value: 92 },
    { label: 'Getz Pharma', value: 89 },
    { label: 'Ferozsons', value: 82 },
    { label: 'Searle Company', value: 85 }
  ],
  outstandingPayables: [
    { label: 'GSK Pakistan', value: 45000 },
    { label: 'Abbott Lab', value: 32000 },
    { label: 'Getz Pharma', value: 15000 },
    { label: 'Pfizer Pak', value: 12000 },
    { label: 'Searle Company', value: 8000 },
    { label: 'Ferozsons', value: 0 }
  ],
  ratingDistribution: [
    { label: 'Excellent', value: 4, percentage: 33.3, color: '#10B981' },
    { label: 'Good', value: 6, percentage: 50.0, color: '#3B82F6' },
    { label: 'Average', value: 2, percentage: 16.7, color: '#F59E0B' }
  ],
  purchaseReturnRate: [
    { label: 'Jan', value: 1.2 },
    { label: 'Feb', value: 0.8 },
    { label: 'Mar', value: 1.5 },
    { label: 'Apr', value: 2.1 },
    { label: 'May', value: 1.1 },
    { label: 'Jun', value: 0.9 }
  ],
  priceVarianceIndex: [
    { label: 'Jan', value: 100 },
    { label: 'Feb', value: 101.5 },
    { label: 'Mar', value: 102.3 },
    { label: 'Apr', value: 100.8 },
    { label: 'May', value: 103.1 },
    { label: 'Jun', value: 104.5 }
  ]
}

export const demoExpenseData = {
  summary: {
    totalExpenses: 28,
    paidAmount: 482000,
    totalCategories: 5,
    averageExpense: 17214.28
  },
  categoryBreakdown: [
    { category: 'Rent & Lease', count: 1, totalAmount: 180000, percentage: 37.3 },
    { category: 'Salaries & Wages', count: 6, totalAmount: 160000, percentage: 33.2 },
    { category: 'Utilities (Elec/Water)', count: 4, totalAmount: 85000, percentage: 17.6 },
    { category: 'Supplier Shipping Logistics', count: 12, totalAmount: 32000, percentage: 6.6 },
    { category: 'Miscellaneous Operations', count: 5, totalAmount: 25000, percentage: 5.2 }
  ],
  expenses: [
    { id: '1', date: '2026-06-01', title: 'Monthly Store Rent', type: 'Rent & Lease', amount: 180000, paymentStatus: 'PAID', remainingAmount: 0 },
    { id: '2', date: '2026-06-25', title: 'Staff Salaries (June)', type: 'Salaries & Wages', amount: 160000, paymentStatus: 'PAID', remainingAmount: 0 },
    { id: '3', date: '2026-06-15', title: 'LESCO Electricity Bill', type: 'Utilities (Elec/Water)', amount: 68000, paymentStatus: 'PAID', remainingAmount: 0 },
    { id: '4', date: '2026-06-10', title: 'PTCL Fiber Broadband', type: 'Utilities (Elec/Water)', amount: 7000, paymentStatus: 'PAID', remainingAmount: 0 },
    { id: '5', date: '2026-06-12', title: 'WASA Water Bill', type: 'Utilities (Elec/Water)', amount: 5000, paymentStatus: 'PAID', remainingAmount: 0 },
    { id: '6', date: '2026-06-20', title: 'Shipping Logistics GSK', type: 'Supplier Shipping Logistics', amount: 8000, paymentStatus: 'PAID', remainingAmount: 0 },
    { id: '7', date: '2026-06-18', title: 'Store Cleaning Supplies', type: 'Miscellaneous Operations', amount: 4500, paymentStatus: 'PAID', remainingAmount: 0 }
  ],
  monthlyTrends: [
    { month: 'Jan', totalExpenses: 22, totalAmount: 410000 },
    { month: 'Feb', totalExpenses: 20, totalAmount: 395000 },
    { month: 'Mar', totalExpenses: 25, totalAmount: 430000 },
    { month: 'Apr', totalExpenses: 28, totalAmount: 425000 },
    { month: 'May', totalExpenses: 30, totalAmount: 460000 },
    { month: 'Jun', totalExpenses: 28, totalAmount: 482000 }
  ],
  // Chart Data
  expenseCategoriesChart: [
    { label: 'Rent', value: 180000, percentage: 37.3, color: '#3B82F6' },
    { label: 'Salaries', value: 160000, percentage: 33.2, color: '#10B981' },
    { label: 'Utilities', value: 85000, percentage: 17.6, color: '#F59E0B' },
    { label: 'Shipping', value: 32000, percentage: 6.6, color: '#8B5CF6' },
    { label: 'Misc', value: 25000, percentage: 5.2, color: '#EC4899' }
  ],
  monthlyExpenseTrend: [
    { label: 'Jan', value: 410000 },
    { label: 'Feb', value: 395000 },
    { label: 'Mar', value: 430000 },
    { label: 'Apr', value: 425000 },
    { label: 'May', value: 460000 },
    { label: 'Jun', value: 482000 }
  ],
  cashFlowComparison: [
    { label: 'Jan', income: 1540000, expense: 410000 },
    { label: 'Feb', income: 1680000, expense: 395000 },
    { label: 'Mar', income: 1820000, expense: 430000 },
    { label: 'Apr', income: 1750000, expense: 425000 },
    { label: 'May', income: 2100000, expense: 460000 },
    { label: 'Jun', income: 2450890, expense: 482000 }
  ],
  paymentStatusShares: [
    { label: 'Paid', value: 25, percentage: 89.3, color: '#10B981' },
    { label: 'Pending', value: 2, percentage: 7.1, color: '#EF4444' },
    { label: 'Partial', value: 1, percentage: 3.6, color: '#F59E0B' }
  ],
  utilityBreakdown: [
    { label: 'Electricity (LESCO)', value: 68000 },
    { label: 'PTCL Broadband', value: 7000 },
    { label: 'Water (WASA)', value: 5000 },
    { label: 'Sui Gas', value: 5000 }
  ]
}
