import { useState, useEffect, useRef } from 'react'
import api from '../utils/api'
import { 
  FiSend, 
  FiTrendingDown, 
  FiActivity, 
  FiHelpCircle,
  FiMessageSquare,
  FiZap
} from 'react-icons/fi'

const EcoWattAdvisor = () => {
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Hello! I am your EcoWatt AI Energy Advisor. Ask me anything about your current load, tips to lower your bills, or your power quality grid metrics!',
      timestamp: new Date()
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const chatEndRef = useRef(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSendMessage = async (textToSend) => {
    const query = textToSend || input
    if (!query.trim()) return

    // Add user message
    const userMsg = {
      sender: 'user',
      text: query,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMsg])
    if (!textToSend) setInput('')
    setLoading(true)

    try {
      const res = await api.post('/iot/advisor', { message: query })
      
      const botMsg = {
        sender: 'bot',
        text: res.data.reply,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, botMsg])
    } catch (err) {
      console.error(err)
      const errorMsg = {
        sender: 'bot',
        text: 'Sorry, I encountered an error checking your telemetry stream. Please check if the backend server is running.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMsg])
    } finally {
      setLoading(false)
    }
  }

  // Simple parser to render basic markdown bold/list items
  const renderFormattedText = (text) => {
    return text.split('\n').map((line, i) => {
      let content = line

      // Check header
      if (content.startsWith('###')) {
        return <h3 key={i} className="text-sm font-black text-slate-800 mt-3 mb-1 uppercase tracking-wider">{content.replace('###', '').trim()}</h3>
      }
      // Check bullet point
      let isBullet = false
      if (content.startsWith('-') || content.startsWith('*') || /^\d+\./.test(content)) {
        isBullet = true
        content = content.replace(/^[-*]|\d+\./, '').trim()
      }

      // Check bold syntax **text**
      const boldParts = content.split('**')
      let lineElements = []
      for (let j = 0; j < boldParts.length; j++) {
        if (j % 2 === 1) {
          lineElements.push(<strong key={j} className="font-extrabold text-slate-900">{boldParts[j]}</strong>)
        } else {
          // Check italic syntax *text*
          const italicParts = boldParts[j].split('*')
          for (let k = 0; k < italicParts.length; k++) {
            if (k % 2 === 1) {
              lineElements.push(<em key={`${j}-${k}`} className="italic text-gray-800">{italicParts[k]}</em>)
            } else {
              lineElements.push(italicParts[k])
            }
          }
        }
      }

      if (isBullet) {
        return (
          <li key={i} className="ml-5 list-disc text-sm text-gray-700 my-1 leading-relaxed">
            {lineElements}
          </li>
        )
      }

      return <p key={i} className="text-sm text-gray-700 my-1.5 leading-relaxed">{lineElements}</p>
    })
  }

  const quickPrompts = [
    { label: 'Get Saving Tips', query: 'What are some tips to reduce my energy bill?', icon: <FiTrendingDown /> },
    { label: 'Check Grid Health', query: 'Show me my grid status and voltage levels.', icon: <FiActivity /> },
    { label: 'Analyze Monthly Consumption', query: 'Analyze my bill history and consumption data.', icon: <FiZap /> },
  ]

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Bot Header */}
      <div className="flex items-center gap-3 pb-4 mb-6 border-b border-gray-200">
        <div className="p-3 bg-primary-100 rounded-2xl">
          <FiMessageSquare className="text-primary-600 text-2xl" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">EcoWatt AI Advisor</h1>
          <p className="text-xs text-gray-500">Personalized load advisory assistant linked to your smart telemetry</p>
        </div>
      </div>

      {/* Main Chat Box Container */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-[700px]">
        {/* Messages list */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50">
          {messages.map((msg, index) => {
            const isBot = msg.sender === 'bot'
            return (
              <div key={index} className={`flex ${isBot ? 'justify-start' : 'justify-end'}`}>
                <div className={`max-w-[75%] rounded-2xl p-4 shadow-xs border ${isBot ? 'bg-white border-gray-150 text-gray-800' : 'bg-primary-600 border-primary-700 text-white'}`}>
                  {isBot ? (
                    <div>{renderFormattedText(msg.text)}</div>
                  ) : (
                    <p className="text-sm leading-relaxed">{msg.text}</p>
                  )}
                  <span className={`text-[9px] mt-1.5 block text-right ${isBot ? 'text-gray-400' : 'text-primary-200'}`}>
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            )
          })}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-150 rounded-2xl px-5 py-4 flex items-center gap-2 shadow-xs text-xs text-gray-500 font-medium">
                <span className="animate-bounce h-1.5 w-1.5 bg-gray-400 rounded-full"></span>
                <span className="animate-bounce delay-75 h-1.5 w-1.5 bg-gray-400 rounded-full"></span>
                <span className="animate-bounce delay-150 h-1.5 w-1.5 bg-gray-400 rounded-full"></span>
                <span>Analyzing grid values...</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Quick actions panel */}
        <div className="px-6 py-3 border-t border-gray-100 bg-white flex flex-wrap gap-2">
          {quickPrompts.map((p, idx) => (
            <button
              key={idx}
              disabled={loading}
              onClick={() => handleSendMessage(p.query)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-gray-200 rounded-lg text-xs font-semibold text-slate-700 transition"
            >
              {p.icon}
              {p.label}
            </button>
          ))}
        </div>

        {/* Input box */}
        <form 
          onSubmit={(e) => {
            e.preventDefault()
            handleSendMessage()
          }}
          className="p-4 border-t border-gray-100 bg-white flex gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message (e.g. 'Give me saving tips')..."
            className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl flex items-center justify-center transition shadow-sm font-semibold text-sm disabled:opacity-50"
          >
            <FiSend className="mr-1.5" /> Send
          </button>
        </form>
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-xs text-gray-400 justify-center">
        <FiHelpCircle />
        <span>Try asking: <strong>"voltage status"</strong> or <strong>"reduce my cost"</strong>.</span>
      </div>
    </div>
  )
}

export default EcoWattAdvisor
