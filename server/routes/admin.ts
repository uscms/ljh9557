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
    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM users
       WHERE ? = '' OR phone LIKE ? OR user_no LIKE ? OR real_name LIKE ?`,
      [q, like, like, like],
    )
    const [rows] = await pool.query(
      `SELECT * FROM users
       WHERE ? = '' OR phone LIKE ? OR user_no LIKE ? OR real_name LIKE ?
       ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [q, like, like, like, pageSize, (page - 1) * pageSize],
    )
    const total = Number((countRows as { total: number }[])[0].total)
    return res.json({ total, page, pageSize, users: (rows as Record<string, unknown>[]).map(publicUser) })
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
      fields.push(`${column}=?`)
    }
  }
  if (!fields.length) return res.status(400).json({ message: '没有要修改的字段' })

  try {
    const [oldRows] = await pool.query(
      'SELECT user_no, wallet, shared_quota, points, voucher FROM users WHERE id = ?',
      [targetId],
    )
    const old = (oldRows as Record<string, unknown>[])[0]
    values.push(targetId)
    await pool.query(`UPDATE users SET ${fields.join(',')}, updated_at=NOW() WHERE id=?`, values)
    if (old) {
      const assetColumns: [keyof typeof d, string, string][] = [
        ['wallet', 'wallet', '钱包'],
        ['sharedQuota', 'shared_quota', '共享额度'],
        ['points', 'points', '积分'],
        ['voucher', 'voucher', '抵用券'],
      ]
      for (const [key, column, label] of assetColumns) {
        const next = d[key]
        if (typeof next !== 'number' || Number(old[column]) === next) continue
        await pool.query(
          `INSERT INTO asset_logs (user_id, user_no, asset_type, direction, amount, balance_after, remark)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [targetId, old.user_no, column, next > Number(old[column]) ? 1 : 0,
            Math.abs(next - Number(old[column])).toFixed(2), next.toFixed(2), `管理员调整${label}`],
        )
      }
    }
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [targetId])
    const list = rows as Record<string, unknown>[]
    if (!list.length) return res.status(404).json({ message: '用户不存在' })
    await pool.query(
      'INSERT INTO admin_logs (admin_id, target_id, action, detail) VALUES (?, ?, ?, ?)',
      [req.user!.id, targetId, 'update_user', JSON.stringify(d)],
    )
    return res.json(publicUser(list[0]))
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
    const [result] = await pool.query(
      `UPDATE users SET ${column}=?, updated_at=NOW() WHERE id=?`,
      [hash, targetId],
    )
    if (!(result as { affectedRows: number }).affectedRows) return res.status(404).json({ message: '用户不存在' })
    await pool.query(
      'INSERT INTO admin_logs (admin_id, target_id, action, detail) VALUES (?, ?, ?, ?)',
      [req.user!.id, targetId, `reset_${kind}_password`, '管理员重置'],
    )
    return res.json({ message: '密码已重置' })
  } catch (err) {
    console.error('[admin reset]', err)
    return res.status(500).json({ message: '重置失败' })
  }
})

// 汇款管理列表（搜索 + 状态筛选 + 分页，列表不取凭证大图，点开详情再读）
adminRouter.get('/recharges', async (req, res) => {
  const q = String(req.query.q || '').trim()
  const statusRaw = String(req.query.status || '')
  const status = ['0', '1', '2'].includes(statusRaw) ? Number(statusRaw) : null
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20))
  const like = `%${q}%`

  const where: string[] = []
  const params: unknown[] = []
  if (q) {
    where.push('(user_no LIKE ? OR real_name LIKE ? OR phone LIKE ?)')
    params.push(like, like, like)
  }
  if (status !== null) {
    where.push('status = ?')
    params.push(status)
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : ''

  try {
    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM recharge_orders ${clause}`,
      params,
    )
    const [rows] = await pool.query(
      `SELECT id, user_id, user_no, real_name, amount, phone, status, submitted_at, processed_at
       FROM recharge_orders ${clause}
       ORDER BY submitted_at DESC, id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize],
    )
    const total = Number((countRows as { total: number }[])[0].total)
    return res.json({ total, page, pageSize, orders: rows })
  } catch (err) {
    console.error('[admin recharges]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

// 汇款单详情（含汇款凭证）
adminRouter.get('/recharges/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) return res.status(400).json({ message: '无效的汇款单号' })
  try {
    const [rows] = await pool.query('SELECT * FROM recharge_orders WHERE id = ?', [id])
    const order = (rows as Record<string, unknown>[])[0]
    if (!order) return res.status(404).json({ message: '汇款单不存在' })
    return res.json(order)
  } catch (err) {
    console.error('[admin recharge detail]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

// 处理汇款单：确认（1）或驳回（2）
adminRouter.patch('/recharges/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) return res.status(400).json({ message: '无效的汇款单号' })
  const status = Number(req.body?.status)
  if (status !== 1 && status !== 2) return res.status(400).json({ message: '无效的处理状态' })

  try {
    const [rows] = await pool.query('SELECT user_id, status FROM recharge_orders WHERE id = ?', [id])
    const order = (rows as { user_id: number; status: number }[])[0]
    if (!order) return res.status(404).json({ message: '汇款单不存在' })
    if (order.status !== 0) return res.status(409).json({ message: '该汇款单已处理' })

    await pool.query('UPDATE recharge_orders SET status = ?, processed_at = NOW() WHERE id = ?', [status, id])
    await pool.query(
      'INSERT INTO admin_logs (admin_id, target_id, action, detail) VALUES (?, ?, ?, ?)',
      [req.user!.id, order.user_id, 'handle_recharge', `汇款单 #${id} ${status === 1 ? '已确认' : '已驳回'}`],
    )
    return res.json({ message: status === 1 ? '已确认汇款' : '已驳回汇款' })
  } catch (err) {
    console.error('[admin recharge handle]', err)
    return res.status(500).json({ message: '处理失败' })
  }
})

