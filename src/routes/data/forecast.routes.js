import { z } from 'zod'
import { buildDataRoutes } from './_factory.js'

export default async function forecastRoutes (fastify) {

  const thunderstormAreaSchema = z.object({
    height_range: z.string(),      // dropdown เช่น “2,000–4,000 ฟุต”
    description: z.string().optional()
  })

  const cloudAreaSchema = z.object({
    cloud_type: z.string(),        // dropdown เช่น “เมฆชั้นต่ำทางภาคเหนือ”
    description: z.string().optional()
  })

  const meteorologySchema = z.object({
    highest_pressure_location: z.string().optional(),
    highest_pressure_value: z.string().optional(),
    lowest_pressure_location: z.string().optional(),
    lowest_pressure_value: z.string().optional(),
    movement_direction: z.string().optional(),
    movement_speed: z.string().optional()
  })

  const createSchema = z.object({
    station_id: z.number(),               // ใช้สถานีที่ออก forecast นี้
    issued_at: z.string().datetime(),     // เวลาออกเอกสาร (Time-of-issue)

    payload: z.object({
      start_time: z.string().datetime(),
      end_time: z.string().datetime(),

      general_condition: z.string().optional(),

      thunderstorm_areas: z.array(thunderstormAreaSchema).optional(),
      cloud_areas: z.array(cloudAreaSchema).optional(),

      meteorology: meteorologySchema.optional(),

      forecaster_name: z.string().optional()
    }),

    body_text: z.string().optional()      // raw text ถ้าต้องการเก็บทั้งเอกสาร
  })

  buildDataRoutes(fastify, {
    basePath: '/data/forecast',
    type: 'FORECAST',
    createSchema
  })
}
