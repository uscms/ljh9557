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

settingsRouter.use(requireAuth, requireAdmin)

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
