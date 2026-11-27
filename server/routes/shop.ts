import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

export const shopRouter = Router()
shopRouter.use(requireAuth)

// 商品列表（只看上架）
shopRouter.get('/products', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, description, image_url, price, stock
       FROM products WHERE status = 1 ORDER BY id DESC`,
    )
    return res.json(rows)
  } catch (err) {
    console.error('[products]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

// 购物车
shopRouter.get('/cart', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.id, c.product_id, c.quantity, p.name, p.price, p.image_url, p.stock, p.status
       FROM cart_items c
       INNER JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?
       ORDER BY c.created_at DESC, c.id DESC`,
      [req.user!.id],
    )
    return res.json(rows)
  } catch (err) {
    console.error('[cart list]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

const cartSchema = z.object({
  productId: z.number().int().positive('无效的商品'),
  quantity: z.number().int().min(1, '数量至少 1').max(999, '数量过大'),
})

shopRouter.post('/cart', async (req, res) => {
  const parsed = cartSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const { productId, quantity } = parsed.data
  try {
    const [rows] = await pool.query(
      'SELECT id, name, stock, status FROM products WHERE id = ?', [productId],
    )
    const product = (rows as { id: number; name: string; stock: number; status: number }[])[0]
    if (!product || product.status !== 1) return res.status(404).json({ message: '商品不存在或已下架' })
    const [exist] = await pool.query(
      'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
      [req.user!.id, productId],
    )
    const current = (exist as { id: number; quantity: number }[])[0]
    const next = (current?.quantity || 0) + quantity
    if (next > product.stock) return res.status(400).json({ message: `库存不足，最多可购 ${product.stock} 件` })
    if (current) {
      await pool.query('UPDATE cart_items SET quantity = ?, updated_at = NOW() WHERE id = ?', [next, current.id])
    } else {
      await pool.query(
        'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
        [req.user!.id, productId, quantity],
      )
    }
    return res.json({ message: `已将「${product.name}」加入购物车` })
  } catch (err) {
    console.error('[cart add]', err)
    return res.status(500).json({ message: '加入失败' })
  }
})

shopRouter.patch('/cart/:id', async (req, res) => {
  const id = Number(req.params.id)
  const quantity = Number(req.body?.quantity)
  if (!Number.isInteger(id) || !Number.isInteger(quantity) || quantity < 1 || quantity > 999) {
    return res.status(400).json({ message: '无效的数量' })
  }
  try {
    const [rows] = await pool.query(
      `SELECT c.id, p.stock FROM cart_items c
       INNER JOIN products p ON p.id = c.product_id
       WHERE c.id = ? AND c.user_id = ?`,
      [id, req.user!.id],
    )
    const item = (rows as { id: number; stock: number }[])[0]
    if (!item) return res.status(404).json({ message: '购物车项不存在' })
    if (quantity > item.stock) return res.status(400).json({ message: `库存不足，最多可购 ${item.stock} 件` })
    await pool.query('UPDATE cart_items SET quantity = ?, updated_at = NOW() WHERE id = ?', [quantity, id])
    return res.json({ message: '数量已更新' })
  } catch (err) {
    console.error('[cart update]', err)
    return res.status(500).json({ message: '更新失败' })
  }
})

shopRouter.delete('/cart/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) return res.status(400).json({ message: '无效的购物车项' })
  await pool.query('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [id, req.user!.id])
  return res.json({ message: '已移除' })
})

// 提交订单：校验库存、写订单与明细、扣库存、清空购物车（不自动扣钱包）
shopRouter.post('/orders', async (req, res) => {
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    const [cartRows] = await conn.query(
      `SELECT c.id, c.product_id, c.quantity, p.name, p.price, p.stock, p.status
       FROM cart_items c INNER JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?`,
      [req.user!.id],
    )
    const items = cartRows as { id: number; product_id: number; quantity: number; name: string; price: number; stock: number; status: number }[]
    if (!items.length) { await conn.rollback(); return res.status(400).json({ message: '购物车是空的' }) }
    for (const item of items) {
      if (item.status !== 1) { await conn.rollback(); return res.status(400).json({ message: `「${item.name}」已下架` }) }
      if (item.quantity > item.stock) { await conn.rollback(); return res.status(400).json({ message: `「${item.name}」库存不足` }) }
    }
    const total = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0)
    const [userRows] = await conn.query('SELECT user_no FROM users WHERE id = ?', [req.user!.id])
    const user = (userRows as { user_no: string }[])[0]
    if (!user) { await conn.rollback(); return res.status(404).json({ message: '用户不存在' }) }
    const orderNo = `${Date.now()}${Math.floor(Math.random() * 9000 + 1000)}`
    const [result] = await conn.query(
      `INSERT INTO orders (order_no, user_id, user_no, total_amount, status) VALUES (?, ?, ?, ?, 0)`,
      [orderNo, req.user!.id, user.user_no, total.toFixed(2)],
    )
    const orderId = Number((result as { insertId: number }).insertId)
    for (const item of items) {
      await conn.query(
        `INSERT INTO order_items (order_id, product_id, product_name, price, quantity) VALUES (?, ?, ?, ?, ?)`,
        [orderId, item.product_id, item.name, item.price, item.quantity],
      )
      await conn.query('UPDATE products SET stock = stock - ?, updated_at = NOW() WHERE id = ?', [item.quantity, item.product_id])
    }
    await conn.query('DELETE FROM cart_items WHERE user_id = ?', [req.user!.id])
    await conn.commit()
    return res.json({ message: '订单已提交', id: orderId, orderNo })
  } catch (err) {
    await conn.rollback()
    console.error('[order submit]', err)
    return res.status(500).json({ message: '下单失败' })
  } finally {
    conn.release()
  }
})

// 我的订单
shopRouter.get('/orders', async (req, res) => {
  const statusRaw = String(req.query.status || '')
  const status = /^[0-4]$/.test(statusRaw) ? Number(statusRaw) : null
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20))
  const where = status === null ? '' : 'AND status = ?'
  const params = status === null ? [] : [status]
  try {
    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM orders WHERE user_id = ? ${where}`,
      [req.user!.id, ...params],
    )
    const [rows] = await pool.query(
      `SELECT id, order_no, total_amount, status, remark, created_at, updated_at
       FROM orders WHERE user_id = ? ${where}
       ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [req.user!.id, ...params, pageSize, (page - 1) * pageSize],
    )
    return res.json({
      total: Number((countRows as { total: number }[])[0].total),
      orders: rows,
    })
  } catch (err) {
    console.error('[orders]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

shopRouter.get('/orders/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) return res.status(400).json({ message: '无效的订单编号' })
  try {
    const [rows] = await pool.query(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?', [id, req.user!.id],
    )
    const order = (rows as Record<string, unknown>[])[0]
    if (!order) return res.status(404).json({ message: '订单不存在' })
    const [items] = await pool.query(
      'SELECT product_name, price, quantity FROM order_items WHERE order_id = ?', [id],
    )
    return res.json({ ...order, items })
  } catch (err) {
    console.error('[order detail]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})
