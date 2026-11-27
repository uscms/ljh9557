import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

export const userRouter = Router()
userRouter.use(requireAuth)

type UserRow = Record<string, unknown> & { secondary_hash: string; password_hash: string }

function publicUser(row: Record<string, unknown>) {
  const { password_hash, secondary_hash, ...rest } = row
  return rest
}

// 当前用户
userRouter.get('/me', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user!.id])
  const list = rows as UserRow[]
  if (!list.length) return res.status(404).json({ message: '用户不存在' })
  return res.json(publicUser(list[0]))
})

// 会员资产收支明细
userRouter.get('/asset-logs', async (req, res) => {
  const type = String(req.query.type || 'wallet')
  if (!['wallet', 'shared_quota', 'points', 'voucher'].includes(type)) {
    return res.status(400).json({ message: '无效的资产类型' })
  }
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20))

  try {
    const [countRows] = await pool.query(
      'SELECT COUNT(*) AS total FROM asset_logs WHERE user_id = ? AND asset_type = ?',
      [req.user!.id, type],
    )
    const [rows] = await pool.query(
      `SELECT id, asset_type, direction, amount, balance_after, remark, created_at
       FROM asset_logs WHERE user_id = ? AND asset_type = ?
       ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [req.user!.id, type, pageSize, (page - 1) * pageSize],
    )
    const total = Number((countRows as { total: number }[])[0].total)
    return res.json({ total, page, pageSize, logs: rows })
  } catch (err) {
    console.error('[asset logs]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

const profileSchema = z.object({
  phone: z.string().regex(/^1\d{10}$/, '手机号格式不正确'),
  province: z.string().trim().min(1, '请填写省份'),
  city: z.string().trim().min(1, '请填写城市'),
  county: z.string().trim().min(1, '请填写县/区'),
  bankName: z.string().trim().optional().nullable(),
  realName: z.string().trim().optional().nullable(),
  bankAccount: z.string().trim().optional().nullable(),
  qrCodeUrl: z.string().trim().optional().nullable(),
  secondaryPassword: z.string().min(1, '请填写二级密码确认修改'),
})

// 修改资料（二级密码校验）
userRouter.patch('/me', async (req, res) => {
  const parsed = profileSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const { phone, province, city, county, bankName, realName, bankAccount, qrCodeUrl, secondaryPassword } = parsed.data

  try {
    const [rows] = await pool.query('SELECT secondary_hash FROM users WHERE id = ?', [req.user!.id])
    const list = rows as UserRow[]
    if (!list.length) return res.status(404).json({ message: '用户不存在' })
    const ok = await bcrypt.compare(secondaryPassword, list[0].secondary_hash)
    if (!ok) return res.status(403).json({ message: '二级密码错误' })

    const [dup] = await pool.query('SELECT id FROM users WHERE phone = ? AND id <> ?', [phone, req.user!.id])
    if ((dup as unknown[]).length) return res.status(409).json({ message: '该手机号已被占用' })

    await pool.query(
      `UPDATE users SET phone=?, province=?, city=?, county=?,
         bank_name=?, real_name=?, bank_account=?, qr_code_url=?, updated_at=NOW()
       WHERE id=?`,
      [phone, province, city, county, bankName || null, realName || null, bankAccount || null, qrCodeUrl || null, req.user!.id],
    )
    const [updated] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user!.id])
    return res.json(publicUser((updated as UserRow[])[0]))
  } catch (err) {
    console.error('[profile]', err)
    return res.status(500).json({ message: '保存失败' })
  }
})

// 修改密码（需二级密码）
userRouter.patch('/me/password', async (req, res) => {
  const oldPassword = String(req.body?.oldPassword || '')
  const newPassword = String(req.body?.newPassword || '')
  const secondaryPassword = String(req.body?.secondaryPassword || '')
  if (newPassword.length < 6) return res.status(400).json({ message: '新密码至少 6 位' })

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user!.id])
    const list = rows as UserRow[]
    if (!list.length) return res.status(404).json({ message: '用户不存在' })
    if (!(await bcrypt.compare(secondaryPassword, list[0].secondary_hash))) {
      return res.status(403).json({ message: '二级密码错误' })
    }
    if (oldPassword && !(await bcrypt.compare(oldPassword, list[0].password_hash))) {
      return res.status(403).json({ message: '原一级密码错误' })
    }
    const hash = await bcrypt.hash(newPassword, 10)
    await pool.query('UPDATE users SET password_hash=?, updated_at=NOW() WHERE id=?', [hash, req.user!.id])
    return res.json({ message: '一级密码已修改' })
  } catch (err) {
    console.error('[password]', err)
    return res.status(500).json({ message: '修改失败' })
  }
})
