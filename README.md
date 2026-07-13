# Chugtai Medical Store - Retail POS & Pharmacy Inventory Management System

Welcome to the **Chugtai Medical Store Management System**, a state-of-the-art, fully featured pharmacy ERP and Point of Sale (POS) application built for modern medical stores. Designed with rich visual aesthetics, real-time metrics, automated PDF billing, and advanced simulated AI and WhatsApp workflows, this platform mirrors premium systems like Candela RMS and Abuzar Consultancy pharmaceutical suites.

---

## 🏗️ System Architecture & Tech Stack

```mermaid
graph TD
    Client[Next.js Client Apps / Components] --> Contexts[AuthContext / Global Hooks]
    Contexts --> APIs[Next.js App Router API Routes]
    APIs --> DBLink[Prisma ORM Client]
    DBLink --> DB[(SQLite Database File: dev.db)]
    Client --> HTML2PDF[html2pdf.js Compilation Engine]
    Client --> WhatsAppAPI[WhatsApp Deep Linking Gateway]
```

- **Frontend Framework**: Next.js 15 (App Router architecture with Turbopack compilation).
- **Language**: TypeScript / React 19.
- **Database Layer**: SQLite Database managed via Prisma ORM.
- **Styling**: Tailwind CSS (Premium glassmorphism, responsive navigation sidebar, dynamic animations, and status-dependent badges).
- **PDF Generation**: Client-side `html2pdf.js` library for rendering styled HTML structures to downloadable PDF invoices.
- **Communication Gateway**: Native browser deep-linking with `api.whatsapp.com/send` for direct, app-to-app message delivery.

---

## 💾 Database Schema Reference (`prisma/schema.prisma`)

Below is the field-by-field reference of the system's database schema, outlining all tables, fields, and relationships:

### 1. `User` (System Accounts)
Stores accounts for administrative staff, pharmacists, and cashiers.
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | String | `@id`, `@default(cuid())` | Unique user identifier. |
| `name` | String | | Full name of the user. |
| `email` | String | `@unique` | Login email address. |
| `phone` | String? | | Optional phone number. |
| `password` | String | | Hashed password. |
| `role` | String | `@default("SALESMAN")` | Access level: `ADMIN`, `PHARMACIST`, `CASHIER`, `SALESMAN`. |
| `isActive` | Boolean | `@default(true)` | Active status for system login. |
| `createdAt` | DateTime | `@default(now())` | Creation timestamp. |
| `updatedAt` | DateTime | `@updatedAt` | Automatic update timestamp. |

### 2. `Company` (Pharmaceutical Manufacturers)
Tracks pharmaceutical manufacturing corporations.
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | String | `@id`, `@default(cuid())` | Unique company identifier. |
| `name` | String | | Company Name (e.g., GSK, Pfizer). |
| `contactPerson` | String? | | Primary sales/distribution contact. |
| `phone` | String? | | Contact phone number. |
| `email` | String? | | Email address. |
| `address` | String? | | Business address. |
| `gstNumber` | String? | | GST registration identifier. |

### 3. `Category` (Medicine Groupings)
Categorizes medicines by packaging/physical type.
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | String | `@id`, `@default(cuid())` | Unique category identifier. |
| `name` | String | `@unique` | Category Name (e.g., Tablets, Capsules, Syrups). |
| `description` | String? | | Brief description of the category. |

### 4. `Medicine` (Product Directory)
Tracks the primary drug catalogue, salt formulations, and store locations.
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | String | `@id`, `@default(cuid())` | Unique medicine identifier. |
| `name` | String | | Commercial brand name (e.g., Panadol 500mg). |
| `salt` | String? | | Generic active ingredient (e.g., Paracetamol). |
| `type` | String | `@default("TABLET")` | Formulation form (Tablets, Capsules, Syrup). |
| `companyId` | String | | Foreign key to `Company`. |
| `categoryId` | String | | Foreign key to `Category`. |
| `minStock` | Int | `@default(10)` | Low-stock threshold limit. |
| `rackNo` | String? | | Physical shelf placement location (e.g. "Rack A-1"). |
| `description` | String? | | Usage warnings or notes. |

