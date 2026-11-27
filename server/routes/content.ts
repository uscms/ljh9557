import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

export const contentRouter = Router()
contentRouter.use(requireAuth)

// 公告列表（会员端只看已发布）
contentRouter.get('/announcements', async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50))
  try {
    const [rows] = await pool.query(
      `SELECT id, title, created_at FROM announcements
       WHERE status = 1 ORDER BY created_at DESC, id DESC LIMIT ?`,
      [limit],
    )
    return res.json(rows)
  } catch (err) {
    console.error('[announcements]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

contentRouter.get('/announcements/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) return res.status(400).json({ message: '无效的公告编号' })
  try {
    const [rows] = await pool.query(
      'SELECT id, title, content, created_at FROM announcements WHERE id = ? AND status = 1',
      [id],
    )
    const item = (rows as Record<string, unknown>[])[0]
    if (!item) return res.status(404).json({ message: '公告不存在或已下架' })
    return res.json(item)
  } catch (err) {
    console.error('[announcement detail]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

// 系统消息列表（带当前会员已读标记）
contentRouter.get('/messages', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20))
  try {
    const [countRows] = await pool.query(
      'SELECT COUNT(*) AS total FROM system_messages WHERE status = 1',
    )
    const [rows] = await pool.query(
      `SELECT m.id, m.title, m.created_at,
              CASE WHEN r.id IS NULL THEN 0 ELSE 1 END AS is_read
       FROM system_messages m
       LEFT JOIN message_reads r ON r.message_id = m.id AND r.user_id = ?
       WHERE m.status = 1
       ORDER BY m.created_at DESC, m.id DESC LIMIT ? OFFSET ?`,
      [req.user!.id, pageSize, (page - 1) * pageSize],
    )
    const [unreadRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM system_messages m
       WHERE m.status = 1
         AND NOT EXISTS (SELECT 1 FROM message_reads r WHERE r.message_id = m.id AND r.user_id = ?)`,
      [req.user!.id],
    )
    return res.json({
      total: Number((countRows as { total: number }[])[0].total),
      unread: Number((unreadRows as { total: number }[])[0].total),
      messages: rows,
    })
  } catch (err) {
    console.error('[messages]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

contentRouter.get('/messages/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id)) return res.status(400).json({ message: '无效的消息编号' })
  try {
    const [rows] = await pool.query(
      'SELECT id, title, content, created_at FROM system_messages WHERE id = ? AND status = 1',
      [id],
    )
    const item = (rows as Record<string, unknown>[])[0]
    if (!item) return res.status(404).json({ message: '消息不存在或已下架' })
    await pool.query(
      `INSERT IGNORE INTO message_reads (user_id, message_id) VALUES (?, ?)`,
      [req.user!.id, id],
    )
    return res.json(item)
  } catch (err) {
    console.error('[message detail]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})

// 提交留言反馈
contentRouter.post('/feedbacks', async (req, res) => {
  const parsed = z.object({
    content: z.string().trim().min(5, '请至少填写 5 个字').max(5000, '内容过长'),
  }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  try {
    const [rows] = await pool.query('SELECT user_no, phone FROM users WHERE id = ?', [req.user!.id])
    const user = (rows as { user_no: string; phone: string }[])[0]
    if (!user) return res.status(404).json({ message: '用户不存在' })
    await pool.query(
      `INSERT INTO feedbacks (user_id, user_no, phone, content) VALUES (?, ?, ?, ?)`,
      [req.user!.id, user.user_no, user.phone, parsed.data.content],
    )
    return res.json({ message: '留言已提交' })
  } catch (err) {
    console.error('[feedback submit]', err)
    return res.status(500).json({ message: '提交失败' })
  }
})

contentRouter.get('/feedbacks', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20))
  try {
    const [countRows] = await pool.query(
      'SELECT COUNT(*) AS total FROM feedbacks WHERE user_id = ?', [req.user!.id],
    )
    const [rows] = await pool.query(
      `SELECT id, content, reply, status, created_at, replied_at FROM feedbacks
       WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [req.user!.id, pageSize, (page - 1) * pageSize],
    )
    return res.json({
      total: Number((countRows as { total: number }[])[0].total),
      feedbacks: rows,
    })
  } catch (err) {
    console.error('[feedback list]', err)
    return res.status(500).json({ message: '加载失败' })
  }
})
