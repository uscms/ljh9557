import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

export const userRouter = Router()
userRouter.use(requireAuth)

function publicUser(row: Record<string, unknown>) {
  const { password_hash, secondary_hash, ...rest } = row
  return rest
}

// 当前用户
userRouter.get('/me', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [req.user!.id])
  if (!rows.length) return res.status(404).json({ message: '用户不存在' })
  return res.json(publicUser(rows[0]))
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
    const { rows } = await pool.query('SELECT secondary_hash FROM users WHERE id = $1', [req.user!.id])
    if (!rows.length) return res.status(404).json({ message: '用户不存在' })
    const ok = await bcrypt.compare(secondaryPassword, rows[0].secondary_hash)
    if (!ok) return res.status(403).json({ message: '二级密码错误' })

    const dup = await pool.query('SELECT id FROM users WHERE phone = $1 AND id <> $2', [phone, req.user!.id])
    if (dup.rowCount) return res.status(409).json({ message: '该手机号已被占用' })

    const updated = await pool.query(
      `UPDATE users SET phone=$1, province=$2, city=$3, county=$4,
         bank_name=$5, real_name=$6, bank_account=$7, qr_code_url=$8, updated_at=NOW()
       WHERE id=$9 RETURNING *`,
      [phone, province, city, county, bankName || null, realName || null, bankAccount || null, qrCodeUrl || null, req.user!.id],
    )
    return res.json(publicUser(updated.rows[0]))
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
    const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [req.user!.id])
    if (!rows.length) return res.status(404).json({ message: '用户不存在' })
    if (!(await bcrypt.compare(secondaryPassword, rows[0].secondary_hash))) {
      return res.status(403).json({ message: '二级密码错误' })
    }
    if (oldPassword && !(await bcrypt.compare(oldPassword, rows[0].password_hash))) {
      return res.status(403).json({ message: '原一级密码错误' })
    }
    const hash = await bcrypt.hash(newPassword, 10)
    await pool.query('UPDATE users SET password_hash=$1, updated_at=NOW() WHERE id=$2', [hash, req.user!.id])
    return res.json({ message: '一级密码已修改' })
  } catch (err) {
    console.error('[password]', err)
    return res.status(500).json({ message: '修改失败' })
  }
})
