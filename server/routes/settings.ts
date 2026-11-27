import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'

export const settingsRouter = Router()

// 公开读取会员协议（注册页未登录也要能看）
settingsRouter.get('/agreement', async (_req, res) => {
  const [rows] = await pool.query(
    'SELECT setting_value FROM app_settings WHERE setting_key = ?',
    ['agreement'],
  )
  const list = rows as { setting_value: string }[]
  return res.json({ content: list[0]?.setting_value || '' })
})

// 公开读取充值展示信息（未登录会员进入充值页前也要判断开关）
settingsRouter.get('/recharge', async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT setting_key, setting_value FROM app_settings
     WHERE setting_key IN ('wallet_enabled', 'recharge_bank_name', 'recharge_bank_account', 'recharge_qr_code')`,
  )
  const map = new Map((rows as { setting_key: string; setting_value: string }[]).map(r => [r.setting_key, r.setting_value]))
  return res.json({
    walletEnabled: map.get('wallet_enabled') !== '0',
    bankName: map.get('recharge_bank_name') || '',
    bankAccount: map.get('recharge_bank_account') || '',
    qrCode: map.get('recharge_qr_code') || '',
  })
})

settingsRouter.use(requireAuth, requireAdmin)

// 管理员保存充值展示信息与钱包开关
settingsRouter.put('/recharge', async (req, res) => {
  const parsed = z.object({
    walletEnabled: z.boolean(),
    bankName: z.string().trim().max(128, '收款银行名称过长'),
    bankAccount: z.string().trim().max(64, '收款账号过长'),
    qrCode: z.string().max(60000, '收款码图片过大'),
  }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const d = parsed.data
  const values: [string, string][] = [
    ['wallet_enabled', d.walletEnabled ? '1' : '0'],
    ['recharge_bank_name', d.bankName],
    ['recharge_bank_account', d.bankAccount],
    ['recharge_qr_code', d.qrCode],
  ]
  try {
    for (const [key, value] of values) {
      await pool.query(
        `INSERT INTO app_settings (setting_key, setting_value, updated_at) VALUES (?, ?, NOW())
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = NOW()`,
        [key, value],
      )
    }
    return res.json({ message: '充值设置已保存' })
  } catch (err) {
    console.error('[settings recharge]', err)
    return res.status(500).json({ message: '保存失败' })
  }
})

// 管理员保存会员协议
settingsRouter.put('/agreement', async (req, res) => {
  const parsed = z.object({
    content: z.string().max(100000, '协议内容过长'),
  }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })

  await pool.query(
    `UPDATE app_settings SET setting_value = ?, updated_at = NOW() WHERE setting_key = 'agreement'`,
    [parsed.data.content],
  )
  return res.json({ message: '协议已保存' })
})
