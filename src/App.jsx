import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import allDeities from './data/deities.json'
import ClaimedPanel from './components/ClaimedPanel'
import NameEntry from './components/NameEntry'
import ChatInterface from './components/ChatInterface'
import DeityReveal from './components/DeityReveal'

export default function App() {
  const [screen, setScreen] = useState('name') // name | chat | reveal
  const [guestName, setGuestName] = useState('')
  const [claimedIds, setClaimedIds] = useState(new Set())
  const [revealedDeity, setRevealedDeity] = useState(null)
  const [revealMessage, setRevealMessage] = useState('')

  // Load claimed deity IDs on mount and keep in sync
  useEffect(() => {
    supabase
      .from('deity_claims')
      .select('deity_id')
      .then(({ data }) => {
        if (data) setClaimedIds(new Set(data.map((r) => r.deity_id)))
      })

    const channel = supabase
      .channel('app_claims_sync')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'deity_claims' },
        (payload) => {
          setClaimedIds((prev) => new Set([...prev, payload.new.deity_id]))
        }
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [])

  const availableDeities = allDeities.filter((d) => !claimedIds.has(d.id))

  const handleNameSubmit = (name) => {
    setGuestName(name)
    setScreen('chat')
  }

  const handleReveal = (deityId, oracleMsg) => {
    const deity = allDeities.find((d) => d.id === deityId) || availableDeities[0]
    setRevealedDeity(deity)
    setRevealMessage(oracleMsg)
    setScreen('reveal')
  }

  const handleDecline = () => {
    // Remove revealed deity from available pool locally so Oracle picks differently
    setClaimedIds((prev) => {
      const next = new Set(prev)
      if (revealedDeity) next.add(revealedDeity.id + '_declined')
      return next
    })
    setRevealedDeity(null)
    setRevealMessage('')
    setScreen('chat')
  }

  return (
    <div className="app">
      <header className="header">
        <span className="eye-logo">𓂀</span>
        <h1>Oracle of the Egyptian Pantheon</h1>
      </header>

      <ClaimedPanel />

      <main className="main">
        {screen === 'name' && (
          <NameEntry onSubmit={handleNameSubmit} />
        )}

        {screen === 'chat' && (
          <ChatInterface
            key={guestName + claimedIds.size}
            guestName={guestName}
            availableDeities={availableDeities}
            onReveal={handleReveal}
          />
        )}

        {screen === 'reveal' && revealedDeity && (
          <DeityReveal
            deity={revealedDeity}
            oracleMessage={revealMessage}
            guestName={guestName}
            onDecline={handleDecline}
          />
        )}
      </main>

      <footer className="footer">
        𓋹 &nbsp; The ancient mysteries endure &nbsp; 𓋹
      </footer>
    </div>
  )
}
