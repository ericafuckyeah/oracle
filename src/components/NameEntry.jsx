import { useState } from 'react'

export default function NameEntry({ onSubmit }) {
  const [name, setName] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed) onSubmit(trimmed)
  }

  return (
    <div className="name-entry">
      <p className="oracle-intro">
        The sacred waters of divination are still. Step forward, seeker,
        and let the Oracle of the Egyptian Pantheon divine which ancient deity
        dwells within your soul.
      </p>
      <h2>What is your name, child of the Nile?</h2>
      <form className="name-form" onSubmit={handleSubmit}>
        <input
          className="name-input"
          type="text"
          placeholder="Enter your name..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          maxLength={60}
        />
        <button className="btn-gold" type="submit" disabled={!name.trim()}>
          Enter
        </button>
      </form>
    </div>
  )
}
