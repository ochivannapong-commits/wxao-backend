import { pool } from '../db/pool.js'

export default async function optionsRoutes (fastify) {
  // ดึงรายชื่อกลุ่มผู้ใช้ทั้งหมด (ใช้ใน dropdown)
  fastify.get('/options/user-groups', async (req, reply) => {
    const { rows } = await pool.query(`
      SELECT id, name, description
      FROM aviation.user_groups
      ORDER BY id ASC
    `)
    return reply.send(rows)
  })
  // 🟢 รายชื่อสถานีทั้งหมด (dropdown)
  fastify.get('/options/stations', async (req, reply) => {
    const { rows } = await pool.query(`
      SELECT id, code, name, province, is_active
      FROM aviation.stations
      WHERE is_active = true
      ORDER BY code ASC
    `)
    return reply.send(rows)
  })
  fastify.get('/options/metar-type', async (req, reply) => {
    return reply.send([
      { code: 'SA', name: 'Routine METAR' },
      { code: 'RS', name: 'Special METAR' },
      { code: 'SP', name: 'Post METAR' },
      { code: 'L', name: 'Local METAR' }
    ])
  })

}
