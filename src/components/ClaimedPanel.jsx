import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function ClaimedPanel() {
  const [claims, setClaims] = useState([])

  useEffect(() => {
    // Initial fetch
    supabase
      .from('deity_claims')
      .select('*')
      .order('claimed_at', { ascending: true })
      .then(({ data }) => {
        if (data) setClaims(data)
      })

    // Real-time subscription
    const channel = supabase
      .channel('deity_claims_changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'deity_claims' },
        (payload) => {
          setClaims((prev) => [...prev, payload.new])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  return (
    <div className="claimed-panel">
      <h2>Claimed by Your Fellow Guests</h2>
      <div className="claimed-grid">
        {claims.length === 0 ? (
          <span className="claimed-empty">The pantheon awaits its first soul...</span>
        ) : (
          claims.map((claim) => (
            <div key={claim.id} className="claimed-chip">
              <span className="chip-glyph">{claim.deity_glyph}</span>
              <span className="chip-name">{claim.deity_name}</span>
              <span>· {claim.guest_name}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
