'use client'

import { useState, useEffect } from 'react'
import {
  PlusIcon,
  MagnifyingGlassIcon,
  TrashIcon,
  PrinterIcon,
  CreditCardIcon,
  BanknotesIcon,
  UserPlusIcon,
  CalculatorIcon,
  WalletIcon
} from '@heroicons/react/24/outline'

interface Medicine {
  id: string
  name: string
  salt: string
  company: {
    name: string
  }
  batches: Batch[]
}

interface Batch {
  id: string
  batchNo: string
  expiryDate: string
  quantity: number
  salePrice: number
  purchasePrice: number
  isRecalled?: boolean
  recallReason?: string | null
}

interface Customer {
  id: string
  name: string
  phone: string
  email?: string
}

interface CartItem {
  medicineId: string
  medicineName: string
  batchId: string
  batchNo: string
  quantity: number
  rate: number
  total: number
  availableStock: number
}

export default function SalesPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [showCustomerModal, setShowCustomerModal] = useState(false)
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false)
  const [newCustomerData, setNewCustomerData] = useState({ name: '', phone: '', email: '' })
  const [discountType, setDiscountType] = useState<'FLAT' | 'PERCENT'>('FLAT')
  const [discountValue, setDiscountValue] = useState(0)
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'CARD' | 'WALLET' | 'CREDIT'>('CASH')
  const [paidAmount, setPaidAmount] = useState<number>(0)
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [addingCustomer, setAddingCustomer] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [showInvoice, setShowInvoice] = useState(false)
  const [invoiceData, setInvoiceData] = useState<any>(null)

  // Fetch medicines with batches from database
  const fetchMedicines = async () => {
    try {
      const response = await fetch('/api/medicines')
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.data) {
          setMedicines(data.data)
        }
      } else {
        console.error('Failed to fetch medicines')
      }
    } catch (error) {
      console.error('Error fetching medicines:', error)
    }
  }

  // Fetch customers from database
  const fetchCustomers = async () => {
    try {
      const response = await fetch('/api/customers')
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.data) {
          setCustomers(data.data)
        }
      } else {
        console.error('Failed to fetch customers')
      }
    } catch (error) {
      console.error('Error fetching customers:', error)
    }
  }

  // Fetch or create a default user for POS operations
  const fetchCurrentUser = async () => {
    try {
      const response = await fetch('/api/users')
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.data && data.data.length > 0) {
          setCurrentUserId(data.data[0].id) // Use first available user
        } else {
          // Create a default POS user if none exists
          const createResponse = await fetch('/api/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: 'POS User',
              email: 'pos@chugtaimedical.com',
              phone: '+92-300-0000000',
              password: 'pos123', // In production, use proper authentication
              role: 'SALESMAN'
            })
          })
          if (createResponse.ok) {
            const userData = await createResponse.json()
            if (userData.success) {
              setCurrentUserId(userData.data.id)
            }
          }
        }
      }
    } catch (error) {
      console.error('Error fetching/creating user:', error)
    }
  }

  // Add new customer to database
  const addNewCustomer = async () => {
    if (!newCustomerData.name.trim() || !newCustomerData.phone.trim()) {
      alert('Name and phone are required!')
      return
    }

    setAddingCustomer(true)
    try {
      const response = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCustomerData.name.trim(),
          phone: newCustomerData.phone.trim(),
          email: newCustomerData.email.trim() || null
        })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          // Add to customers list and select the new customer
          const newCustomer = result.data
          setCustomers([...customers, newCustomer])
          setSelectedCustomer(newCustomer)
          setShowAddCustomerModal(false)
          setNewCustomerData({ name: '', phone: '', email: '' })
          alert('Customer added successfully!')
        } else {
          alert(`Error: ${result.error}`)
        }
      } else {
        const error = await response.json()
        alert(`Error: ${error.error}`)
      }
    } catch (error) {
      console.error('Error adding customer:', error)
      alert('Failed to add customer')
    } finally {
      setAddingCustomer(false)
    }
  }

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      await Promise.all([fetchMedicines(), fetchCustomers(), fetchCurrentUser()])
      setLoading(false)
    }
    loadData()
  }, [])

  const filteredMedicines = medicines.filter(medicine =>
    medicine.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    medicine.salt.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const addToCart = (medicine: Medicine, batch: Batch) => {
    if (batch.isRecalled) {
      alert(`🚫 QUARANTINED BATCH: Cannot sell this item. Reason: ${batch.recallReason || 'Official Drug Recall Advisory active.'}`)
      return
    }

    const existingItem = cart.find(item => 
      item.medicineId === medicine.id && item.batchId === batch.id
    )

    if (existingItem) {
      if (existingItem.quantity >= batch.quantity) {
        alert('Insufficient stock available!')
        return
      }
      setCart(cart.map(item =>
        item.medicineId === medicine.id && item.batchId === batch.id
          ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.rate }
          : item
      ))
    } else {
      if (batch.quantity <= 0) {
        alert('No stock available for this batch!')
        return
      }
      setCart([...cart, {
        medicineId: medicine.id,
        medicineName: medicine.name,
        batchId: batch.id,
        batchNo: batch.batchNo,
        quantity: 1,
        rate: batch.salePrice,
        total: batch.salePrice,
        availableStock: batch.quantity
      }])
    }
  }

  const updateQuantity = (medicineId: string, batchId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(medicineId, batchId)
      return
    }

    const item = cart.find(item => item.medicineId === medicineId && item.batchId === batchId)
    if (item && quantity > item.availableStock) {
      alert('Quantity exceeds available stock!')
      return
    }

    setCart(cart.map(item =>
      item.medicineId === medicineId && item.batchId === batchId
        ? { ...item, quantity, total: quantity * item.rate }
        : item
    ))
  }

  const removeFromCart = (medicineId: string, batchId: string) => {
    setCart(cart.filter(item => 
      !(item.medicineId === medicineId && item.batchId === batchId)
    ))
  }

  const subtotal = cart.reduce((sum, item) => sum + item.total, 0)
  const discountAmount = discountType === 'PERCENT' 
    ? (subtotal * discountValue) / 100 
    : discountValue
  const gstAmount = (subtotal - discountAmount) * 0.18 // 18% GST
  const grandTotal = subtotal - discountAmount + gstAmount

  const generateInvoice = async () => {
    if (cart.length === 0) {
      alert('Cart is empty!')
      return
    }

    if (!currentUserId) {
      alert('User not found. Please refresh the page.')
      return
    }

    setProcessing(true)
    try {
      const saleData = {
        userId: currentUserId,
        customerId: selectedCustomer?.id || null,
        items: cart.map(item => ({
          medicineId: item.medicineId,
          batchId: item.batchId,
          quantity: item.quantity,
          rate: item.rate,
          discount: 0
        })),
        discount: discountAmount,
        discountType: discountType,
        paymentMode: paymentMode,
        paidAmount: paidAmount || grandTotal,
        remarks: ''
      }

      const response = await fetch('/api/sales', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(saleData)
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          // Prepare invoice data for printing
          const invoice = {
            id: result.data.id,
            invoiceNo: result.data.invoiceNo,
            date: new Date(),
            customer: selectedCustomer || { name: 'Walk-in Customer', phone: '', email: '' },
            items: cart.map(item => ({
              name: item.medicineName,
              batchNo: item.batchNo,
              quantity: item.quantity,
              rate: item.rate,
              total: item.total
            })),
            subtotal: subtotal,
            discount: discountAmount,
            discountType: discountType,
            gst: gstAmount,
            grandTotal: grandTotal,
            paymentMode: paymentMode,
            paidAmount: result.data.paidAmount || grandTotal,
            balanceAmount: result.data.balanceAmount || 0,
            paymentStatus: result.data.paymentStatus || 'PAID'
          }
          
          // Set invoice data and show printable invoice
          setInvoiceData(invoice)
          setShowInvoice(true)
          
          // Reset form
          setCart([])
          setSelectedCustomer(null)
          setDiscountValue(0)
          setPaymentMode('CASH')
          setPaidAmount(0)
          
          // Refresh medicines to get updated stock
          await fetchMedicines()
        } else {
          alert(`Error: ${result.error}`)
        }
      } else {
        const error = await response.json()
        alert(`Error: ${error.error}`)
      }
    } catch (error) {
      console.error('Error generating invoice:', error)
      alert('Failed to generate invoice')
    } finally {
      setProcessing(false)
    }
  }

  // Load parsed WhatsApp cart if it exists in localStorage
  useEffect(() => {
    if (!loading && medicines.length > 0) {
      const saved = localStorage.getItem('whatsapp_parsed_cart')
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          if (parsed && parsed.items && parsed.items.length > 0) {
            setCart(parsed.items)
            
            if (parsed.customer) {
              if (parsed.customer.id === 'new-temp') {
                const existing = customers.find(c => 
                  c.phone.replace(/[^0-9]/g, '') === parsed.customer.phone.replace(/[^0-9]/g, '')
                )
                if (existing) {
                  setSelectedCustomer(existing)
                } else {
                  // Set temp customer
                  setSelectedCustomer({
                    id: 'temp-' + Date.now(),
                    name: parsed.customer.name,
                    phone: parsed.customer.phone,
                    email: ''
                  })
                }
              } else {
                const existing = customers.find(c => c.id === parsed.customer.id)
                if (existing) setSelectedCustomer(existing)
              }
            }
            alert('WhatsApp Cart Loaded Successfully!')
          }
          localStorage.removeItem('whatsapp_parsed_cart')
        } catch (e) {
          console.error('Error loading WhatsApp parsed cart:', e)
        }
      }
    }
  }, [loading, medicines, customers])

  // Generate PDF receipt HTML content
  const generateReceiptHTML = () => {
    if (!invoiceData) return ''
    
    const formattedDate = invoiceData.date.toLocaleDateString('en-PK', { 
      year: 'numeric', month: 'long', day: 'numeric' 
    })
    const formattedTime = invoiceData.date.toLocaleTimeString('en-PK', { 
      hour: '2-digit', minute: '2-digit', hour12: true 
    })

    const itemsRows = invoiceData.items.map((item: any, idx: number) => `
      <tr style="${idx % 2 === 0 ? 'background:#f8fafc;' : ''}">
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;">${idx + 1}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:500;">${item.name}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">${item.batchNo}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;text-align:center;">${item.quantity}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;text-align:right;">PKR ${item.rate.toFixed(2)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;text-align:right;font-weight:600;">PKR ${item.total.toFixed(2)}</td>
      </tr>
    `).join('')

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Receipt - ${invoiceData.invoiceNo} | Chugtai Medical Store</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
    * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family:'Inter',Arial,sans-serif; color:#1e293b; background:#fff; }
    @media print {
      @page { margin:0; size:A4; }
      body { margin:0; padding:0; }
      .page-wrapper { box-shadow:none !important; }
    }
    .page-wrapper {
      max-width:800px; margin:0 auto; padding:40px;
    }
  </style>
</head>
<body>
  <div class="page-wrapper">
    <!-- Header -->
    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:30px;padding-bottom:25px;border-bottom:3px solid #2563eb;">
      <div>
        <h1 style="font-size:28px;font-weight:800;color:#2563eb;margin-bottom:4px;letter-spacing:-0.5px;">CHUGTAI MEDICAL STORE</h1>
        <p style="font-size:13px;color:#64748b;margin-bottom:2px;">Complete Healthcare Solutions</p>
        <p style="font-size:12px;color:#94a3b8;">Phone: +92-300-1234567 | Email: info@chugtaimedical.com</p>
        <p style="font-size:12px;color:#94a3b8;">NTN: 1234567-8 | GST Reg: 12-34-5678-901-23</p>
      </div>
      <div style="text-align:right;">
        <div style="background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;padding:12px 20px;border-radius:10px;display:inline-block;">
          <p style="font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:3px;opacity:0.9;">Invoice</p>
          <p style="font-size:18px;font-weight:700;">${invoiceData.invoiceNo}</p>
        </div>
      </div>
    </div>

    <!-- Invoice Meta -->
    <div style="display:flex;justify-content:space-between;margin-bottom:30px;">
      <div style="background:#f8fafc;padding:18px;border-radius:10px;flex:1;margin-right:15px;border:1px solid #e2e8f0;">
        <h3 style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;margin-bottom:10px;">Bill To</h3>
        <p style="font-size:15px;font-weight:600;margin-bottom:4px;">${invoiceData.customer?.name || 'Walk-in Customer'}</p>
        <p style="font-size:13px;color:#64748b;margin-bottom:2px;">📱 ${invoiceData.customer?.phone || 'N/A'}</p>
        <p style="font-size:13px;color:#64748b;">✉️ ${invoiceData.customer?.email || 'N/A'}</p>
      </div>
      <div style="background:#f8fafc;padding:18px;border-radius:10px;flex:1;border:1px solid #e2e8f0;">
        <h3 style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;margin-bottom:10px;">Invoice Details</h3>
        <p style="font-size:13px;margin-bottom:4px;"><strong>Date:</strong> ${formattedDate}</p>
        <p style="font-size:13px;margin-bottom:4px;"><strong>Time:</strong> ${formattedTime}</p>
        <p style="font-size:13px;"><strong>Payment:</strong> 
          <span style="background:${invoiceData.paymentMode === 'CASH' ? '#dcfce7;color:#16a34a' : invoiceData.paymentMode === 'CARD' ? '#dbeafe;color:#2563eb' : '#fef3c7;color:#d97706'};padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;">${invoiceData.paymentMode}</span>
        </p>
      </div>
    </div>

    <!-- Items Table -->
    <div style="margin-bottom:25px;">
      <table style="width:100%;border-collapse:collapse;border-radius:10px;overflow:hidden;border:1px solid #e2e8f0;">
        <thead>
          <tr style="background:linear-gradient(135deg,#2563eb,#3b82f6);">
            <th style="padding:12px;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;color:#fff;font-weight:600;">#</th>
            <th style="padding:12px;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;color:#fff;font-weight:600;">Medicine</th>
            <th style="padding:12px;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;color:#fff;font-weight:600;">Batch</th>
            <th style="padding:12px;text-align:center;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;color:#fff;font-weight:600;">Qty</th>
            <th style="padding:12px;text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;color:#fff;font-weight:600;">Rate</th>
            <th style="padding:12px;text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;color:#fff;font-weight:600;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows}
        </tbody>
      </table>
    </div>

    <!-- Totals -->
    <div style="display:flex;justify-content:flex-end;margin-bottom:25px;">
      <div style="width:320px;">
        <div style="display:flex;justify-content:space-between;padding:8px 0;font-size:13px;color:#64748b;">
          <span>Subtotal</span><span>PKR ${invoiceData.subtotal.toFixed(2)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:8px 0;font-size:13px;color:#64748b;">
          <span>Discount (${invoiceData.discountType})</span><span style="color:#dc2626;">-PKR ${invoiceData.discount.toFixed(2)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:8px 0;font-size:13px;color:#64748b;">
          <span>GST (18%)</span><span>PKR ${invoiceData.gst.toFixed(2)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:14px 0;margin-top:8px;border-top:2px solid #2563eb;font-size:18px;font-weight:700;color:#1e293b;">
          <span>Grand Total</span><span style="color:#2563eb;">PKR ${invoiceData.grandTotal.toFixed(2)}</span>
        </div>
        <!-- Payment Status -->
        <div style="background:${invoiceData.paymentStatus === 'PAID' ? '#f0fdf4' : invoiceData.paymentStatus === 'PARTIAL' ? '#fffbeb' : '#fef2f2'};padding:12px;border-radius:8px;margin-top:8px;border:1px solid ${invoiceData.paymentStatus === 'PAID' ? '#bbf7d0' : invoiceData.paymentStatus === 'PARTIAL' ? '#fde68a' : '#fecaca'};">
          <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:600;color:${invoiceData.paymentStatus === 'PAID' ? '#16a34a' : invoiceData.paymentStatus === 'PARTIAL' ? '#d97706' : '#dc2626'};">
            <span>Status: ${invoiceData.paymentStatus === 'PAID' ? '✅ PAID' : invoiceData.paymentStatus === 'PARTIAL' ? '⚠️ PARTIAL' : '❌ PENDING'}</span>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:12px;color:#64748b;margin-top:4px;">
            <span>Paid</span><span>PKR ${invoiceData.paidAmount.toFixed(2)}</span>
          </div>
          ${invoiceData.paymentStatus === 'PARTIAL' ? `
          <div style="display:flex;justify-content:space-between;font-size:12px;color:#d97706;margin-top:4px;font-weight:600;">
            <span>Remaining</span><span>PKR ${invoiceData.balanceAmount.toFixed(2)}</span>
          </div>` : ''}
        </div>
      </div>
    </div>

    <!-- Footer -->
    <div style="border-top:2px solid #e2e8f0;padding-top:20px;text-align:center;">
      <p style="font-size:14px;font-weight:600;color:#1e293b;margin-bottom:4px;">Thank you for choosing Chugtai Medical Store!</p>
      <p style="font-size:11px;color:#94a3b8;margin-bottom:8px;">This is a computer-generated receipt. No signature required.</p>
      <div style="display:flex;justify-content:center;gap:20px;margin-top:12px;">
        <span style="font-size:11px;color:#64748b;">📱 +92-300-1234567</span>
        <span style="font-size:11px;color:#64748b;">✉️ info@chugtaimedical.com</span>
        <span style="font-size:11px;color:#64748b;">🌐 chugtaimedical.com</span>
      </div>
    </div>
  </div>
</body>
</html>`
  }

  // Generate PDF receipt and open WhatsApp to send it to customer
  const sendWhatsAppInvoice = async () => {
    if (!invoiceData) return

    // Get customer phone number
    let phone = invoiceData.customer?.phone || ''
    if (!phone) {
      const inputPhone = prompt('Enter Customer WhatsApp Number (e.g. +923001234567):', '+923')
      if (!inputPhone) return
      phone = inputPhone
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '')

    // Show loading state on button
    const sendBtn = document.getElementById('whatsapp-send-btn')
    if (sendBtn) {
      sendBtn.textContent = '⏳ Generating PDF...'
      sendBtn.setAttribute('disabled', 'true')
    }

    try {
      // Dynamically import html2pdf (client-side only)
      const html2pdf = (await import('html2pdf.js')).default

      // Create temporary hidden container with receipt HTML
      const receiptHTML = generateReceiptHTML()
      const container = document.createElement('div')
      container.innerHTML = receiptHTML
      container.style.position = 'fixed'
      container.style.left = '-9999px'
      container.style.top = '0'
      container.style.width = '800px'
      document.body.appendChild(container)

      // Wait for content to render
      await new Promise(resolve => setTimeout(resolve, 600))

      const pdfFileName = `Chugtai_Receipt_${invoiceData.invoiceNo}.pdf`

      // Generate PDF blob
      const pdfBlob: Blob = await html2pdf()
        .set({
          margin: 0,
          filename: pdfFileName,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, letterRendering: true, logging: false },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        })
        .from((container.querySelector('.page-wrapper') as HTMLElement) || container)
        .outputPdf('blob')

      // Clean up temp container
      document.body.removeChild(container)

      if (sendBtn) sendBtn.textContent = '📤 Opening WhatsApp...'

      // Step 1: Auto-download the PDF to user's Downloads folder
      const blobUrl = URL.createObjectURL(pdfBlob)
      const downloadLink = document.createElement('a')
      downloadLink.href = blobUrl
      downloadLink.download = pdfFileName
      document.body.appendChild(downloadLink)
      downloadLink.click()
      document.body.removeChild(downloadLink)
      URL.revokeObjectURL(blobUrl)

      // Step 2: Open WhatsApp directly to customer's chat with receipt message
      const waMsg = `🏥 *Chugtai Medical Store*\n📋 Receipt: *${invoiceData.invoiceNo}*\n💵 Total: *PKR ${invoiceData.grandTotal.toFixed(2)}*\n${invoiceData.paymentStatus === 'PAID' ? '✅ PAID' : '⚠️ ' + invoiceData.paymentStatus}\n\n📄 _Please find the PDF receipt attached below._\n🙏 Thank you for your purchase!`

      // Small delay so PDF download starts first
      await new Promise(resolve => setTimeout(resolve, 600))

      // Open WhatsApp to customer's number (opens desktop app if installed, otherwise web)
      window.open(`https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(waMsg)}`, '_blank')

      // Update button state
      if (sendBtn) {
        sendBtn.textContent = '✅ PDF Downloaded & WhatsApp Opened!'
        setTimeout(() => { sendBtn.textContent = 'Send WhatsApp Receipt'; sendBtn.removeAttribute('disabled') }, 3000)
      }

    } catch (error) {
      console.error('PDF/WhatsApp error:', error)
      alert('Failed to generate PDF. Please try again.')
      if (sendBtn) { sendBtn.textContent = 'Send WhatsApp Receipt'; sendBtn.removeAttribute('disabled') }
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading medicines and customers...</div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:h-[calc(100vh-120px)] h-auto">
      {/* Left Panel - Medicine Search */}
      <div className="lg:col-span-2 bg-white rounded-lg shadow p-6 flex flex-col h-full">
        <div className="flex items-center justify-between mb-4 flex-shrink-0">
          <h2 className="text-xl font-semibold">Medicines</h2>
          <div className="relative">
            <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search medicines..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-80"
            />
          </div>
        </div>

        <div className="space-y-4 flex-1 overflow-y-auto min-h-0">
          {filteredMedicines.map((medicine) => (
            <div key={medicine.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="font-medium">{medicine.name}</h3>
                  <p className="text-sm text-gray-600">Salt: {medicine.salt}</p>
                  <p className="text-sm text-gray-600">Company: {medicine.company.name}</p>
                </div>
              </div>
              
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-700">Available Batches:</h4>
                {medicine.batches.filter(batch => batch.quantity > 0).map((batch) => (
                  <div key={batch.id} className={`flex items-center justify-between p-2 rounded ${batch.isRecalled ? 'bg-red-50 border border-red-200' : 'bg-gray-50'}`}>
                    <div className="text-sm">
                      <span className="font-medium">Batch: {batch.batchNo}</span>
                      <span className="ml-2 text-gray-600">Exp: {new Date(batch.expiryDate).toLocaleDateString()}</span>
                      {batch.isRecalled ? (
                        <span className="ml-2 text-red-600 font-bold bg-red-100 px-1.5 py-0.5 rounded text-[10px]">QUARANTINED</span>
                      ) : (
                        <span className="ml-2 text-green-600">Stock: {batch.quantity}</span>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-medium">PKR {batch.salePrice.toFixed(2)}</span>
                      {batch.isRecalled ? (
                        <button
                          disabled
                          className="bg-red-300 text-white px-3 py-1 rounded text-sm flex items-center space-x-1 cursor-not-allowed"
                        >
                          <span>Locked</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => addToCart(medicine, batch)}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm flex items-center space-x-1"
                        >
                          <PlusIcon className="h-4 w-4" />
                          <span>Add</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {medicine.batches.filter(batch => batch.quantity > 0).length === 0 && (
                  <p className="text-sm text-red-600">No stock available</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel - Cart & Checkout */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Cart</h2>
          <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm">
            {cart.length} items
          </span>
        </div>

        {/* Customer Selection */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium">Customer</label>
            <div className="flex space-x-2">
              <button
                onClick={() => setShowCustomerModal(true)}
                className="text-blue-600 hover:text-blue-700 text-sm flex items-center space-x-1"
              >
                <UserPlusIcon className="h-4 w-4" />
                <span>Select</span>
              </button>
              <button
                onClick={() => setShowAddCustomerModal(true)}
                className="text-green-600 hover:text-green-700 text-sm flex items-center space-x-1"
              >
                <PlusIcon className="h-4 w-4" />
                <span>Add New</span>
              </button>
            </div>
          </div>
          <div className="p-2 border border-gray-300 rounded text-sm">
            {selectedCustomer ? (
              <div>
                <p className="font-medium">{selectedCustomer.name}</p>
                <p className="text-gray-600">{selectedCustomer.phone}</p>
              </div>
            ) : (
              <p className="text-gray-500">Walk-in Customer</p>
            )}
          </div>
        </div>

        {/* Cart Items */}
        <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
          {cart.map((item) => (
            <div key={`${item.medicineId}-${item.batchId}`} className="flex items-center justify-between p-2 border border-gray-200 rounded">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.medicineName}</p>
                <p className="text-xs text-gray-600">Batch: {item.batchNo}</p>
                <p className="text-xs text-gray-600">PKR {item.rate.toFixed(2)} each</p>
              </div>
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => updateQuantity(item.medicineId, item.batchId, item.quantity - 1)}
                    className="w-6 h-6 bg-gray-200 hover:bg-gray-300 rounded text-xs"
                  >
                    -
                  </button>
                  <span className="w-8 text-center text-sm">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.medicineId, item.batchId, item.quantity + 1)}
                    className="w-6 h-6 bg-gray-200 hover:bg-gray-300 rounded text-xs"
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => removeFromCart(item.medicineId, item.batchId)}
                  className="text-red-600 hover:text-red-700"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
          {cart.length === 0 && (
            <p className="text-center text-gray-500 py-4">Cart is empty</p>
          )}
        </div>

        {/* Discount */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Discount</label>
          <div className="flex space-x-2">
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as 'FLAT' | 'PERCENT')}
              className="border border-gray-300 rounded px-2 py-1 text-sm"
            >
              <option value="FLAT">PKR</option>
              <option value="PERCENT">%</option>
            </select>
            <input
              type="number"
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              className="flex-1 border border-gray-300 rounded px-2 py-1 text-sm"
              placeholder="0"
              min="0"
            />
          </div>
        </div>

        {/* Payment Mode */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Payment Mode</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setPaymentMode('CASH')}
              className={`p-2 rounded-lg border text-sm flex items-center justify-center space-x-1 ${
                paymentMode === 'CASH' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-gray-300'
              }`}
            >
              <BanknotesIcon className="h-4 w-4" />
              <span>Cash</span>
            </button>
            <button
              onClick={() => setPaymentMode('CARD')}
              className={`p-2 rounded-lg border text-sm flex items-center justify-center space-x-1 ${
                paymentMode === 'CARD' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-gray-300'
              }`}
            >
              <CreditCardIcon className="h-4 w-4" />
              <span>Card</span>
            </button>
            <button
              onClick={() => setPaymentMode('WALLET')}
              className={`p-2 rounded-lg border text-sm flex items-center justify-center space-x-1 ${
                paymentMode === 'WALLET' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-gray-300'
              }`}
            >
              <WalletIcon className="h-4 w-4" />
              <span>E-Wallet</span>
            </button>
            <button
              onClick={() => setPaymentMode('CREDIT')}
              className={`p-2 rounded-lg border text-sm flex items-center justify-center space-x-1 ${
                paymentMode === 'CREDIT' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-gray-300'
              }`}
            >
              <CalculatorIcon className="h-4 w-4" />
              <span>Credit</span>
            </button>
          </div>
        </div>

        {/* Payment Amount */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Payment Amount</label>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-600">PKR</span>
            <input
              type="number"
              value={paidAmount || ''}
              onChange={(e) => {
                const value = Number(e.target.value)
                setPaidAmount(value > 0 ? value : 0)
              }}
              className="flex-1 border border-gray-300 rounded px-2 py-1 text-sm"
              placeholder={`0.00 (Max: ${grandTotal.toFixed(2)})`}
              min="0"
              max={grandTotal}
              step="0.01"
            />
            <button
              onClick={() => setPaidAmount(grandTotal)}
              className="text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 px-2 py-1 rounded"
            >
              Full
            </button>
          </div>
          {paidAmount > 0 && paidAmount < grandTotal && (
            <div className="mt-2 text-sm text-orange-600">
              Partial Payment: PKR {paidAmount.toFixed(2)} paid, PKR {(grandTotal - paidAmount).toFixed(2)} remaining
            </div>
          )}
        </div>

        {/* Totals */}
        <div className="space-y-2 border-t border-gray-200 pt-4">
          <div className="flex justify-between text-sm">
            <span>Subtotal:</span>
            <span>PKR {subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Discount:</span>
            <span>-PKR {discountAmount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>GST (18%):</span>
            <span>PKR {gstAmount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-lg font-bold border-t border-gray-200 pt-2">
            <span>Total:</span>
            <span>PKR {grandTotal.toFixed(2)}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 space-y-2">
          <button
            onClick={generateInvoice}
            disabled={cart.length === 0 || processing}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white py-3 rounded-lg font-medium flex items-center justify-center space-x-2"
          >
            {processing ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing...
              </>
            ) : (
              <>
                <PrinterIcon className="h-5 w-5" />
                <span>Generate Invoice</span>
              </>
            )}
          </button>
          <button
            onClick={() => setCart([])}
            className="w-full bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg font-medium"
          >
            Clear Cart
          </button>
        </div>
      </div>

      {/* Customer Modal */}
      {showCustomerModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-h-96 overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">Select Customer</h3>
            <div className="space-y-2">
              {customers.map((customer) => (
                <button
                  key={customer.id}
                  onClick={() => {
                    setSelectedCustomer(customer)
                    setShowCustomerModal(false)
                  }}
                  className="w-full text-left p-3 border border-gray-200 rounded hover:bg-gray-50"
                >
                  <p className="font-medium">{customer.name}</p>
                  <p className="text-sm text-gray-600">{customer.phone}</p>
                </button>
              ))}
            </div>
            <div className="mt-4 flex space-x-2">
              <button
                onClick={() => setShowCustomerModal(false)}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 rounded"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setSelectedCustomer(null)
                  setShowCustomerModal(false)
                }}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded"
              >
                Walk-in Customer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Customer Modal */}
      {showAddCustomerModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">Add New Customer</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name *</label>
                <input
                  type="text"
                  value={newCustomerData.name}
                  onChange={(e) => setNewCustomerData({...newCustomerData, name: e.target.value})}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  placeholder="Customer name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Phone *</label>
                <input
                  type="tel"
                  value={newCustomerData.phone}
                  onChange={(e) => setNewCustomerData({...newCustomerData, phone: e.target.value})}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  placeholder="+92-300-1234567"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email (Optional)</label>
                <input
                  type="email"
                  value={newCustomerData.email}
                  onChange={(e) => setNewCustomerData({...newCustomerData, email: e.target.value})}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  placeholder="customer@email.com"
                />
              </div>
            </div>
            <div className="mt-6 flex space-x-2">
              <button
                onClick={() => {
                  setShowAddCustomerModal(false)
                  setNewCustomerData({ name: '', phone: '', email: '' })
                }}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 rounded"
              >
                Cancel
              </button>
              <button
                onClick={addNewCustomer}
                disabled={addingCustomer}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-2 rounded flex items-center justify-center"
              >
                {addingCustomer ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Adding...
                  </>
                ) : (
                  'Add Customer'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {showInvoice && invoiceData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-4xl w-full max-h-screen overflow-y-auto">
            <div id="invoice-content" className="print:shadow-none">
              {/* Invoice Header */}
              <div className="text-center mb-6 border-b pb-4">
                <h1 className="text-3xl font-bold text-blue-600">CHUGTAI MEDICAL STORE</h1>
                <p className="text-gray-600 mt-2">Complete Healthcare Solutions</p>
                <p className="text-sm text-gray-500">Phone: +92-300-1234567 | Email: info@chugtaimedical.com</p>
              </div>

              {/* Invoice Details */}
              <div className="grid grid-cols-2 gap-6 mb-6">
                <div>
                  <h3 className="font-semibold text-lg mb-2">Invoice Details</h3>
                  <p><strong>Invoice No:</strong> {invoiceData.invoiceNo}</p>
                  <p><strong>Date:</strong> {invoiceData.date.toLocaleDateString()}</p>
                  <p><strong>Time:</strong> {invoiceData.date.toLocaleTimeString()}</p>
                  <p><strong>Payment Mode:</strong> {invoiceData.paymentMode}</p>
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">Customer Details</h3>
                  <p><strong>Name:</strong> {invoiceData.customer.name}</p>
                  <p><strong>Phone:</strong> {invoiceData.customer.phone || 'N/A'}</p>
                  <p><strong>Email:</strong> {invoiceData.customer.email || 'N/A'}</p>
                </div>
              </div>

              {/* Items Table */}
              <div className="mb-6">
                <h3 className="font-semibold text-lg mb-3">Items</h3>
                <table className="w-full border-collapse border border-gray-300">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border border-gray-300 px-4 py-2 text-left">Medicine</th>
                      <th className="border border-gray-300 px-4 py-2 text-left">Batch</th>
                      <th className="border border-gray-300 px-4 py-2 text-right">Qty</th>
                      <th className="border border-gray-300 px-4 py-2 text-right">Rate</th>
                      <th className="border border-gray-300 px-4 py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceData.items.map((item: any, index: number) => (
                      <tr key={index}>
                        <td className="border border-gray-300 px-4 py-2">{item.name}</td>
                        <td className="border border-gray-300 px-4 py-2">{item.batchNo}</td>
                        <td className="border border-gray-300 px-4 py-2 text-right">{item.quantity}</td>
                        <td className="border border-gray-300 px-4 py-2 text-right">PKR {item.rate.toFixed(2)}</td>
                        <td className="border border-gray-300 px-4 py-2 text-right">PKR {item.total.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="flex justify-end mb-6">
                <div className="w-64">
                  <div className="flex justify-between py-1">
                    <span>Subtotal:</span>
                    <span>PKR {invoiceData.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>Discount ({invoiceData.discountType}):</span>
                    <span>PKR {invoiceData.discount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>GST (18%):</span>
                    <span>PKR {invoiceData.gst.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-t border-gray-300 font-bold text-lg">
                    <span>Grand Total:</span>
                    <span>PKR {invoiceData.grandTotal.toFixed(2)}</span>
                  </div>
                  
                  {/* Payment Information */}
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="flex justify-between py-1 font-semibold">
                      <span>Payment Status:</span>
                      <span className={`${
                        invoiceData.paymentStatus === 'PAID' ? 'text-green-600' : 
                        invoiceData.paymentStatus === 'PARTIAL' ? 'text-orange-600' : 'text-red-600'
                      }`}>
                        {invoiceData.paymentStatus === 'PAID' ? 'PAID' : 
                         invoiceData.paymentStatus === 'PARTIAL' ? 'PARTIAL' : 'PENDING'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span>Paid Amount:</span>
                      <span>PKR {invoiceData.paidAmount.toFixed(2)}</span>
                    </div>
                    {invoiceData.paymentStatus === 'PARTIAL' && (
                      <div className="flex justify-between py-1 text-orange-600 font-semibold">
                        <span>Remaining:</span>
                        <span>PKR {invoiceData.balanceAmount.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="text-center text-sm text-gray-500 border-t pt-4">
                <p>Thank you for your business!</p>
                <p>This is a computer generated invoice.</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-4 mt-6 print:hidden">
              <button
                onClick={async () => {
                  console.log('Print button clicked')
                  
                  // Use requestAnimationFrame to prevent blocking the UI
                  requestAnimationFrame(async () => {
                    try {
                      // Pre-format data to avoid repeated calculations
                      const formattedDate = invoiceData.date.toLocaleDateString()
                      const formattedTime = invoiceData.date.toLocaleTimeString()
                      const customerName = invoiceData.customer.name
                      const customerPhone = invoiceData.customer.phone || 'N/A'
                      const customerEmail = invoiceData.customer.email || 'N/A'
                      
                      // Build items table efficiently
                      const itemsRows = invoiceData.items.map((item: any) => 
                        `<tr>
                          <td style="border:1px solid #000;padding:8px">${item.name}</td>
                          <td style="border:1px solid #000;padding:8px">${item.batchNo}</td>
                          <td style="border:1px solid #000;padding:8px;text-align:right">${item.quantity}</td>
                          <td style="border:1px solid #000;padding:8px;text-align:right">PKR ${item.rate.toFixed(2)}</td>
                          <td style="border:1px solid #000;padding:8px;text-align:right">PKR ${item.total.toFixed(2)}</td>
                        </tr>`
                      ).join('')
                      
                      // Create minimal HTML for faster rendering
                      const html = `<!DOCTYPE html><html><head><title>Invoice</title><style>body{font-family:Arial;margin:20px;color:#000}table{width:100%;border-collapse:collapse}th,td{border:1px solid #000;padding:8px}th{background:#f5f5f5}@media print{@page{margin:0.5in}}</style></head><body>
                        <div style="text-align:center;margin-bottom:20px;border-bottom:2px solid #000;padding-bottom:15px">
                          <h1 style="color:#2563eb;margin:0">CHUGTAI MEDICAL STORE</h1>
                          <p style="margin:5px 0">Complete Healthcare Solutions</p>
                          <p style="margin:0;font-size:14px">Phone: +92-300-1234567</p>
                        </div>
                        <div style="display:flex;justify-content:space-between;margin-bottom:20px">
                          <div><h3>Invoice Details</h3><p>Invoice No: ${invoiceData.invoiceNo}</p><p>Date: ${formattedDate}</p><p>Time: ${formattedTime}</p><p>Payment: ${invoiceData.paymentMode}</p></div>
                          <div><h3>Customer Details</h3><p>Name: ${customerName}</p><p>Phone: ${customerPhone}</p><p>Email: ${customerEmail}</p></div>
                        </div>
                        <table><thead><tr><th>Medicine</th><th>Batch</th><th>Qty</th><th>Rate</th><th>Total</th></tr></thead><tbody>${itemsRows}</tbody></table>
                        <div style="text-align:right;margin-top:20px">
                          <p>Subtotal: PKR ${invoiceData.subtotal.toFixed(2)}</p>
                          <p>Discount: PKR ${invoiceData.discount.toFixed(2)}</p>
                          <p>GST: PKR ${invoiceData.gst.toFixed(2)}</p>
                          <p style="font-weight:bold;font-size:1.1em;border-top:2px solid #000;padding-top:10px">Grand Total: PKR ${invoiceData.grandTotal.toFixed(2)}</p>
                          <div style="border-top:1px solid #ccc;margin-top:15px;padding-top:15px">
                            <p style="font-weight:bold;color:${invoiceData.paymentStatus === 'PAID' ? '#16a34a' : invoiceData.paymentStatus === 'PARTIAL' ? '#ea580c' : '#dc2626'}">Payment Status: ${invoiceData.paymentStatus === 'PAID' ? 'PAID' : invoiceData.paymentStatus === 'PARTIAL' ? 'PARTIAL' : 'PENDING'}</p>
                            <p>Paid Amount: PKR ${invoiceData.paidAmount.toFixed(2)}</p>
                            ${invoiceData.paymentStatus === 'PARTIAL' ? `<p style="color:#ea580c;font-weight:bold">Remaining: PKR ${invoiceData.balanceAmount.toFixed(2)}</p>` : ''}
                          </div>
                        </div>
                        <div style="text-align:center;margin-top:30px;border-top:1px solid #000;padding-top:15px;font-size:14px">
                          <p>Thank you for your business!</p>
                        </div>
                      </body></html>`
                      
                      // Open window and write content quickly
                      const printWindow = window.open('', '_blank', 'width=800,height=600')
                      if (printWindow) {
                        printWindow.document.write(html)
                        printWindow.document.close()
                        
                        // Use shorter timeout for faster response
                        setTimeout(() => {
                          printWindow.focus()
                          printWindow.print()
                        }, 100)
                      } else {
                        alert('Unable to open print window. Please check your browser settings.')
                      }
                    } catch (error) {
                      console.error('Print error:', error)
                      alert('Print failed. Please try again.')
                    }
                  })
                }}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg flex items-center justify-center space-x-2"
              >
                <PrinterIcon className="h-5 w-5" />
                <span>Print Invoice</span>
              </button>
              <button
                id="whatsapp-send-btn"
                onClick={sendWhatsAppInvoice}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white py-3 rounded-lg flex items-center justify-center space-x-2 transition-all duration-200"
              >
                <svg className="h-5 w-5 fill-current text-white" viewBox="0 0 24 24">
                  <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.717-1.459L0 24zm6.59-11.71c.189-.093 1.123-.553 1.297-.617.174-.064.3-.097.426.093.126.189.489.617.6.741.11.124.22.138.41.046.189-.093.8-.295 1.523-.941.563-.502.943-1.122 1.054-1.308.11-.186.012-.287-.082-.379-.084-.083-.189-.22-.284-.33-.095-.11-.126-.186-.189-.311-.063-.125-.032-.234-.016-.327.016-.093.126-.311.189-.462.063-.15.126-.26.063-.38-.063-.121-.3-.617-.412-.888-.11-.265-.224-.229-.307-.229-.08-.002-.172-.003-.264-.003-.092 0-.243.035-.37.174-.127.139-.486.475-.486 1.157 0 .682.497 1.339.567 1.433.07.094.978 1.493 2.37 2.095.33.143.588.229.79.293.332.106.634.091.873.055.267-.04.822-.336.938-.66.117-.324.117-.602.082-.66-.035-.058-.126-.093-.315-.187z"/>
                </svg>
                <span>Send WhatsApp Receipt</span>
              </button>
              <button
                onClick={() => setShowInvoice(false)}
                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-3 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
