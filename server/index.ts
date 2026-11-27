import express from 'express'
import cors from 'cors'
import { API_PORT, pool } from './db.js'
import { authRouter } from './routes/auth.js'
import { userRouter } from './routes/user.js'
import { adminRouter } from './routes/admin.js'
import { settingsRouter } from './routes/settings.js'
import { rechargeRouter } from './routes/recharge.js'
import { transferRouter } from './routes/transfer.js'
import { contentRouter } from './routes/content.js'
import { shopRouter } from './routes/shop.js'
import { adminContentRouter } from './routes/adminContent.js'

const app = express()
app.use(cors())
app.use(express.json({ limit: '10mb' }))

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1')
    return res.json({ ok: true, db: 'connected' })
  } catch {
    return res.status(500).json({ ok: false, db: 'disconnected' })
  }
})

app.use('/api/auth', authRouter)
app.use('/api/user', userRouter)
app.use('/api/recharge', rechargeRouter)
app.use('/api/transfer', transferRouter)
app.use('/api/content', contentRouter)
app.use('/api/shop', shopRouter)
app.use('/api/admin', adminRouter)
app.use('/api/admin', adminContentRouter)
app.use('/api/settings', settingsRouter)

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[server]', err)
  return res.status(500).json({ message: '服务异常' })
})

app.listen(API_PORT, () => {
  console.log(`[api] http://localhost:${API_PORT}`)
})
