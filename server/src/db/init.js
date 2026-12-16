import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { pool, query, ensureDatabase, DB_NAME } from './pool.js'
import { hashPassword } from '../lib/auth.js'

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

/** Add columns that were introduced after the first release. */
async function hasColumn(table, column) {
  const [{ c }] = await query(
    `SELECT COUNT(*) AS c FROM information_schema.columns
      WHERE table_schema = ? AND table_name = ? AND column_name = ?`,
    [DB_NAME, table, column]
  )
  return Number(c) > 0
}

async function migrate() {
  if (!(await hasColumn('users', 'photo'))) {
    console.log('[db:init] Migrating: adding users.photo…')
    await query('ALTER TABLE users ADD COLUMN photo MEDIUMTEXT NULL')
  }

  if (!(await hasColumn('groups', 'created_by'))) {
    console.log('[db:init] Migrating: adding groups.created_by…')
    await query('ALTER TABLE `groups` ADD COLUMN created_by INT NULL')
    // Assume the earliest member of an existing group is its creator.
    await query(
      `UPDATE \`groups\` g
          SET g.created_by = (
            SELECT gm.user_id FROM group_members gm
             WHERE gm.group_id = g.id ORDER BY gm.id LIMIT 1
          )
        WHERE g.created_by IS NULL`
    )
  }

  if (!(await hasColumn('users', 'password_hash'))) {
    console.log('[db:init] Migrating: adding users.password_hash…')
    await query("ALTER TABLE users ADD COLUMN password_hash VARCHAR(255) NOT NULL DEFAULT ''")
  }

  if (!(await hasColumn('users', 'created_by'))) {
    console.log('[db:init] Migrating: adding users.created_by…')
    await query('ALTER TABLE users ADD COLUMN created_by INT NULL')
    await query('ALTER TABLE users ADD INDEX idx_users_created_by (created_by)')
  }

  if (!(await hasColumn('settlements', 'reason'))) {
    console.log('[db:init] Migrating: adding settlements.reason…')
    await query("ALTER TABLE settlements ADD COLUMN reason VARCHAR(200) NOT NULL DEFAULT ''")
  }
}

async function main() {
  const withSeed = process.argv.includes('--seed')

  console.log(`[db:init] Ensuring database "${DB_NAME}" exists…`)
  await ensureDatabase()

  console.log('[db:init] Applying schema.sql…')
  await runFile(schemaPath)

  await migrate()

  if (withSeed) {
    console.log('[db:init] Loading seed.sql (demo data)…')
    await runFile(seedPath)

    // Give every seeded demo account a password so it can be used to sign in.
    const demoPassword = process.env.DEMO_PASSWORD || 'gpay1234'
    const [{ c: withoutPassword }] = await query(
      "SELECT COUNT(*) AS c FROM users WHERE password_hash = '' OR password_hash IS NULL"
    )
    if (Number(withoutPassword)) {
      await query(
        "UPDATE users SET password_hash = ? WHERE password_hash = '' OR password_hash IS NULL",
        [hashPassword(demoPassword)]
      )
      console.log(`[db:init] Set demo password "${demoPassword}" for ${withoutPassword} user(s).`)
    }
  }

  console.log('[db:init] Done.')
  await pool.end()
}

main().catch((err) => {
  console.error('[db:init] Failed:', err.message)
  process.exit(1)
})
