import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

export const rechargeRouter = Router()
rechargeRouter.use(requireAuth)

const submitSchema = z.object({
  amount: z.coerce.number().positive('请输入汇款金额').max(10000000, '汇款金额超出限制'),
  phone: z.string().regex(/^1\d{10}$/, '联系电话格式不正确'),
  proofUrl: z.string().min(1, '请上传汇款凭证').max(60000, '汇款凭证图片过大'),
})

// 会员提交钱包汇款凭证
rechargeRouter.post('/', async (req, res) => {
  const parsed = submitSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message })
  const { amount, phone, proofUrl } = parsed.data

  try {
    const [settings] = await pool.query(
      `SELECT setting_value FROM app_settings WHERE setting_key = 'wallet_enabled'`,
    )
    if ((settings as { setting_value: string }[])[0]?.setting_value === '0') {
      return res.status(403).json({ message: '钱包充值功能已关闭' })
    }

    const [rows] = await pool.query(
      'SELECT user_no, real_name, status FROM users WHERE id = ?',
      [req.user!.id],
    )
    const user = (rows as { user_no: string; real_name: string | null; status: number }[])[0]
    if (!user) return res.status(404).json({ message: '用户不存在' })
    if (user.status === 0) return res.status(403).json({ message: '账号已禁用' })

    const [result] = await pool.query(
      `INSERT INTO recharge_orders (user_id, user_no, real_name, amount, phone, proof_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user!.id, user.user_no, user.real_name, amount, phone, proofUrl],
    )
    return res.json({
      message: '汇款信息已提交，请等待管理员处理',
      id: (result as { insertId: number }).insertId,
    })
  } catch (err) {
    console.error('[recharge submit]', err)
    return res.status(500).json({ message: '提交失败' })
  }
})
