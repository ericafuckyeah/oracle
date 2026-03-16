import { useEffect, useRef, useState } from 'react'

export default function ChatInterface({ guestName, availableDeities, onReveal }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  // Start conversation automatically
  useEffect(() => {
    sendToOracle([], 'Begin.')
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function sendToOracle(history, userText) {
    const newMessages = userText === 'Begin.'
      ? history
      : [...history, { role: 'user', content: userText }]

    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.length === 0
            ? [{ role: 'user', content: 'Begin.' }]
            : newMessages,
          guestName,
          availableDeities,
        }),
      })

      if (!res.ok) throw new Error('Oracle is silent')
      const data = await res.json()

      const withOracle = [
        ...newMessages.filter((m) => m.content !== 'Begin.'),
        { role: 'assistant', content: data.message },
      ]

      setMessages(withOracle)

      if (data.reveal) {
        setTimeout(() => onReveal(data.reveal.deityId, data.message), 1200)
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'The Oracle stirs in silence... Please try again.' },
      ])
    } finally {
      setLoading(false)
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }

  const handleSend = (e) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || loading) return
    const userMsg = { role: 'user', content: text }
    const updated = [...messages, userMsg]
    setMessages(updated)
    setInput('')
    sendToOracle(updated, text)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend(e)
    }
  }

  return (
    <div className="chat-wrapper">
      <div className="chat-guest-name">CONSULTING THE ORACLE · {guestName.toUpperCase()}</div>

      <div className="chat-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`message ${msg.role === 'assistant' ? 'oracle' : 'user'}`}>
            <div className="message-avatar">
              {msg.role === 'assistant' ? '𓂀' : '𓀀'}
            </div>
            <div className="message-bubble">{msg.content}</div>
          </div>
        ))}
        {loading && (
          <div className="message oracle">
            <div className="message-avatar">𓂀</div>
            <div className="message-bubble">
              <div className="typing-dots">
                <span /><span /><span />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form className="chat-input-row" onSubmit={handleSend}>
        <textarea
          ref={inputRef}
          className="chat-input"
          placeholder="Speak to the Oracle..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
          rows={1}
        />
        <button className="btn-gold" type="submit" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  )
}
