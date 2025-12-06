import { z } from 'zod'
import { buildDataRoutes } from './_factory.js'

export default async function tafRoutes (fastify) {

  const windSchema = z.object({
    direction: z.number().min(0).max(360),
    speed: z.number().min(0).max(999),
    gust: z.number().min(0).max(999).optional(),
    unit: z.enum(["KT"]).default("KT")
  })

  const visibilitySchema = z.object({
    distance: z.number().min(0).max(9999)
  })

  const skyLayerSchema = z.object({
    amount: z.enum(["FEW", "SCT", "BKN", "OVC", "VV", "SKC"]),
    height: z.number().min(0).max(9999).optional()
  })

  const tempoSchema = z.object({
    time_from: z.string().datetime(),
    time_to: z.string().datetime(),
    wind: windSchema.optional(),
    visibility: visibilitySchema.optional(),
    present_weather: z.array(z.string()).optional(),
    sky_condition: z.array(skyLayerSchema).optional()
  })

  const becmgSchema = z.object({
    time_from: z.string().datetime(),
    time_to: z.string().datetime(),
    wind: windSchema.optional(),
    visibility: visibilitySchema.optional(),
    present_weather: z.array(z.string()).optional(),
    sky_condition: z.array(skyLayerSchema).optional()
  })

  const createSchema = z.object({
    station_id: z.number(),
    issued_at: z.string().datetime(),

    payload: z.object({
      station: z.string(),

      report_time: z.string().datetime(),     // Time of Report

      valid_period: z.object({
        from: z.string().datetime(),
        to: z.string().datetime()
      }),

      wind: windSchema.optional(),
      visibility: visibilitySchema.optional(),
      present_weather: z.array(z.string()).optional(),

      sky_condition: z.array(skyLayerSchema).optional(),

      qnh: z.number().optional(),

      forecaster_initial: z.string().optional(),

      tempo_groups: z.array(tempoSchema).optional(),
      becmg_groups: z.array(becmgSchema).optional()
    }),

    body_text: z.string().optional()  // Raw TAF
  })

  buildDataRoutes(fastify, {
    basePath: '/data/taf',
    type: 'TAF',
    createSchema
  })
}
