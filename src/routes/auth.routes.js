import { pool } from '../db/pool.js'
import { hashPassword, verifyPassword } from '../auth/hash.js'
import { z } from 'zod'
import { requirePermissions } from '../auth/rbac.js'

const registerBody = z.object({
  prefix: z.string().optional(),
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  fax: z.string().optional(),
  email: z.string().email().optional(),
  username: z.string().min(3),
  group_id: z.number().optional(),
  station_id: z.number().optional(),
  password: z.string().min(8)
})

const loginBody = z.object({
  username: z.string(),
  password: z.string()
})

export default async function authRoutes (fastify) {
  // POST /auth/register (ต้องมี user:create)
  fastify.post('/auth/register', {
    preHandler: [fastify.verifyAccess, requirePermissions('user:create')]
  }, async (req, reply) => {
    const body = registerBody.parse(req.body)
    const password_hash = await hashPassword(body.password)

    const { rows } = await pool.query(`
      INSERT INTO aviation.users
      (prefix, first_name, last_name, phone, mobile, fax,
      email, username, group_id, station_id, password_hash)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING id, username, first_name, last_name, email, group_id, station_id, is_active, created_at
    `, [
      body.prefix ?? null,
      body.first_name,
      body.last_name,
      body.phone ?? null,
      body.mobile ?? null,
      body.fax ?? null,
      body.email ?? null,
      body.username,
      body.group_id ?? null,
      body.station_id ?? null,
      password_hash
    ])

    return reply.code(201).send(rows[0])
  })

  // 🔒 LOGIN (set token to cookie)
  fastify.post('/auth/login', async (req, reply) => {
    const body = loginBody.parse(req.body)

    const { rows } = await pool.query(`
      SELECT id, password_hash, is_active
      FROM aviation.users WHERE username = $1
    `, [body.username])

    const user = rows[0]
    if (!user || !user.is_active) {
      return reply.code(401).send({ error: 'Invalid credentials' })
    }

    const ok = await verifyPassword(body.password, user.password_hash)
    if (!ok) {
      return reply.code(401).send({ error: 'Invalid credentials' })
    }

    // สร้าง token
    const token = fastify.jwt.sign({ id: user.id })

    // ตั้ง cookie (httpOnly เพื่อความปลอดภัย)
    reply
      .setCookie('access_token', token, {
        httpOnly: true,
        sameSite: 'Strict',
        secure: false,   // เปลี่ยนเป็น true ถ้าใช้ HTTPS
        path: '/',
        maxAge: 60 * 30  // 30 นาที
      })
      .send({ message: 'Login successful' })
  })

  // 🔓 LOGOUT — ลบ cookie ออก
  fastify.post('/auth/logout', async (req, reply) => {
    reply
      .clearCookie('access_token', { path: '/' })
      .send({ message: 'Logged out' })
  })
}