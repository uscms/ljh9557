import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

export const transferRouter = Router()
transferRouter.use(requireAuth)

const transferSchema = z.object({
  type: z.string().refine(v => v === 'wallet' || v === 'points', '请选择转账类型'),
  target: z.string().trim().min(1, '请填写目标账号'),
  amount: z.coerce.number().positive('转账数额必须大于 0').max(10000000, '转账数额超出限制'),
  secondaryPassword: z.string().min(1, '请填写二级密码'),
})

type TransferRow = {
  id: number
  user_no: string
  secondary_hash: string
  status: number
  wallet: string
  points: string
}

// 会员间钱包 / 积分转账，同一事务内扣款、入账、记账，实时到账
transferRouter.post('/', async (req, res) => {
  const parsed = transferSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const { type, target, amount, secondaryPassword } = parsed.data
  if (amount % 100 !== 0) return res.status(400).json({ message: '转账数额只能是 100 的倍数' })

  const column = type === 'wallet' ? 'wallet' : 'points'
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()

    const [fromRows] = await conn.query(
      'SELECT id, user_no, secondary_hash, status, wallet, points FROM users WHERE id = ? FOR UPDATE',
      [req.user!.id],
    )
    const from = (fromRows as TransferRow[])[0]
    if (!from) { await conn.rollback(); return res.status(404).json({ message: '用户不存在' }) }
    if (from.status === 0) { await conn.rollback(); return res.status(403).json({ message: '账号已禁用' }) }
    if (!(await bcrypt.compare(secondaryPassword, from.secondary_hash))) {
      await conn.rollback()
      return res.status(403).json({ message: '二级密码错误' })
    }

    const [targetRows] = await conn.query(
      'SELECT id, user_no, status, wallet, points FROM users WHERE phone = ? OR user_no = ? FOR UPDATE',
      [target, target],
    )
    const to = (targetRows as { id: number; user_no: string; status: number; wallet: string; points: string }[])[0]
    if (!to) { await conn.rollback(); return res.status(404).json({ message: '目标账号不存在' }) }
    if (to.id === from.id) { await conn.rollback(); return res.status(400).json({ message: '不能转账给自己' }) }
    if (to.status === 0) { await conn.rollback(); return res.status(403).json({ message: '目标账号已禁用' }) }

    const [debit] = await conn.query(
      `UPDATE users SET ${column} = ${column} - ?, updated_at = NOW() WHERE id = ? AND ${column} >= ?`,
      [amount, from.id, amount],
    )
    if ((debit as { affectedRows: number }).affectedRows !== 1) {
      await conn.rollback()
      return res.status(400).json({ message: '余额不足' })
    }
    await conn.query(
      `UPDATE users SET ${column} = ${column} + ?, updated_at = NOW() WHERE id = ?`,
      [amount, to.id],
    )
    await conn.query(
      `INSERT INTO transfers (from_user_id, from_user_no, to_user_id, to_user_no, type, amount)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [from.id, from.user_no, to.id, to.user_no, type, amount],
    )
    const balance = Number(from[column]) - amount
    const targetBalance = Number(to[column]) + amount
    await conn.query(
      `INSERT INTO asset_logs (user_id, user_no, asset_type, direction, amount, balance_after, remark)
       VALUES (?, ?, ?, 0, ?, ?, ?)`,
      [from.id, from.user_no, type, amount, balance.toFixed(2), `转账给 ${to.user_no}`],
    )
    await conn.query(
      `INSERT INTO asset_logs (user_id, user_no, asset_type, direction, amount, balance_after, remark)
       VALUES (?, ?, ?, 1, ?, ?, ?)`,
      [to.id, to.user_no, type, amount, targetBalance.toFixed(2), `收到 ${from.user_no} 转账`],
    )
    await conn.commit()

    return res.json({ message: '转账成功，已实时到账', balance: balance.toFixed(2) })
  } catch (err) {
    await conn.rollback()
    console.error('[transfer]', err)
    return res.status(500).json({ message: '转账失败' })
  } finally {
    conn.release()
  }
})
