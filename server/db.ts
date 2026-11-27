import pg from 'pg'
import dotenv from 'dotenv'

dotenv.config()

const { Pool } = pg

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
})

pool.on('error', (err) => {
  console.error('[db] 连接池错误:', err.message)
})

export const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-please-change'
export const API_PORT = Number(process.env.API_PORT || 3001)