### 5. `Batch` (Inventory Batches & Barcodes)
Tracks specific stock items, costings, expiration dates, and physical quantities.
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | String | `@id`, `@default(cuid())` | Unique batch identifier. |
| `medicineId` | String | | Foreign key to `Medicine`. |
| `batchNo` | String | | Batch number printed on the box. |
| `expiryDate` | DateTime | | Medication expiration date. |
| `purchasePrice` | Float | | Cost price from distributor. |
| `salePrice` | Float | | Retail sale price (excluding GST). |
| `mrp` | Float? | | Maximum Retail Price. |
| `quantity` | Int | `@default(0)` | Current available stock quantity. |
| `gstPercent` | Float | `@default(0)` | Tax percentage applied to this batch. |
| `barcode` | String? | `@unique` | Barcode scanning identifier. |
| `isExpired` | Boolean | `@default(false)` | System-set expiration flag. |

### 6. `Customer` (Loyalty Profiles)
Tracks customer billing details, visit stats, and discount rules.
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | String | `@id`, `@default(cuid())` | Unique customer identifier. |
| `name` | String | | Customer name. |
| `phone` | String? | `@unique` | Phone number (used for WhatsApp delivery). |
| `email` | String? | | Email address. |
| `address` | String? | | Home address. |
| `totalSpent` | Float | `@default(0)` | Cumulative purchase volume (PKR). |
| `totalVisits` | Int | `@default(0)` | Total visit counter. |
| `discountTier` | String | `@default("REGULAR")` | Active discount level: `REGULAR`, `SILVER`, `GOLD`, `VIP`, `PLATINUM`. |

### 7. `Supplier` (Distributors & Ledgers)
Manages credit terms, payments, and outstanding balances with suppliers.
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | String | `@id`, `@default(cuid())` | Unique supplier identifier. |
| `name` | String | | Supplier / Agency name (e.g. Al-Hafiz Distributors). |
| `contactPerson` | String? | | Representative contact. |
| `phone` | String? | | Phone number. |
| `address` | String? | | Office address. |
| `creditDays` | Int | `@default(0)` | Maximum credit timeline allowed. |
| `totalOutstanding` | Float | `@default(0)` | Outstanding payable balance (PKR). |

### 8. `Sale` (Sales Log)
Logs checkout receipt totals, taxes, and customer bindings.
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | String | `@id`, `@default(cuid())` | Unique sale identifier. |
| `invoiceNo` | String | `@unique` | Invoice serial number (e.g., INV-1004). |
| `date` | DateTime | `@default(now())` | Checkout timestamp. |
| `userId` | String | | Foreign key to `User` (the cashier). |
| `customerId` | String? | | Optional foreign key to `Customer`. |
| `subtotal` | Float | | Cost before taxes and discounts. |
| `discount` | Float | `@default(0)` | Deduction amount applied. |
| `discountType` | String | `@default("FLAT")` | Deduction classification (`FLAT` or `PERCENT`). |
| `gstAmount` | Float | `@default(0)` | Tax sum charged on invoice. |
| `totalAmount` | Float | | Final bill value (Grand Total). |
| `paidAmount` | Float | `@default(0)` | Cash/Card amount tendered. |
| `balanceAmount` | Float | `@default(0)` | Outstanding customer credit balance. |
| `paymentMode` | String | `@default("CASH")` | Method: `CASH`, `CARD`, `UPaisa`, `EasyPaisa`. |
| `paymentStatus` | String | `@default("PAID")` | Status: `PAID`, `PARTIAL`, `UNPAID`. |
| `remarks` | String? | | Transaction footnotes. |

