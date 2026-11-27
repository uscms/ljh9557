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

  // MySQL 5.5 + mysql2 读取 MEDIUMTEXT 极慢，统一用 TEXT；图片在前端压缩到 48KB 以内
  const [cols] = await pool.query(
    `SELECT DATA_TYPE FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'qr_code_url'`,
  )
  const col = (cols as { DATA_TYPE: string }[])[0]
  if (col && col.DATA_TYPE.toLowerCase() !== 'text') {
    await pool.query('ALTER TABLE users MODIFY COLUMN qr_code_url TEXT')
    console.log('[db] qr_code_url 已改回 TEXT')
  }

  // MySQL 5.5 + mysql2 读取 MEDIUMTEXT 极慢，app_settings 同样统一用 TEXT
  const [settingCols] = await pool.query(
    `SELECT DATA_TYPE FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'app_settings' AND COLUMN_NAME = 'setting_value'`,
  )
  const settingCol = (settingCols as { DATA_TYPE: string }[])[0]
  if (settingCol && settingCol.DATA_TYPE.toLowerCase() !== 'text') {
    await pool.query('ALTER TABLE app_settings MODIFY COLUMN setting_value TEXT')
    console.log('[db] app_settings.setting_value 已改回 TEXT')
  }

  // 旧库升级：注册协议同意时间
  const [agreedCols] = await pool.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'agreed_at'`,
  )
  if (!(agreedCols as unknown[]).length) {
    await pool.query('ALTER TABLE users ADD COLUMN agreed_at DATETIME NULL DEFAULT NULL')
    console.log('[db] users.agreed_at 已添加')
  }

  // 默认会员协议（管理员可在后台覆盖）
  const defaultAgreement = [
    '一、服务说明',
    '本系统提供会员注册、资料管理与相关会员服务。注册时应填写真实、准确、完整的信息。',
    '',
    '二、账号安全',
    '请妥善保管一级密码与二级密码。因账号信息泄露、转借他人造成的后果由用户自行承担。',
    '',
    '三、信息使用',
    '用户同意本系统在业务范围内使用其手机号、所在地区及收款信息，用于会员身份核验与服务通知。',
    '',
    '四、协议更新',
    '本系统可根据业务需要更新本协议，更新后在管理后台公布即生效。继续使用本系统视为接受更新后的协议。',
  ].join('\n')
  const defaultSettings: [string, string][] = [
    ['agreement', defaultAgreement],
    ['wallet_enabled', '1'],
    ['recharge_bank_name', ''],
    ['recharge_bank_account', ''],
    ['recharge_qr_code', ''],
  ]
  for (const [key, value] of defaultSettings) {
    await pool.query(
      `INSERT INTO app_settings (setting_key, setting_value, updated_at)
       VALUES (?, ?, NOW())
       ON DUPLICATE KEY UPDATE setting_key = setting_key`,
      [key, value],
    )
  }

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