// 转账记录（搜索 + 类型筛选 + 分页）
adminRouter.get('/transfers', async (req, res) => {
  const q = String(req.query.q || '').trim()
  const type = ['wallet', 'points'].includes(String(req.query.type)) ? String(req.query.type) : ''
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20))
  const like = `%${q}%`

  const where: string[] = []
  const params: unknown[] = []
  if (q) {
    where.push(`(t.from_user_no LIKE ? OR t.to_user_no LIKE ? OR f.phone LIKE ? OR tt.phone LIKE ?)`)
    params.push(like, like, like, like)
  }
  if (type) {
    where.push('t.type = ?')
    params.push(type)
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : ''
  const joins = `FROM transfers t
    LEFT JOIN users f ON f.id = t.from_user_id
    LEFT JOIN users tt ON tt.id = t.to_user_id`

  try {
    const [countRows] = await pool.query(`SELECT COUNT(*) AS total ${joins} ${clause}`, params)
    const [rows] = await pool.query(
      `SELECT t.*, f.phone AS from_phone, tt.phone AS to_phone
       ${joins} ${clause}
       ORDER BY t.created_at DESC, t.id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize],
    )
    const total = Number((countRows as { total: number }[])[0].total)
    return res.json({ total, page, pageSize, transfers: rows })
  } catch (err) {
    console.error('[admin transfers]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

// 管理员操作日志
adminRouter.get('/logs', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1)
  try {
    const [rows] = await pool.query(
      `SELECT l.*, u.phone AS admin_phone, t.phone AS target_phone
       FROM admin_logs l
       LEFT JOIN users u ON u.id = l.admin_id
       LEFT JOIN users t ON t.id = l.target_id
       ORDER BY l.created_at DESC LIMIT 50 OFFSET ?`,
      [(page - 1) * 50],
    )
    return res.json(rows)
  } catch (err) {
    console.error('[admin logs]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})
