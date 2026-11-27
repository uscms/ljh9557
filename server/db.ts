import mysql from 'mysql2/promise'
import dotenv from 'dotenv'

dotenv.config()

const url = new URL(process.env.DATABASE_URL || 'mysql://root:root@localhost:3306/ljh9557')

export const pool = mysql.createPool({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: decodeURIComponent(url.pathname.slice(1)),
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  multipleStatements: true,
})

export const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-please-change'
export const API_PORT = Number(process.env.API_PORT || 3001)
