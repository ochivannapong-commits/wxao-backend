import { z } from 'zod'
import { buildDataRoutes } from './_factory.js'

export default async function dailyRoutes (fastify) {

  const windSchema = z.object({
    direction: z.number().nullable(),
    speed: z.number().nullable(),
    time_utc: z.string().nullable()
  })

  const temperatureSchema = z.object({
    max_c: z.number().nullable(),
    min_c: z.number().nullable()
  })

  const humiditySchema = z.object({
    max: z.number().nullable(),
    min: z.number().nullable(),
    avg: z.number().nullable()
  })

  const rainSchema = z.object({
    ins: z.number().nullable(),
    mm: z.number().nullable()
  })

  const createSchema = z.object({
    station_id: z.number(),
    issued_at: z.string().datetime(),    // เวลาออก DAILY (สามารถใช้ date + 00:00 UTC)

    payload: z.object({
      station: z.string(),
      date: z.string(),     // YYYY-MM-DD

      wind: windSchema.optional(),
      temperature: temperatureSchema.optional(),
      humidity: humiditySchema.optional(),
      rain: rainSchema.optional()
    }),

    body_text: z.string().optional()
  })

  buildDataRoutes(fastify, {
    basePath: '/data/daily',
    type: 'DAILY',
    createSchema
  })
}
