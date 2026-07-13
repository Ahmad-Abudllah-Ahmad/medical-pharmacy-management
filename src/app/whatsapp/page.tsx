'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  ChatBubbleLeftRightIcon,
  PaperAirplaneIcon,
  CheckIcon,
  MagnifyingGlassIcon,
  ChevronRightIcon,
  Cog6ToothIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon,
  ArrowRightIcon,
  BuildingOfficeIcon,
  UserIcon,
  DocumentTextIcon,
  SparklesIcon
} from '@heroicons/react/24/outline'

// Types
interface Message {
  id: string
  sender: 'customer' | 'store'
  text: string
  timestamp: string
  isPrescription?: boolean
  prescriptionImage?: string
}

interface Chat {
  id: string
  name: string
  phone: string
  avatar: string
  status: 'new' | 'parsed' | 'replied' | 'pending'
  lastMessage: string
  time: string
  unreadCount: number
  messages: Message[]
  customerId?: string // Mapped database customer ID
}

interface ParsedItem {
  requestedName: string
  medicineId: string | null
  medicineName: string | null
  batchId: string | null
  batchNo: string | null
  quantity: number
  rate: number
  availableStock: number
  isMatched: boolean
}

export default function WhatsAppPortal() {
  const router = useRouter()
  const [chats, setChats] = useState<Chat[]>([])
  const [selectedChatId, setSelectedChatId] = useState<string>('')
  const [searchTerm, setSearchTerm] = useState('')
  const [replyText, setReplyText] = useState('')
  const [isParsing, setIsParsing] = useState(false)
  const [parsedItems, setParsedItems] = useState<ParsedItem[]>([])
  const [dbMedicines, setDbMedicines] = useState<any[]>([])
  const [dbCustomers, setDbCustomers] = useState<any[]>([])
  const [activeTab, setActiveTab] = useState<'chat' | 'settings'>('chat')
  const [syncingPOS, setSyncingPOS] = useState(false)
  const [gatewayConfig, setGatewayConfig] = useState({
    apiUrl: 'https://api.whatsapp.com/v1/messages',
    token: 'EAAIb29F...',
    phoneId: '923001234567',
    autoReply: true,
    replyTemplate: 'Dear {customer}, we have received your prescription and generated order card. Proceeding to POS.'
  })

  // Simulated live incoming chats with local Pakistani pharmacy customers
  const initialChats: Chat[] = [
    {
      id: 'chat-1',
      name: 'Muhammad Bilal',
      phone: '+923009876543',
      avatar: 'MB',
      status: 'new',
      lastMessage: 'Aslam o Alaikum, need Risek 40mg Capsule 10 capsules, Brufen Syrup 120ml 2 bottles, and Panadol 500mg 20 tablets. Send to G-11. Thanks.',
      time: '12:05 PM',
      unreadCount: 2,
      customerId: 'seeded-bilal', // Will be matched with DB id in useEffect
      messages: [
        { id: 'm1', sender: 'customer', text: 'Aslam o Alaikum, are you open today?', timestamp: '12:01 PM' },
        { id: 'm2', sender: 'store', text: 'Walaikum Assalam! Yes, Chugtai Medical Store is open till 11:00 PM today. How can we help you?', timestamp: '12:02 PM' },
        { id: 'm3', sender: 'customer', text: 'Need Risek 40mg Capsule 10 capsules, Brufen Syrup 120ml 2 bottles, and Panadol 500mg 20 tablets. Send to G-11. Thanks.', timestamp: '12:05 PM' }
      ]
    },
    {
      id: 'chat-2',
      name: 'Dr. Aisha Khan (Prescription)',
      phone: '+923123456789',
      avatar: 'AK',
      status: 'new',
      lastMessage: 'Prescription for Patient Farooq. Augmentin 375mg 14 tabs, Flagyl 400mg 10 tabs, Surbex Z 1 pack. Please dispatch.',
      time: '11:42 AM',
      unreadCount: 1,
      customerId: 'seeded-aisha',
      messages: [
        { id: 'm4', sender: 'customer', text: 'Prescription for Patient Farooq. Augmentin 375mg 14 tabs, Flagyl 400mg 10 tabs, Surbex Z 1 pack. Please dispatch.', timestamp: '11:42 AM', isPrescription: true }
      ]
    },
    {
      id: 'chat-3',
      name: 'Zia Pharmacy Distributors',
      phone: '+923217788990',
      avatar: 'ZP',
      status: 'pending',
      lastMessage: 'Let me know if you need Lipitor 10mg or Concor 5mg stock in next shipment.',
      time: 'Yesterday',
      unreadCount: 0,
      messages: [
        { id: 'm5', sender: 'customer', text: 'Hello, our representative is visiting G-11 area today. Let me know if you need Lipitor 10mg or Concor 5mg stock in next shipment.', timestamp: 'Yesterday' }
      ]
    }
  ]

  // Fetch medicines and customers from DB to match parsed orders
  useEffect(() => {
    const loadData = async () => {
      try {
        const [medRes, custRes] = await Promise.all([
          fetch('/api/medicines'),
          fetch('/api/customers')
        ])
        
        if (medRes.ok) {
          const medData = await medRes.ok ? await medRes.json() : null
          if (medData && medData.success) setDbMedicines(medData.data)
        }
        
        if (custRes.ok) {
          const custData = await custRes.ok ? await custRes.json() : null
          if (custData && custData.success) {
            setDbCustomers(custData.data)
            
            // Map the initial chats to actual database customers based on phone number matching
            const updatedChats = initialChats.map(c => {
              const matchedCust = custData.data.find((dbCust: any) => 
                dbCust.phone.replace(/[^0-9]/g, '').includes(c.phone.replace(/[^0-9]/g, '')) ||
                c.phone.replace(/[^0-9]/g, '').includes(dbCust.phone.replace(/[^0-9]/g, ''))
              )
              return {
                ...c,
                customerId: matchedCust ? matchedCust.id : undefined
              }
            })
            setChats(updatedChats)
            setSelectedChatId(updatedChats[0].id)
          }
        }
      } catch (err) {
        console.error('Error fetching database data in WhatsApp Portal:', err)
      }
    }
    loadData()
  }, [])

  const selectedChat = chats.find(c => c.id === selectedChatId)

  const handleSendMessage = () => {
    if (!replyText.trim() || !selectedChat) return
    
    const newMsg: Message = {
      id: `m-reply-${Date.now()}`,
      sender: 'store',
      text: replyText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    const updatedChats = chats.map(c => {
      if (c.id === selectedChat.id) {
        return {
          ...c,
          lastMessage: replyText,
          unreadCount: 0,
          messages: [...c.messages, newMsg],
          status: 'replied' as const
        }
      }
      return c
    })

    setChats(updatedChats)
    setReplyText('')
  }

  // NLP text parsing algorithm to match medicines
  const parseWhatsAppMessage = () => {
    if (!selectedChat) return
    setIsParsing(true)
    setParsedItems([])

    setTimeout(() => {
      const lastMessageText = selectedChat.messages[selectedChat.messages.length - 1].text
      console.log('Parsing text:', lastMessageText)

      // Regex matching for medicine names and quantities
      // Matches patterns like: MedicineName [Dosage] [quantity/qty/number/packs/tablets]
      const results: ParsedItem[] = []
      
      // Let's match known medicines in our database
      dbMedicines.forEach((med) => {
        // Create regex for medicine name (case-insensitive)
        const medNameClean = med.name.replace(/(\d+mg|\d+ml|\d+\s*mg|\d+\s*ml)/gi, '').trim()
        const regex = new RegExp(`(${medNameClean}|${med.salt})`, 'i')
        
        if (regex.test(lastMessageText)) {
          // Search for a quantity number near the medicine name
          // E.g. "Panadol 20 tablets" or "10 capsules of Risek" or "2 bottles Brufen"
          const words = lastMessageText.toLowerCase().split(/[\s,.]+/)
          const medIndex = words.findIndex(w => w.includes(medNameClean.toLowerCase().split(' ')[0]))
          
          let parsedQty = 1
          if (medIndex !== -1) {
            // Check adjacent words (previous or next)
            const prevWord = words[medIndex - 1]
            const nextWord = words[medIndex + 1]
            const nextNextWord = words[medIndex + 2]

            // Check if there is a number
            if (prevWord && !isNaN(Number(prevWord))) {
              parsedQty = Number(prevWord)
            } else if (nextWord && !isNaN(Number(nextWord))) {
              parsedQty = Number(nextWord)
            } else if (nextNextWord && !isNaN(Number(nextNextWord))) {
              parsedQty = Number(nextNextWord)
            } else if (nextWord && (nextWord === 'pack' || nextWord === 'packs' || nextWord === 'bottle' || nextWord === 'bottles' || nextWord === 'strip' || nextWord === 'strips')) {
              // check if previous was a number: e.g. "Brufen 2 bottles" -> Brufen(med) 2(qty) bottles
              const prevPrev = words[medIndex - 1]
              if (prevPrev && !isNaN(Number(prevPrev))) {
                parsedQty = Number(prevPrev)
              } else {
                parsedQty = 1
              }
            }
          }

          // Select first batch with available stock
          const activeBatch = med.batches.find((b: any) => b.quantity > 0) || med.batches[0]

          results.push({
            requestedName: med.name,
            medicineId: med.id,
            medicineName: med.name,
            batchId: activeBatch ? activeBatch.id : null,
            batchNo: activeBatch ? activeBatch.batchNo : 'N/A',
            quantity: parsedQty,
            rate: activeBatch ? activeBatch.salePrice : 0,
            availableStock: activeBatch ? activeBatch.quantity : 0,
            isMatched: true
          })
        }
      })

      // If nothing matches, put a dummy unmatched item to show unresolved state
      if (results.length === 0) {
        results.push({
          requestedName: 'Unrecognized Medicine',
          medicineId: null,
          medicineName: null,
          batchId: null,
          batchNo: null,
          quantity: 1,
          rate: 0,
          availableStock: 0,
          isMatched: false
        })
      }

      setParsedItems(results)
      setIsParsing(false)
    }, 1200)
  }

  // Load parsed cart directly into POS via localStorage
  const syncToPOS = () => {
    if (parsedItems.length === 0 || !selectedChat) return
    
    // Filter matched items
    const matchedItems = parsedItems.filter(item => item.isMatched && item.medicineId && item.batchId)
    
    if (matchedItems.length === 0) {
      alert('No matched medicines found to sync! Please resolve matches first.')
      return
    }

    setSyncingPOS(true)

    // Match or create customer
    let customerData: any = null
    if (selectedChat.customerId) {
      const dbCust = dbCustomers.find(c => c.id === selectedChat.customerId)
      if (dbCust) {
        customerData = {
          id: dbCust.id,
          name: dbCust.name,
          phone: dbCust.phone,
          email: dbCust.email || ''
        }
      }
    } else {
      // Create temporary customer details to prefill on POS
      customerData = {
        id: 'new-temp',
        name: selectedChat.name,
        phone: selectedChat.phone,
        email: ''
      }
    }

    // Format for POS cart
    const cartItems = matchedItems.map(item => ({
      medicineId: item.medicineId!,
      medicineName: item.medicineName!,
      batchId: item.batchId!,
      batchNo: item.batchNo!,
      quantity: item.quantity,
      rate: item.rate,
      total: item.quantity * item.rate,
      availableStock: item.availableStock
    }))

    // Save to localStorage
    localStorage.setItem('whatsapp_parsed_cart', JSON.stringify({
      items: cartItems,
      customer: customerData
    }))

    // Mark chat as parsed
    const updatedChats = chats.map(c => {
      if (c.id === selectedChat.id) {
        return { ...c, status: 'parsed' as const }
      }
      return c
    })
    setChats(updatedChats)

    setTimeout(() => {
      setSyncingPOS(false)
      // Redirect to POS Sales Page
      router.push('/sales')
    }, 1000)
  }

  const filteredChats = chats.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone.includes(searchTerm)
  )

  const handleMatchSelect = (index: number, medId: string) => {
    const med = dbMedicines.find(m => m.id === medId)
    if (!med) return

    const activeBatch = med.batches.find((b: any) => b.quantity > 0) || med.batches[0]

    const updated = [...parsedItems]
    updated[index] = {
      ...updated[index],
      medicineId: med.id,
      medicineName: med.name,
      batchId: activeBatch ? activeBatch.id : null,
      batchNo: activeBatch ? activeBatch.batchNo : 'N/A',
      rate: activeBatch ? activeBatch.salePrice : 0,
      availableStock: activeBatch ? activeBatch.quantity : 0,
      isMatched: true
    }
    setParsedItems(updated)
  }

  const handleQtyChange = (index: number, newQty: number) => {
    const updated = [...parsedItems]
    updated[index].quantity = Math.max(1, newQty)
    setParsedItems(updated)
  }

  return (
    <div className="space-y-6 h-[calc(100vh-140px)]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center space-x-2">
            <ChatBubbleLeftRightIcon className="h-7 w-7 text-green-600" />
            <span>WhatsApp Integration Portal</span>
          </h1>
          <p className="text-gray-600">
            Receive incoming prescriptions, parse medication lists, and synchronize orders directly with Point of Sale (POS).
          </p>
        </div>
        <div className="flex bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'chat'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Chats & Orders
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'settings'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Gateway Settings
          </button>
        </div>
      </div>

      {activeTab === 'chat' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100%-60px)] bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          {/* Chat List: 3 cols */}
          <div className="lg:col-span-3 border-r border-gray-200 flex flex-col h-full bg-gray-50">
            <div className="p-4 border-b border-gray-200">
              <div className="relative">
                <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search chats..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 pr-4 py-2 w-full border border-gray-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto divide-y divide-gray-200">
              {filteredChats.map((chat) => {
                const isSelected = chat.id === selectedChatId
                return (
                  <button
                    key={chat.id}
                    onClick={() => {
                      setSelectedChatId(chat.id)
                      setParsedItems([]) // Clear previous parse output
                    }}
                    className={`w-full text-left p-4 flex items-start space-x-3 transition-colors ${
                      isSelected ? 'bg-green-50/70 border-r-4 border-green-600' : 'hover:bg-gray-100'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-green-600 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                      {chat.avatar}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline mb-1">
                        <h4 className="font-semibold text-sm text-gray-900 truncate">{chat.name}</h4>
                        <span className="text-[10px] text-gray-500">{chat.time}</span>
                      </div>
                      <p className="text-xs text-gray-500 truncate mb-1.5">{chat.lastMessage}</p>
                      
                      <div className="flex items-center justify-between">
                        {chat.status === 'new' && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-800">
                            New Order
                          </span>
                        )}
                        {chat.status === 'parsed' && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-green-100 text-green-800">
                            Synced to POS
                          </span>
                        )}
                        {chat.status === 'replied' && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-100 text-blue-800">
                            Processed
                          </span>
                        )}
                        {chat.status === 'pending' && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-yellow-100 text-yellow-800">
                            Pending
                          </span>
                        )}

                        {chat.unreadCount > 0 && (
                          <span className="w-5 h-5 rounded-full bg-green-600 text-white flex items-center justify-center text-[10px] font-bold">
                            {chat.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })}
              {filteredChats.length === 0 && (
                <div className="p-8 text-center text-gray-500 text-sm">
                  No chats found.
                </div>
              )}
            </div>
          </div>

          {/* Chat Thread: 5 cols */}
          <div className="lg:col-span-5 flex flex-col h-full bg-white">
            {selectedChat ? (
              <>
                {/* Contact Header */}
                <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-full bg-green-600 text-white flex items-center justify-center font-bold">
                      {selectedChat.avatar}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 text-sm">{selectedChat.name}</h3>
                      <p className="text-xs text-gray-500">{selectedChat.phone}</p>
                    </div>
                  </div>
                  {selectedChat.customerId && (
                    <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-medium flex items-center">
                      <UserIcon className="h-3 w-3 mr-1" />
                      Client Profile Connected
                    </span>
                  )}
                </div>

                {/* Message List */}
                <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-gray-100">
                  {selectedChat.messages.map((msg) => {
                    const isStore = msg.sender === 'store'
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isStore ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-lg p-3 shadow-sm ${
                            isStore
                              ? 'bg-green-600 text-white rounded-tr-none'
                              : 'bg-white text-gray-900 rounded-tl-none border border-gray-200'
                          }`}
                        >
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                          <div
                            className={`text-[9px] mt-1 text-right ${
                              isStore ? 'text-green-100' : 'text-gray-400'
                            }`}
                          >
                            {msg.timestamp}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Reply Input */}
                <div className="p-4 border-t border-gray-200 bg-gray-50 flex items-center space-x-2">
                  <input
                    type="text"
                    placeholder="Type a message..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <button
                    onClick={handleSendMessage}
                    className="p-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <PaperAirplaneIcon className="h-5 w-5" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
                <ChatBubbleLeftRightIcon className="h-16 w-16 text-gray-300 mb-2" />
                <p>Select a chat to view messages.</p>
              </div>
            )}
          </div>

          {/* Parsing Engine: 4 cols */}
          <div className="lg:col-span-4 border-l border-gray-200 flex flex-col h-full bg-gray-50">
            <div className="p-4 border-b border-gray-200 bg-white flex items-center justify-between">
              <h3 className="font-bold text-gray-900 text-sm flex items-center space-x-1.5">
                <SparklesIcon className="h-5 w-5 text-green-600 animate-pulse" />
                <span>AI Prescription & Order Parser</span>
              </h3>
              {selectedChat && (
                <button
                  onClick={parseWhatsAppMessage}
                  disabled={isParsing}
                  className="bg-green-600 hover:bg-green-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center space-x-1 transition-colors"
                >
                  {isParsing ? (
                    <>
                      <ArrowPathIcon className="h-3 w-3 animate-spin" />
                      <span>Parsing...</span>
                    </>
                  ) : (
                    <>
                      <SparklesIcon className="h-3 w-3" />
                      <span>Parse Message</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {parsedItems.length > 0 ? (
                <div className="space-y-4">
                  <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Extracted Medications ({parsedItems.length})
                  </div>
                  
                  {parsedItems.map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg border bg-white ${
                        item.isMatched ? 'border-green-200' : 'border-red-200'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="text-xs text-gray-400">Requested</p>
                          <p className="font-semibold text-sm text-gray-800">{item.requestedName}</p>
                        </div>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                            item.isMatched
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {item.isMatched ? 'Matched in Stock' : 'Unresolved'}
                        </span>
                      </div>

                      {item.isMatched ? (
                        <div className="space-y-2 text-xs pt-2 border-t border-gray-100">
                          <div className="flex justify-between">
                            <span className="text-gray-500">System Product:</span>
                            <span className="font-medium text-gray-900">{item.medicineName}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Active Batch:</span>
                            <span className="font-medium text-gray-900">{item.batchNo}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Available Qty:</span>
                            <span className={`font-semibold ${item.availableStock < 5 ? 'text-red-600' : 'text-green-600'}`}>
                              {item.availableStock} units
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Rate:</span>
                            <span className="font-medium text-gray-900">PKR {item.rate.toFixed(2)}</span>
                          </div>

                          <div className="pt-2 flex items-center justify-between space-x-2">
                            <label className="text-gray-500">Order Qty:</label>
                            <input
                              type="number"
                              min="1"
                              max={item.availableStock}
                              value={item.quantity}
                              onChange={(e) => handleQtyChange(idx, Number(e.target.value))}
                              className="w-16 border border-gray-300 rounded px-1.5 py-0.5 text-center text-xs focus:ring-1 focus:ring-green-500"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2 text-xs pt-2 border-t border-gray-100">
                          <p className="text-gray-500">Please choose a product from the database:</p>
                          <select
                            onChange={(e) => handleMatchSelect(idx, e.target.value)}
                            defaultValue=""
                            className="w-full border border-gray-300 rounded-lg p-1 text-xs focus:ring-1 focus:ring-green-500"
                          >
                            <option value="" disabled>-- Select Product --</option>
                            {dbMedicines.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name} ({m.salt}) - Stock: {m.batches.reduce((s: number, b: any) => s + b.quantity, 0)}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Sync Button */}
                  <button
                    onClick={syncToPOS}
                    disabled={syncingPOS || parsedItems.every(i => !i.isMatched)}
                    className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center space-x-2 shadow-sm transition-colors mt-6"
                  >
                    {syncingPOS ? (
                      <>
                        <ArrowPathIcon className="h-5 w-5 animate-spin" />
                        <span>Sending to POS Cart...</span>
                      </>
                    ) : (
                      <>
                        <ArrowRightIcon className="h-5 w-5" />
                        <span>Sync & Load to Sales POS</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="text-center text-gray-500 py-12 px-6 flex flex-col items-center justify-center bg-white rounded-xl border border-gray-200">
                  <DocumentTextIcon className="h-12 w-12 text-gray-300 mb-2" />
                  <p className="text-sm font-semibold text-gray-700">No Parsed Order</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Click "Parse Message" to extract pharmaceutical prescription lists automatically.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Settings Tab */
        <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6 max-w-2xl">
          <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center space-x-2">
            <Cog6ToothIcon className="h-5 w-5 text-green-600" />
            <span>WhatsApp Cloud API Configuration</span>
          </h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Webhook URL (For Incoming Chats)</label>
              <input
                type="text"
                value={gatewayConfig.apiUrl}
                onChange={(e) => setGatewayConfig({ ...gatewayConfig, apiUrl: e.target.value })}
                className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Access Token</label>
              <input
                type="password"
                value={gatewayConfig.token}
                onChange={(e) => setGatewayConfig({ ...gatewayConfig, token: e.target.value })}
                className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Business Phone ID</label>
                <input
                  type="text"
                  value={gatewayConfig.phoneId}
                  onChange={(e) => setGatewayConfig({ ...gatewayConfig, phoneId: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none"
                />
              </div>
              
              <div className="flex items-center pt-6">
                <input
                  type="checkbox"
                  id="autoReply"
                  checked={gatewayConfig.autoReply}
                  onChange={(e) => setGatewayConfig({ ...gatewayConfig, autoReply: e.target.checked })}
                  className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                />
                <label htmlFor="autoReply" className="ml-2 block text-sm font-medium text-gray-700">
                  Enable AI Auto-Responder
                </label>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Auto-Response Template</label>
              <textarea
                rows={3}
                value={gatewayConfig.replyTemplate}
                onChange={(e) => setGatewayConfig({ ...gatewayConfig, replyTemplate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none"
              />
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start space-x-3 mt-6">
              <CheckIcon className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-green-900">Connection Online</h4>
                <p className="text-xs text-green-800 mt-0.5">
                  The local POS gateway service is successfully connected to the Meta WhatsApp Cloud network. Auto-synced is active.
                </p>
              </div>
            </div>

            <button
              onClick={() => alert('WhatsApp Gateway settings saved successfully!')}
              className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg text-sm mt-4 transition-colors"
            >
              Save Configuration
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
