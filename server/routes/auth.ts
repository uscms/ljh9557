import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { pool } from '../db.js'
import { signToken } from '../middleware/auth.js'

export const authRouter = Router()

const registerSchema = z.object({
  phone: z.string().regex(/^1\d{10}$/, '手机号格式不正确'),
  password: z.string().min(6, '一级密码至少 6 位'),
  secondaryPassword: z.string().min(6, '二级密码至少 6 位'),
  inviterNo: z.string().trim().min(1, '请填写注册验证码（邀请人编号）'),
  province: z.string().trim().min(1, '请填写省份'),
  city: z.string().trim().min(1, '请填写城市'),
  county: z.string().trim().min(1, '请填写县/区'),
  agreed: z.boolean({
    required_error: '请先阅读并同意会员协议',
    invalid_type_error: '请先阅读并同意会员协议',
  }).refine(v => v === true, '请先阅读并同意会员协议'),
})

type UserRow = Record<string, unknown> & { id: number; role: 'user' | 'admin'; password_hash: string }

function publicUser(row: Record<string, unknown>) {
  const { password_hash, secondary_hash, ...rest } = row
  return rest
}

// 注册
authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message })
  }
  const { phone, password, secondaryPassword, inviterNo, province, city, county } = parsed.data

  try {
    const [dup] = await pool.query('SELECT 1 FROM users WHERE phone = ?', [phone])
    if ((dup as unknown[]).length) return res.status(409).json({ message: '该手机号已注册' })

    const [inviter] = await pool.query('SELECT id FROM users WHERE user_no = ?', [inviterNo])
    if (!(inviter as unknown[]).length) return res.status(400).json({ message: '注册验证码（邀请人编号）无效' })

    const userNo = 'U' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase()
    const [pwdHash, secHash] = await Promise.all([
      bcrypt.hash(password, 10),
      bcrypt.hash(secondaryPassword, 10),
    ])

    const [result] = await pool.query(
      `INSERT INTO users (user_no, phone, password_hash, secondary_hash, inviter_no, province, city, county, agreed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [userNo, phone, pwdHash, secHash, inviterNo, province, city, county],
    )
    const insertId = (result as { insertId: number }).insertId
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [insertId])
    const user = publicUser((rows as UserRow[])[0])
    return res.status(201).json({ token: signToken({ id: insertId, phone, role: (rows as UserRow[])[0].role }), user })
  } catch (err) {
    console.error('[register]', err)
    return res.status(500).json({ message: '注册失败，请稍后再试' })
  }
})

// 登录（一级密码）
authRouter.post('/login', async (req, res) => {
  const phone = String(req.body?.phone || '').trim()
  const password = String(req.body?.password || '')
  if (!phone || !password) return res.status(400).json({ message: '请填写手机号和密码' })

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE phone = ?', [phone])
    const list = rows as UserRow[]
    if (!list.length) return res.status(401).json({ message: '账号或密码错误' })
    if (Number(list[0].status) !== 1) return res.status(403).json({ message: '账号已被禁用' })

    const ok = await bcrypt.compare(password, list[0].password_hash)
    if (!ok) return res.status(401).json({ message: '账号或密码错误' })

    const user = publicUser(list[0])
    return res.json({ token: signToken({ id: list[0].id, phone, role: list[0].role }), user })
  } catch (err) {
    console.error('[login]', err)
    return res.status(500).json({ message: '登录失败，请稍后再试' })
  }
})