### 9. `SaleItem` (POS Item Details)
Tracks specific batches and quantities linked to individual invoices.
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | String | `@id`, `@default(cuid())` | Unique line item identifier. |
| `saleId` | String | | Parent `Sale` relation key. |
| `medicineId` | String | | Foreign key to `Medicine`. |
| `batchId` | String | | Foreign key to `Batch` inventory. |
| `quantity` | Int | | Quantity sold. |
| `rate` | Float | | Sale price per unit. |
| `discount` | Float | `@default(0)` | Discount rate applied. |
| `gstAmount` | Float | `@default(0)` | Computed GST for this batch quantity. |
| `total` | Float | | Net item cost `((rate * qty) + tax - disc)`. |

### 10. `Purchase` & `PurchaseItem`
Tracks incoming pharmaceutical supply shipments.
- `Purchase`: Connects `invoiceNo`, `supplierId`, `subtotal`, `gstAmount`, `totalAmount`, `paidAmount`, `balanceAmount`, `paymentStatus` (`PAID`, `PENDING`, `PARTIAL`).
- `PurchaseItem`: Logs `purchaseId`, `medicineId`, `batchId`, `quantity`, `rate`, and `gstAmount`.

### 11. `Return` & `StockMovement`
- `Return`: Logs stock refunds from customers or distributor inventory returns (`PENDING`, `APPROVED`).
- `StockMovement`: System audits of batch quantities (registers `batchId`, `type` like `SALE` or `PURCHASE`, and `quantity` change).

### 12. `Expense`
General ledger records tracking operational overheads (`title`, `amount`, `category` like utilities/rent).

### 13. `AuditLog`
Security log tracking staff edits (`userId`, `action`, `tableName`, `recordId`, `oldData`, `newData`, `ipAddress`).

---

## 📡 REST API Endpoint Reference

### 1. Authentication
#### `POST /api/auth/login`
- **Request Body**:
  ```json
  { "email": "admin@chugtaimedical.com", "password": "Admin123!" }
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "user": { "id": "admin-id", "name": "Administrator", "email": "admin@chugtaimedical.com", "role": "ADMIN" }
  }
  ```

### 2. Customers Portal
#### `GET /api/customers?limit=100&search=Muhammad`
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "seeded-bilal",
        "name": "Muhammad Bilal",
        "phone": "+923009876543",
        "discountTier": "GOLD",
        "totalSpent": 15400.00,
        "sales": [{ "id": "sale-1", "totalAmount": 1200, "date": "2026-06-12T12:00:00Z" }],
        "_count": { "sales": 5 }
      }
    ]
  }
  ```
#### `POST /api/customers`
- **Request Body**:
  ```json
  { "name": "Dr. Farooq", "phone": "+923331122334", "discountTier": "VIP" }
  ```

### 3. Inventory & Medicines
#### `GET /api/medicines`
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "med-panadol",
        "name": "Panadol 500mg",
        "salt": "Paracetamol",
        "type": "TABLET",
        "rackNo": "Rack A-1",
        "batches": [
          { "id": "batch-p1", "batchNo": "PND-402", "quantity": 120, "salePrice": 15.0, "expiryDate": "2027-12-31" }
        ],
        "company": { "name": "GlaxoSmithKline" }
      }
    ]
  }
  ```

### 4. Notifications Engine
#### `GET /api/notifications`
- Computes near-expiry alerts and stock status on the fly.
- **Response (200 OK)**:
  ```json
  {
    "notifications": [
      {
        "id": "expired-batch-123",
        "type": "expired",
        "priority": "critical",
        "title": "Expired Medicine",
        "message": "Panadol 500mg (Batch: PND-402) expired 5 days ago",
        "quantity": 15
      }
    ],
    "summary": { "total": 1, "critical": 1, "expired": 1 }
  }
  ```

---

## 🤖 AI Engine Mechanics (NLP & OCR Logic)

### 1. Regex NLP parsing rules (`parseWhatsAppMessage` function)
The AI parsing portal analyzes raw chat feeds to identify medicine orders.
1. The message text is converted to lowercase and split into words.
2. The algorithm searches for matching commercial brand names or generic active salts (case-insensitively).
3. Once a medicine is detected, the adjacent words (previous or next index positions) are evaluated to extract numeric quantities:
   - If a word directly preceding the medicine name is a number (e.g. `20 Panadol`), it parses it as quantity (`20`).
   - If a word directly following the medicine name is a number (e.g. `Brufen 2`), it parses it as quantity (`2`).
   - If a measurement unit is detected (e.g. `packs`, `bottles`, `strips`), it checks the preceding index for the quantity (e.g., `Augmentin 2 packs` -> matches `Augmentin`, identifies `packs`, extracts preceding `2`).

