import { pool } from '../db/pool.js'
import { requirePermissions } from '../auth/rbac.js'

export default async function usersRoutes (fastify) {
  // ดูรายชื่อผู้ใช้ทั้งหมด (เฉพาะ user:read)
  fastify.get('/users', {
    preHandler: [fastify.verifyAccess, requirePermissions('user:read')]
  }, async (req, reply) => {
    const { rows } = await pool.query(`
      SELECT id, username, email, is_active, created_at
      FROM aviation.users
      ORDER BY id ASC
    `)
    return reply.send(rows)
  })

  // ปิดการใช้งาน (deactivate) user
  fastify.patch('/users/:id/deactivate', {
    preHandler: [fastify.verifyAccess, requirePermissions('user:deactivate')]
  }, async (req, reply) => {
    const userId = req.params.id
    await pool.query(
      `UPDATE aviation.users SET is_active = false WHERE id = $1`,
      [userId]
    )
    return reply.send({ message: `User ${userId} deactivated` })
  })
}
