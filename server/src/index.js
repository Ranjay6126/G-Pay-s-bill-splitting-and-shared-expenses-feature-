import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import apiRouter from './routes/index.js'
import { pool, DB_NAME } from './db/pool.js'

dotenv.config()

const app = express()
const PORT = Number(process.env.PORT || 4000)

app.use(cors())
app.use(express.json())

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', database: DB_NAME, time: new Date().toISOString() })
})

app.use('/api', apiRouter)

// 404 for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: `Unknown endpoint: ${req.method} ${req.originalUrl}` })
})

// Central error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || 500
  if (status >= 500) console.error('[api error]', err)
  res.status(status).json({ error: err.message || 'Internal server error' })
})

async function start() {
  try {
    await pool.query('SELECT 1')
    console.log(`[server] Connected to MySQL database "${DB_NAME}"`)
  } catch (err) {
    console.warn(
      `[server] Could not connect to MySQL (${err.code || err.message}).\n` +
        '         Check server/.env and run "npm run db:init -- --seed" once MySQL is up.'
    )
  }

  app.listen(PORT, () => {
    console.log(`[server] G-Pay API listening on http://localhost:${PORT}/api`)
  })
}

start()
