'use client'

import { useState, useRef, useEffect } from 'react'
import {
  SparklesIcon,
  XMarkIcon,
  PaperAirplaneIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline'

interface Message {
  id: string
  text: string
  sender: 'user' | 'ai'
  createdAt: Date
}

export function AIAssistantWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      text: 'Hello! I am your PharmaNet AI Operations & Clinical Assistant. How can I help you today?',
      sender: 'ai',
      createdAt: new Date()
    }
  ])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, loading])

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim()
    if (!text) return

    if (!textToSend) {
      setInputValue('')
    }

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      text,
      sender: 'user',
      createdAt: new Date()
    }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text })
      })

      if (res.ok) {
        const data = await res.json()
        const aiMsg: Message = {
          id: `ai-${Date.now()}`,
          text: data.answer,
          sender: 'ai',
          createdAt: new Date()
        }
        setMessages(prev => [...prev, aiMsg])
      } else {
        throw new Error('Chat failed')
      }
    } catch (err) {
      console.error('Chat error:', err)
      setMessages(prev => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          text: 'Sorry, I encountered an error. Please try again.',
          sender: 'ai',
          createdAt: new Date()
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  const promptSuggestions = [
    'Check low stock items',
    'Are there any active recalls?',
    'Is it safe to give Aspirin with Warfarin?',
    'Show gross store sales revenue'
  ]

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Chat Window Panel */}
      {isOpen && (
        <div className="bg-white w-96 h-[500px] rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden mb-4 transition-all duration-300 transform scale-100 origin-bottom-right">
          {/* Header */}
          <div className="bg-blue-600 p-4 text-white flex items-center justify-between shadow-md">
            <div className="flex items-center space-x-2">
              <SparklesIcon className="h-6 w-6 text-yellow-300 animate-pulse" />
              <div>
                <h3 className="font-bold text-sm leading-tight">Pharmacist AI Assistant</h3>
                <span className="text-[10px] text-blue-100 flex items-center">
                  <span className="h-1.5 w-1.5 bg-green-400 rounded-full mr-1"></span>
                  Clinical & Retail Ops Active
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white/80 hover:text-white transition"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>

          {/* Messages Container */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50/50">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                    m.sender === 'user'
                      ? 'bg-blue-600 text-white rounded-br-none'
                      : 'bg-white text-gray-800 border border-gray-150 rounded-bl-none'
                  }`}
                  style={{ whiteSpace: 'pre-wrap' }}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-150 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm flex items-center space-x-1.5">
                  <ArrowPathIcon className="animate-spin h-4 w-4 text-blue-500" />
                  <span className="text-xs text-gray-500 font-medium">AI is querying database...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts */}
          {messages.length === 1 && (
            <div className="px-4 py-2 border-t bg-gray-50 flex flex-wrap gap-1.5">
              {promptSuggestions.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => handleSendMessage(prompt)}
                  className="bg-white hover:bg-blue-50 hover:text-blue-600 transition text-[11px] font-semibold text-gray-600 border px-2.5 py-1 rounded-full text-left max-w-full truncate"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Message input */}
          <div className="p-3 border-t bg-white flex items-center space-x-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Query stock, clinical interactions, sales..."
              className="flex-1 border border-gray-300 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={loading || !inputValue.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-xl transition disabled:opacity-50"
            >
              <PaperAirplaneIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {/* Trigger Bubble */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-full shadow-2xl transition duration-300 flex items-center justify-center relative shadow-blue-600/30 hover:scale-105"
      >
        <SparklesIcon className="h-6 w-6" />
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full animate-bounce">
          AI
        </span>
      </button>
    </div>
  )
}
