import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import rateLimit from 'express-rate-limit'
import dotenv from 'dotenv'
import apiRouter from './routes/index.js'
import { pool, DB_NAME } from './db/pool.js'

dotenv.config()

const app = express()
const PORT = Number(process.env.PORT || 4000)

// Trust the first proxy hop so rate limiting sees the real client IP.
app.set('trust proxy', 1)
app.disable('x-powered-by')

// Security headers (sensible defaults, tuned for a JSON API).
app.use(helmet())
app.use(compression())

// Only the configured client origin may call the API from a browser.
const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173'
app.use(
  cors({
    origin: allowedOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
)

// Reject oversized payloads early (profile photos travel as data URLs).
app.use(express.json({ limit: '512kb' }))

// Throttle abusive clients: 300 requests per minute per IP.
app.use(
  '/api',
  rateLimit({
    windowMs: 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX || 300),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please slow down.' },
  })
)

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

  const server = app.listen(PORT, () => {
    console.log(`[server] G-Pay API listening on http://localhost:${PORT}/api`)
  })

  // Close the HTTP server and the connection pool cleanly on shutdown.
  const shutdown = (signal) => async () => {
    console.log(`[server] ${signal} received, shutting down…`)
    server.close(async () => {
      await pool.end().catch(() => {})
      process.exit(0)
    })
  }
  process.on('SIGINT', shutdown('SIGINT'))
  process.on('SIGTERM', shutdown('SIGTERM'))
}

start()
