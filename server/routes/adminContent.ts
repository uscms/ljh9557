import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db.js'
import { requireAuth, requireAdmin } from '../middleware/auth.js'

export const adminContentRouter = Router()
adminContentRouter.use(requireAuth, requireAdmin)

function log(adminId: number, action: string, detail: string) {
  return pool.query(
    'INSERT INTO admin_logs (admin_id, action, detail) VALUES (?, ?, ?)',
    [adminId, action, detail],
  )
}

function parseId(value: string, label: string): number {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw new Error(`无效的${label}`)
  return id
}

// ---------- 公告 ----------
adminContentRouter.get('/announcements', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, title, content, status, created_at, updated_at FROM announcements ORDER BY created_at DESC, id DESC LIMIT 200',
    )
    return res.json(rows)
  } catch (err) {
    console.error('[admin announcements]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

const noticeSchema = z.object({
  title: z.string().trim().min(1, '请填写标题').max(128, '标题过长'),
  content: z.string().min(1, '请填写内容').max(60000, '内容过长'),
  status: z.number().int().min(0).max(1).optional().default(1),
})

adminContentRouter.post('/announcements', async (req, res) => {
  const parsed = noticeSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const d = parsed.data
  try {
    await pool.query(
      'INSERT INTO announcements (title, content, status) VALUES (?, ?, ?)',
      [d.title, d.content, d.status],
    )
    await log(req.user!.id, 'create_announcement', d.title)
    return res.json({ message: '公告已发布' })
  } catch (err) {
    console.error('[admin announcement create]', err)
    return res.status(500).json({ message: '保存失败' })
  }
})

adminContentRouter.put('/announcements/:id', async (req, res) => {
  const parsed = noticeSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  let id: number
  try { id = parseId(req.params.id, '公告编号') } catch (e) { return res.status(400).json({ message: (e as Error).message }) }
  const d = parsed.data
  try {
    const [result] = await pool.query(
      'UPDATE announcements SET title=?, content=?, status=?, updated_at=NOW() WHERE id=?',
      [d.title, d.content, d.status, id],
    )
    if (!(result as { affectedRows: number }).affectedRows) return res.status(404).json({ message: '公告不存在' })
    await log(req.user!.id, 'update_announcement', `公告 #${id}`)
    return res.json({ message: '公告已保存' })
  } catch (err) {
    console.error('[admin announcement update]', err)
    return res.status(500).json({ message: '保存失败' })
  }
})

adminContentRouter.delete('/announcements/:id', async (req, res) => {
  let id: number
  try { id = parseId(req.params.id, '公告编号') } catch (e) { return res.status(400).json({ message: (e as Error).message }) }
  await pool.query('DELETE FROM announcements WHERE id = ?', [id])
  await log(req.user!.id, 'delete_announcement', `公告 #${id}`)
  return res.json({ message: '公告已删除' })
})

// ---------- 系统消息 ----------
adminContentRouter.get('/messages', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, title, content, status, created_at, updated_at FROM system_messages ORDER BY created_at DESC, id DESC LIMIT 200',
    )
    const [countRows] = await pool.query('SELECT COUNT(*) AS total FROM message_reads')
    return res.json({ messages: rows, readCount: Number((countRows as { total: number }[])[0].total) })
  } catch (err) {
    console.error('[admin messages]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

adminContentRouter.post('/messages', async (req, res) => {
  const parsed = noticeSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const d = parsed.data
  try {
    await pool.query(
      'INSERT INTO system_messages (title, content, status) VALUES (?, ?, ?)',
      [d.title, d.content, d.status],
    )
    await log(req.user!.id, 'create_message', d.title)
    return res.json({ message: '系统消息已发布' })
  } catch (err) {
    console.error('[admin message create]', err)
    return res.status(500).json({ message: '保存失败' })
  }
})

adminContentRouter.put('/messages/:id', async (req, res) => {
  const parsed = noticeSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  let id: number
  try { id = parseId(req.params.id, '消息编号') } catch (e) { return res.status(400).json({ message: (e as Error).message }) }
  const d = parsed.data
  try {
    const [result] = await pool.query(
      'UPDATE system_messages SET title=?, content=?, status=?, updated_at=NOW() WHERE id=?',
      [d.title, d.content, d.status, id],
    )
    if (!(result as { affectedRows: number }).affectedRows) return res.status(404).json({ message: '消息不存在' })
    await log(req.user!.id, 'update_message', `消息 #${id}`)
    return res.json({ message: '系统消息已保存' })
  } catch (err) {
    console.error('[admin message update]', err)
    return res.status(500).json({ message: '保存失败' })
  }
})

adminContentRouter.delete('/messages/:id', async (req, res) => {
  let id: number
  try { id = parseId(req.params.id, '消息编号') } catch (e) { return res.status(400).json({ message: (e as Error).message }) }
  await pool.query('DELETE FROM system_messages WHERE id = ?', [id])
  await pool.query('DELETE FROM message_reads WHERE message_id = ?', [id])
  await log(req.user!.id, 'delete_message', `消息 #${id}`)
  return res.json({ message: '系统消息已删除' })
})

// ---------- 留言反馈 ----------
adminContentRouter.get('/feedbacks', async (req, res) => {
  const q = String(req.query.q || '').trim()
  const statusRaw = String(req.query.status || '')
  const status = /^[01]$/.test(statusRaw) ? Number(statusRaw) : null
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20))
  const where: string[] = []
  const params: unknown[] = []
  if (q) { where.push('(user_no LIKE ? OR phone LIKE ?)'); params.push(`%${q}%`, `%${q}%`) }
  if (status !== null) { where.push('status = ?'); params.push(status) }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : ''
  try {
    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM feedbacks ${clause}`, params)
    const [rows] = await pool.query(
      `SELECT id, user_id, user_no, phone, content, reply, status, created_at, replied_at
       FROM feedbacks ${clause} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize],
    )
    return res.json({ total: Number((countRows as { total: number }[])[0].total), feedbacks: rows })
  } catch (err) {
    console.error('[admin feedbacks]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

adminContentRouter.patch('/feedbacks/:id', async (req, res) => {
  let id: number
  try { id = parseId(req.params.id, '留言编号') } catch (e) { return res.status(400).json({ message: (e as Error).message }) }
  const reply = String(req.body?.reply || '').trim()
  if (!reply) return res.status(400).json({ message: '请填写回复内容' })
  try {
    await pool.query(
      `UPDATE feedbacks SET reply = ?, status = 1, replied_at = NOW() WHERE id = ?`,
      [reply, id],
    )
    await log(req.user!.id, 'reply_feedback', `留言 #${id}`)
    return res.json({ message: '回复已保存' })
  } catch (err) {
    console.error('[admin feedback reply]', err)
    return res.status(500).json({ message: '保存失败' })
  }
})

// ---------- 店铺申请 ----------
adminContentRouter.get('/shop-applications', async (req, res) => {
  const q = String(req.query.q || '').trim()
  const statusRaw = String(req.query.status || '')
  const status = /^[012]$/.test(statusRaw) ? Number(statusRaw) : null
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20))
  const where: string[] = []
  const params: unknown[] = []
  if (q) { where.push('(user_no LIKE ? OR phone LIKE ? OR shop_name LIKE ? OR real_name LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`) }
  if (status !== null) { where.push('status = ?'); params.push(status) }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : ''
  try {
    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM shop_applications ${clause}`, params)
    const [rows] = await pool.query(
      `SELECT * FROM shop_applications ${clause} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize],
    )
    return res.json({ total: Number((countRows as { total: number }[])[0].total), applications: rows })
  } catch (err) {
    console.error('[admin shop applications]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

adminContentRouter.patch('/shop-applications/:id', async (req, res) => {
  let id: number
  try { id = parseId(req.params.id, '申请编号') } catch (e) { return res.status(400).json({ message: (e as Error).message }) }
  const status = Number(req.body?.status)
  if (status !== 1 && status !== 2) return res.status(400).json({ message: '请通过或驳回' })
  const remark = String(req.body?.remark || '').trim().slice(0, 256)
  try {
    const [rows] = await pool.query('SELECT status FROM shop_applications WHERE id = ?', [id])
    const app = (rows as { status: number }[])[0]
    if (!app) return res.status(404).json({ message: '申请不存在' })
    if (app.status !== 0) return res.status(409).json({ message: '该申请已处理' })
    await pool.query(
      'UPDATE shop_applications SET status = ?, remark = ?, reviewed_at = NOW() WHERE id = ?',
      [status, remark, id],
    )
    await log(req.user!.id, 'review_shop_application', `申请 #${id} ${status === 1 ? '通过' : '驳回'}`)
    return res.json({ message: status === 1 ? '已通过申请' : '已驳回申请' })
  } catch (err) {
    console.error('[admin shop review]', err)
    return res.status(500).json({ message: '处理失败' })
  }
})

// ---------- 商品 ----------
adminContentRouter.get('/products', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, image_url, price, stock, status, created_at
       FROM products ORDER BY id DESC LIMIT 200`,
    )
    return res.json(rows)
  } catch (err) {
    console.error('[admin products]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

const productSchema = z.object({
  name: z.string().trim().min(1, '请填写商品名称').max(128, '商品名称过长'),
  description: z.string().max(20000, '商品描述过长').optional().nullable(),
  imageUrl: z.string().max(60000, '商品图片过大').optional().nullable(),
  price: z.number().min(0, '价格不能为负').max(99999999, '价格过大'),
  stock: z.number().int().min(0, '库存不能为负').max(999999, '库存过大'),
  status: z.number().int().min(0).max(1).optional().default(1),
})

adminContentRouter.post('/products', async (req, res) => {
  const parsed = productSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const d = parsed.data
  try {
    await pool.query(
      `INSERT INTO products (name, description, image_url, price, stock, status) VALUES (?, ?, ?, ?, ?, ?)`,
      [d.name, d.description || null, d.imageUrl || null, d.price.toFixed(2), d.stock, d.status],
    )
    await log(req.user!.id, 'create_product', d.name)
    return res.json({ message: '商品已创建' })
  } catch (err) {
    console.error('[admin product create]', err)
    return res.status(500).json({ message: '保存失败' })
  }
})

adminContentRouter.put('/products/:id', async (req, res) => {
  const parsed = productSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  let id: number
  try { id = parseId(req.params.id, '商品编号') } catch (e) { return res.status(400).json({ message: (e as Error).message }) }
  const d = parsed.data
  try {
    const [result] = await pool.query(
      `UPDATE products SET name=?, description=?, image_url=?, price=?, stock=?, status=?, updated_at=NOW() WHERE id=?`,
      [d.name, d.description || null, d.imageUrl || null, d.price.toFixed(2), d.stock, d.status, id],
    )
    if (!(result as { affectedRows: number }).affectedRows) return res.status(404).json({ message: '商品不存在' })
    await log(req.user!.id, 'update_product', `商品 #${id}`)
    return res.json({ message: '商品已保存' })
  } catch (err) {
    console.error('[admin product update]', err)
    return res.status(500).json({ message: '保存失败' })
  }
})

adminContentRouter.delete('/products/:id', async (req, res) => {
  let id: number
  try { id = parseId(req.params.id, '商品编号') } catch (e) { return res.status(400).json({ message: (e as Error).message }) }
  await pool.query('DELETE FROM cart_items WHERE product_id = ?', [id])
  await pool.query('DELETE FROM products WHERE id = ?', [id])
  await log(req.user!.id, 'delete_product', `商品 #${id}`)
  return res.json({ message: '商品已删除' })
})

// ---------- 订单 ----------
adminContentRouter.get('/orders', async (req, res) => {
  const q = String(req.query.q || '').trim()
  const statusRaw = String(req.query.status || '')
  const status = /^[0-4]$/.test(statusRaw) ? Number(statusRaw) : null
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20))
  const where: string[] = []
  const params: unknown[] = []
  if (q) { where.push('(order_no LIKE ? OR user_no LIKE ?)'); params.push(`%${q}%`, `%${q}%`) }
  if (status !== null) { where.push('status = ?'); params.push(status) }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : ''
  try {
    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM orders ${clause}`, params)
    const [rows] = await pool.query(
      `SELECT * FROM orders ${clause} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, (page - 1) * pageSize],
    )
    return res.json({ total: Number((countRows as { total: number }[])[0].total), orders: rows })
  } catch (err) {
    console.error('[admin orders]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

adminContentRouter.get('/orders/:id', async (req, res) => {
  let id: number
  try { id = parseId(req.params.id, '订单编号') } catch (e) { return res.status(400).json({ message: (e as Error).message }) }
  try {
    const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id])
    const order = (rows as Record<string, unknown>[])[0]
    if (!order) return res.status(404).json({ message: '订单不存在' })
    const [items] = await pool.query('SELECT product_name, price, quantity FROM order_items WHERE order_id = ?', [id])
    return res.json({ ...order, items })
  } catch (err) {
    console.error('[admin order detail]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

adminContentRouter.patch('/orders/:id', async (req, res) => {
  let id: number
  try { id = parseId(req.params.id, '订单编号') } catch (e) { return res.status(400).json({ message: (e as Error).message }) }
  const status = Number(req.body?.status)
  if (!/^[0-4]$/.test(String(status))) return res.status(400).json({ message: '无效的订单状态' })
  const remark = String(req.body?.remark || '').trim().slice(0, 256)
  try {
    const [result] = await pool.query(
      'UPDATE orders SET status = ?, remark = ?, updated_at = NOW() WHERE id = ?',
      [status, remark, id],
    )
    if (!(result as { affectedRows: number }).affectedRows) return res.status(404).json({ message: '订单不存在' })
    await log(req.user!.id, 'update_order', `订单 #${id} 状态 ${status}`)
    return res.json({ message: '订单状态已更新' })
  } catch (err) {
    console.error('[admin order update]', err)
    return res.status(500).json({ message: '保存失败' })
  }
})
