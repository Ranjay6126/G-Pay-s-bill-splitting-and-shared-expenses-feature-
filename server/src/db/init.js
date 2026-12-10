import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { pool, query, ensureDatabase, DB_NAME } from './pool.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const schemaPath = path.resolve(__dirname, '../../db/schema.sql')
const seedPath = path.resolve(__dirname, '../../db/seed.sql')

/** Split a .sql file into individual executable statements. */
function splitStatements(sql) {
  return sql
    .split(/;\s*[\r\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('--'))
}

async function runFile(filePath) {
  const raw = await readFile(filePath, 'utf8')
  const statements = raw
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')

  for (const statement of splitStatements(statements)) {
    await query(statement)
  }
}

async function main() {
  const withSeed = process.argv.includes('--seed')

  console.log(`[db:init] Ensuring database "${DB_NAME}" exists…`)
  await ensureDatabase()

  console.log('[db:init] Applying schema.sql…')
  await runFile(schemaPath)

  if (withSeed) {
    console.log('[db:init] Loading seed.sql (demo data)…')
    await runFile(seedPath)
  }

  console.log('[db:init] Done.')
  await pool.end()
}

main().catch((err) => {
  console.error('[db:init] Failed:', err.message)
  process.exit(1)
})
