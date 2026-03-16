import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function DeityReveal({ deity, oracleMessage, guestName, onDecline }) {
  const [status, setStatus] = useState('pending') // pending | accepting | accepted | error

  const handleAccept = async () => {
    setStatus('accepting')
    const { error } = await supabase.from('deity_claims').insert({
      guest_name: guestName,
      deity_id: deity.id,
      deity_name: deity.name,
      deity_glyph: deity.glyph,
      deity_title: deity.title,
    })

    if (error) {
      console.error('Claim error:', error)
      setStatus('error')
    } else {
      setStatus('accepted')
    }
  }

  if (status === 'accepted') {
    return (
      <div className="reveal-overlay">
        <div className="reveal-card">
          <div className="reveal-accepted">
            <span className="accepted-glyph">{deity.glyph}</span>
            <p>You have claimed {deity.name}. The pantheon is complete.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="reveal-overlay">
      <div className="reveal-card">
        {oracleMessage && (
          <>
            <p className="reveal-oracle-message">"{oracleMessage}"</p>
            <div className="reveal-divider" />
          </>
        )}

        <span className="reveal-glyph">{deity.glyph}</span>
        <div className="reveal-deity-name">{deity.name}</div>
        <div className="reveal-deity-title">{deity.title}</div>

        <div className="reveal-traits">
          {deity.traits.map((trait) => (
            <span key={trait} className="trait-pill">{trait}</span>
          ))}
        </div>

        {status === 'error' && (
          <p style={{ color: '#c94040', fontSize: '0.85rem', marginBottom: '16px' }}>
            This deity has already been claimed. The Oracle will choose again.
          </p>
        )}

        <div className="reveal-actions">
          <button
            className="btn-gold"
            onClick={handleAccept}
            disabled={status === 'accepting'}
          >
            {status === 'accepting' ? 'Inscribing...' : 'Accept This Deity'}
          </button>
          <button className="btn-muted" onClick={onDecline}>
            Seek Another
          </button>
        </div>
      </div>
    </div>
  )
}
