// src/routes/dashboard.routes.js
import { z } from 'zod'
import { pool } from '../db/pool.js'
import { requirePermissions } from '../auth/rbac.js'

const ingestSchema = z.object({
  observation_time: z.string().datetime(),
  temperature: z.number().nullable().optional(),
  humidity: z.number().nullable().optional(),
  wind_speed: z.number().nullable().optional(),
  wind_direction: z.number().nullable().optional(),
  pressure: z.number().nullable().optional(),
  rainfall: z.number().nullable().optional()
})

export default async function dashboardRoutes (fastify) {
  // 🟦 ดึงรายชื่อสถานีทั้งหมด
  fastify.get('/dashboard/stations', {
    preHandler: [fastify.verifyAccess, requirePermissions('dashboard:read')]
  }, async (req, reply) => {
    const { rows } = await pool.query(`
      SELECT id, code, name, province, latitude, longitude, is_active
      FROM aviation.stations
      WHERE is_active = true
      ORDER BY id ASC
    `)
    return reply.send(rows)
  })

  // 🟩 ดึงข้อมูลรายสถานี (ช่วงเวลา)
  fastify.get('/dashboard/stations/:id/observations', {
    preHandler: [fastify.verifyAccess, requirePermissions('dashboard:read')]
  }, async (req, reply) => {
    const { id } = req.params
    const { from, to } = req.query

    const { rows } = await pool.query(`
      SELECT observation_time, temperature, humidity, wind_speed, wind_direction, pressure, rainfall
      FROM aviation.weather_data
      WHERE station_id = $1
        AND observation_time BETWEEN COALESCE($2::timestamptz, now() - interval '24 hour')
                                AND COALESCE($3::timestamptz, now())
      ORDER BY observation_time ASC
    `, [id, from, to])

    return reply.send(rows)
  })

  // 🟥 สรุปข้อมูลทั้งหมด (เช่น ใช้ทำ dashboard summary)
  fastify.get('/dashboard/summary', {
    preHandler: [fastify.verifyAccess, requirePermissions('dashboard:read')]
  }, async (req, reply) => {
    const { rows } = await pool.query(`
      SELECT 
        COUNT(DISTINCT station_id) AS total_stations,
        COUNT(*) AS total_observations,
        ROUND(AVG(temperature)::numeric, 2) AS avg_temp,
        ROUND(AVG(humidity)::numeric, 2) AS avg_humidity,
        ROUND(AVG(wind_speed)::numeric, 2) AS avg_wind,
        ROUND(SUM(rainfall)::numeric, 2) AS total_rain
      FROM aviation.weather_data
      WHERE observation_time >= now() - interval '24 hour'
    `)
    return reply.send(rows[0])
  })

  // 🟨 POST /dashboard/stations/:id/ingest
  fastify.post('/dashboard/stations/:id/ingest', {
    preHandler: [fastify.verifyAccess, requirePermissions('dashboard:push')]
  }, async (req, reply) => {
    const { id } = req.params
    const data = ingestSchema.parse(req.body)

    // ตรวจว่าสถานีมีอยู่ไหม
    const { rowCount } = await pool.query(
      `SELECT 1 FROM aviation.stations WHERE id = $1 AND is_active = true`,
      [id]
    )
    if (rowCount === 0) {
      return reply.code(404).send({ error: `Station ${id} not found or inactive` })
    }

    // บันทึกข้อมูลเข้าฐาน
    const { rows } = await pool.query(`
      INSERT INTO aviation.weather_data
        (station_id, observation_time, temperature, humidity, wind_speed,
         wind_direction, pressure, rainfall)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      RETURNING id, station_id, observation_time
    `, [
      id,
      data.observation_time,
      data.temperature,
      data.humidity,
      data.wind_speed,
      data.wind_direction,
      data.pressure,
      data.rainfall
    ])

    return reply.code(201).send({
      message: 'Data ingested successfully',
      record: rows[0]
    })
  })
}
