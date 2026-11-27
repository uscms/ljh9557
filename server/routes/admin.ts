import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { pool } from '../db.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'

export const adminRouter = Router()
adminRouter.use(requireAuth, requireAdmin)

function publicUser(row: Record<string, unknown>) {
  const { password_hash, secondary_hash, ...rest } = row
  return rest
}

// 用户列表（搜索 + 分页）
adminRouter.get('/users', async (req, res) => {
  const q = String(req.query.q || '').trim()
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20))
  const like = `%${q}%`

  try {
    const count = await pool.query(
      `SELECT COUNT(*)::int AS total FROM users
       WHERE $1 = '' OR phone LIKE $2 OR user_no LIKE $2 OR real_name LIKE $2`,
      [q, like],
    )
    const { rows } = await pool.query(
      `SELECT * FROM users
       WHERE $1 = '' OR phone LIKE $2 OR user_no LIKE $2 OR real_name LIKE $2
       ORDER BY created_at DESC LIMIT $3 OFFSET $4`,
      [q, like, pageSize, (page - 1) * pageSize],
    )
    return res.json({ total: count.rows[0].total, page, pageSize, users: rows.map(publicUser) })
  } catch (err) {
    console.error('[admin list]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

// 管理员修改用户资料（含数值字段）
const updateSchema = z.object({
  phone: z.string().regex(/^1\d{10}$/).optional(),
  province: z.string().optional(),
  city: z.string().optional(),
  county: z.string().optional(),
  bankName: z.string().nullable().optional(),
  realName: z.string().nullable().optional(),
  bankAccount: z.string().nullable().optional(),
  qrCodeUrl: z.string().nullable().optional(),
  wallet: z.number().optional(),
  sharedQuota: z.number().optional(),
  points: z.number().optional(),
  voucher: z.number().optional(),
  status: z.number().int().min(0).max(1).optional(),
})

adminRouter.patch('/users/:id', async (req, res) => {
  const targetId = Number(req.params.id)
  if (!Number.isInteger(targetId)) return res.status(400).json({ message: '无效的用户编号' })
  const parsed = updateSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const d = parsed.data

  const fields: string[] = []
  const values: unknown[] = []
  const map: Record<string, string> = {
    phone: 'phone', province: 'province', city: 'city', county: 'county',
    bankName: 'bank_name', realName: 'real_name', bankAccount: 'bank_account',
    qrCodeUrl: 'qr_code_url', wallet: 'wallet', sharedQuota: 'shared_quota',
    points: 'points', voucher: 'voucher', status: 'status',
  }
  for (const [key, column] of Object.entries(map)) {
    if (d[key as keyof typeof d] !== undefined) {
      values.push(d[key as keyof typeof d])
      fields.push(`${column}=$${values.length}`)
    }
  }
  if (!fields.length) return res.status(400).json({ message: '没有要修改的字段' })

  try {
    values.push(targetId)
    const { rows } = await pool.query(
      `UPDATE users SET ${fields.join(',')}, updated_at=NOW() WHERE id=$${values.length} RETURNING *`,
      values,
    )
    if (!rows.length) return res.status(404).json({ message: '用户不存在' })
    await pool.query(
      'INSERT INTO admin_logs (admin_id, target_id, action, detail) VALUES ($1,$2,$3,$4)',
      [req.user!.id, targetId, 'update_user', JSON.stringify(d)],
    )
    return res.json(publicUser(rows[0]))
  } catch (err) {
    console.error('[admin update]', err)
    return res.status(500).json({ message: '保存失败' })
  }
})

// 管理员重置用户密码（一级/二级）
adminRouter.post('/users/:id/reset-password', async (req, res) => {
  const targetId = Number(req.params.id)
  const kind = req.body?.kind === 'secondary' ? 'secondary' : 'primary'
  const newPassword = String(req.body?.password || '')
  if (newPassword.length < 6) return res.status(400).json({ message: '新密码至少 6 位' })

  try {
    const hash = await bcrypt.hash(newPassword, 10)
    const column = kind === 'secondary' ? 'secondary_hash' : 'password_hash'
    const { rows } = await pool.query(
      `UPDATE users SET ${column}=$1, updated_at=NOW() WHERE id=$2 RETURNING id`,
      [hash, targetId],
    )
    if (!rows.length) return res.status(404).json({ message: '用户不存在' })
    await pool.query(
      'INSERT INTO admin_logs (admin_id, target_id, action, detail) VALUES ($1,$2,$3,$4)',
      [req.user!.id, targetId, `reset_${kind}_password`, '管理员重置'],
    )
    return res.json({ message: '密码已重置' })
  } catch (err) {
    console.error('[admin reset]', err)
    return res.status(500).json({ message: '重置失败' })
  }
})

// 管理员操作日志
adminRouter.get('/logs', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1)
  try {
    const { rows } = await pool.query(
      `SELECT l.*, u.phone AS admin_phone, t.phone AS target_phone
       FROM admin_logs l
       LEFT JOIN users u ON u.id = l.admin_id
       LEFT JOIN users t ON t.id = l.target_id
       ORDER BY l.created_at DESC LIMIT 50 OFFSET $1`,
      [(page - 1) * 50],
    )
    return res.json(rows)
  } catch (err) {
    console.error('[admin logs]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})
