import { z } from 'zod'
import { buildDataRoutes } from './_factory.js'

export default async function metarRoutes (fastify) {

  const windSchema = z.object({
    direction: z.number().min(0).max(360),
    speed: z.number().min(0).max(999),
    gust: z.number().min(0).max(999).optional(),
    unit: z.enum(["KT"]),
    variable: z.object({
      from: z.number().min(0).max(360).optional(),
      to: z.number().min(0).max(360).optional()
    }).optional()
  })

  const visibilitySchema = z.object({
    distance: z.number().min(0).max(9999),
    runway_visual_range: z.object({
      rwy: z.string().optional(),
      min: z.number().optional(),
      max: z.number().optional(),
      unit: z.string().optional()
    }).optional()
  })

  const skyLayerSchema = z.object({
    amount: z.enum(["FEW", "SCT", "BKN", "OVC", "VV", "SKC"]),
    height: z.number().min(0).max(9999).optional()
  })

  const tempSchema = z.object({
    value: z.number(),
    is_minus: z.boolean().default(false)
  })

  const createSchema = z.object({
    station_id: z.number(),
    issued_at: z.string().datetime(),

    payload: z.object({
      type_of_report: z.enum(["SA", "RS", "SP", "L"]),
      station: z.string(),
      wind: windSchema,
      visibility: visibilitySchema,
      present_weather: z.string().optional(),

      sky_condition: z.array(skyLayerSchema).optional(),

      temperature: tempSchema,
      dewpoint: tempSchema,

      altimeter_setting: z.number().optional(),

      remarks: z.object({
        main: z.string().optional(),
        cloud: z.string().optional(),
        after_cloud: z.string().optional()
      }).optional(),

      pressure_altitude: z.number().optional(),
      relative_humidity: z.number().optional(),
      station_pressure: z.number().optional(),

      total_sky_cover: z.number().optional(),

      observer_initial: z.string().optional()
    }),

    body_text: z.string().optional()  // raw METAR string (เช่น “VTMD 150900Z...”)
  })

  buildDataRoutes(fastify, {
    basePath: '/data/metar',
    type: 'METAR',
    createSchema
  })
}
