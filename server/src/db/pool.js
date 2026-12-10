import mysql from 'mysql2/promise'
import dotenv from 'dotenv'

dotenv.config()

export const DB_NAME = process.env.DB_NAME || 'gpay'

const baseConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
}

/** Connection pool bound to the application database. */
export const pool = mysql.createPool({
  ...baseConfig,
  database: DB_NAME,
})

/** Create the database if it does not exist (used by the init script). */
export async function ensureDatabase() {
  const conn = await mysql.createConnection(baseConfig)
  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  )
  await conn.end()
}

export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params)
  return rows
}