### 2. OCR simulated prescription scanner
- Emulates client-side optical character recognition.
- Renders progress loops simulating scanning, processes image markers, outputs the scanned text to the message list, and triggers the NLP Parsing rules above.

### 3. POS Cart Sync Payload Structure
Resolved items are saved in `localStorage` under `whatsapp_parsed_cart`:
```json
{
  "items": [
    {
      "medicineId": "med-cuid-1",
      "medicineName": "Panadol 500mg",
      "batchId": "batch-cuid-1",
      "batchNo": "PND-402",
      "quantity": 20,
      "rate": 15.0,
      "total": 300.0,
      "availableStock": 150
    }
  ],
  "customer": {
    "id": "cust-cuid-1",
    "name": "Muhammad Bilal",
    "phone": "+923009876543",
    "email": "bilal@example.com"
  }
}
```

---

## 💬 WhatsApp Billing & PDF Generation Flow

### 1. `html2pdf.js` PDF Generation Configuration
Creates an isolated HTML invoice dynamically in the DOM and exports it directly to the local folder:
```javascript
const pdfBlob = await html2pdf()
  .set({
    margin: 0,
    filename: `Chugtai_Receipt_${invoiceNo}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, letterRendering: true, logging: false },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  })
  .from(container.querySelector('.page-wrapper') || container)
  .outputPdf('blob');
```
*`scale: 2` doubles the canvas rendering density, ensuring barcodes and pricing details print sharply.*

### 2. WhatsApp Deep-Link Builder
URL-encodes structural layout messages containing line items, totals, and invoice IDs:
```javascript
const waMsg = `🏥 *Chugtai Medical Store*\n📋 Receipt: *${invoiceNo}*\n💵 Total: *PKR ${grandTotal}*\n✅ PAID\n\n📄 _Please find the PDF receipt attached below._\n🙏 Thank you for your purchase!`;

window.open(`https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(waMsg)}`, '_blank');
```

---

## 🗃️ Seeding & Database Configurations

### 1. The Seed Script (`scripts/seed-dummy-data.js`)
Populates the SQLite database with typical Pakistani pharmacy mock data:
- **Manufacturers**: Abbott Laboratories, GlaxoSmithKline (GSK), Pfizer Pakistan, Getz Pharma, The Searle Company, Hilton Pharma.
- **Medicines**: Panadol 500mg, Augmentin 375mg, Flagyl 400mg, Brufen Syrup, Surbex Z, Ventolin Inhaler, Arinac Forte, Lipitor, Concor.
- **Batches**: Tracks expired stock (triggering alerts), near-expiry batches, and standard retail quantities.
- **Expenses**: Logs utility bills, payroll, and pharmaceutical regulatory fees for accounting.

### 2. SQLite Incompatibility Fixes
- **Prisma Engine Binary**: Fixed Prisma configurations by removing `--no-engine` flags, ensuring the query engines are bundled correctly.
- **Case-Insensitive Queries**: Since SQLite doesn't support case-insensitive database-level filters out-of-the-box (`mode: 'insensitive'`), the system API handlers filter searches safely using exact text-matching queries, preventing database query crashes.

---

## ⚙️ Installation & Running Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Variables
Create a `.env` file in the root directory:
```env
DATABASE_URL="file:./dev.db"
```

### 3. Initialize SQLite Database
```bash
npx prisma migrate dev --name init
```

### 4. Seed Pharmacy Mock Data
```bash
node scripts/seed-dummy-data.js
```

### 5. Launch Development Server (with Turbopack)
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to access the system.

### 6. Default Admin Account
- **Email**: `admin@chugtaimedical.com`
- **Password**: `Admin123!`
