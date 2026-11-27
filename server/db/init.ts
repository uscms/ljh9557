import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import bcrypt from 'bcryptjs'
import { pool } from '../db.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

async function main() {
  const schema = readFileSync(resolve(__dirname, '../schema.sql'), 'utf-8')
  await pool.query(schema)
  console.log('[db] 表结构已就绪')

  const adminPhone = process.env.ADMIN_PHONE || '13800000000'
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123456'
  const [exists] = await pool.query('SELECT id FROM users WHERE phone = ?', [adminPhone])
  if ((exists as unknown[]).length === 0) {
    const hash = await bcrypt.hash(adminPassword, 10)
    await pool.query(
      `INSERT INTO users (user_no, phone, password_hash, secondary_hash, role)
       VALUES (?, ?, ?, ?, 'admin')`,
      ['ADMIN001', adminPhone, hash, hash],
    )
    console.log(`[db] 初始管理员已创建：${adminPhone} / ${adminPassword}`)
  } else {
    console.log('[db] 管理员已存在，跳过创建')
  }
  await pool.end()
}

main().catch((err) => {
  console.error('[db] 初始化失败:', err.message)
  process.exit(1)
})
