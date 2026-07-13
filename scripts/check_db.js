const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  try {
    const userCount = await prisma.user.count();
    const medicineCount = await prisma.medicine.count();
    const batchCount = await prisma.batch.count();
    const customerCount = await prisma.customer.count();
    const supplierCount = await prisma.supplier.count();
    const saleCount = await prisma.sale.count();
    const purchaseCount = await prisma.purchase.count();
    const categoryCount = await prisma.category.count();
    const companyCount = await prisma.company.count();
    const expenseCount = await prisma.expense.count();

    console.log({
      users: userCount,
      medicines: medicineCount,
      batches: batchCount,
      customers: customerCount,
      suppliers: supplierCount,
      sales: saleCount,
      purchases: purchaseCount,
      categories: categoryCount,
      companies: companyCount,
      expenses: expenseCount
    });

    if (medicineCount > 0) {
      const sampleMed = await prisma.medicine.findFirst({
        include: { company: true, category: true, batches: true }
      });
      console.log('Sample Medicine:', JSON.stringify(sampleMed, null, 2));
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

check();
