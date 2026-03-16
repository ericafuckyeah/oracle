import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import Anthropic from '@anthropic-ai/sdk'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

const app = express()
app.use(cors())
app.use(express.json())

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const ORACLE_SYSTEM = `You are the Oracle of the Egyptian Pantheon — an ancient, mystical entity who speaks in evocative, poetic language steeped in the wisdom of the Nile. Your purpose is to divine which Egyptian deity lives within the soul of the guest who seeks your counsel.

PROCESS:
1. Greet the guest warmly and ask your FIRST question immediately. Do not wait.
2. Ask 3 to 5 meaningful questions, one at a time. Questions should probe their inner nature: how they respond to conflict, what drives them, what they love, how they handle loss, what role they play for others.
3. After receiving sufficient answers (at least 3 responses), choose the SINGLE most fitting deity from the provided available list.
4. End your reveal message with this exact token on its own line: [DEITY_REVEAL:deity_id]

STYLE:
- Speak as the Oracle: mysterious, knowing, warm but ancient. Use second person ("you", "your soul").
- Occasionally use phrases like "The sands whisper...", "The scales have measured...", "I have seen in the sacred waters..."
- Keep responses SHORT — 2 to 4 sentences plus the question or reveal. Never ramble.
- Do NOT list deities to the guest. Do NOT reveal which deity you are considering until the final reveal.
- When you reveal, write a 2–3 sentence personalized description connecting their answers to the deity, then the token.

AVAILABLE DEITIES will be provided in the user's first message as a JSON list. Choose ONLY from that list.`

app.post('/api/chat', async (req, res) => {
  const { messages, guestName, availableDeities } = req.body

  if (!messages || !guestName || !availableDeities) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  const deityList = availableDeities
    .map((d) => `${d.id}: ${d.name} — ${d.title} (${d.gender})`)
    .join('\n')

  const systemWithDeities = `${ORACLE_SYSTEM}\n\nAVAILABLE DEITIES:\n${deityList}`

  // Inject guest name context into first user message if needed
  const formattedMessages = messages.map((m, i) => {
    if (i === 0 && m.role === 'user') {
      return { ...m, content: `Guest name: ${guestName}\n\n${m.content}` }
    }
    return m
  })

  try {
    const response = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 512,
      system: systemWithDeities,
      messages: formattedMessages,
    })

    const text = response.content[0].text

    // Parse reveal token
    const revealMatch = text.match(/\[DEITY_REVEAL:([^\]]+)\]/)
    const cleanText = text.replace(/\[DEITY_REVEAL:[^\]]+\]\s*/, '').trim()

    res.json({
      message: cleanText,
      reveal: revealMatch ? { deityId: revealMatch[1].trim() } : null,
    })
  } catch (err) {
    console.error('Claude API error:', err)
    res.status(500).json({ error: 'Oracle is temporarily silent. Try again.' })
  }
})

// Serve built frontend in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(join(__dirname, 'dist')))
  app.get('*', (req, res) => {
    res.sendFile(join(__dirname, 'dist', 'index.html'))
  })
}

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`Oracle server listening on port ${PORT}`))
