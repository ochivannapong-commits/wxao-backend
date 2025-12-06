// src/app.js
import Fastify from 'fastify'
import { config } from 'dotenv'
config()

import jwtPlugin from './auth/jwt.js'
import authRoutes from './routes/auth.routes.js'
import usersRoutes from './routes/users.routes.js'
import dashboardRoutes from './routes/dashboard.routes.js'
import optionsRoutes from './routes/options.routes.js'

// ----------------------
// DATA ROUTES
// ----------------------
import metarRoutes from './routes/data/metar.routes.js'
import tafRoutes from './routes/data/taf.routes.js'
import warningRoutes from './routes/data/warning.routes.js'
import forecastRoutes from './routes/data/forecast.routes.js'
import summaryWbanRoutes from './routes/data/summaryofwban.routes.js'
import dailyRoutes from './routes/data/daily.routes.js'
import severeWarningRoutes from './routes/data/severeweatherwarning.routes.js'
import fothRoutes from './routes/data/foth.routes.js'
import pibalRoutes from './routes/data/pibal.routes.js'

// ----------------------
// MAP ROUTES  ⭐ต้องเพิ่มส่วนนี้
// ----------------------
import surfaceRoutes from './routes/map/surface.routes.js'
import upperWindMainRoutes from './routes/map/upperWindMain.routes.js'
import upperWindSecondaryRoutes from './routes/map/upperWindSecondary.routes.js'
import pressureChangeRoutes from './routes/map/pressureChange.routes.js'
import detailRoutes from './routes/map/detail.routes.js'
import skewtRoutes from './routes/map/skewt.routes.js'
import weatherRadarRoutes from './routes/map/weatherRadar.routes.js'

import multipart from '@fastify/multipart'

export function buildApp() {
  const app = Fastify({ logger: true })

  app.register(multipart)
  app.register(jwtPlugin)

  // Auth
  app.register(authRoutes)
  app.register(usersRoutes)

  // Dashboard + Options
  app.register(dashboardRoutes)
  app.register(optionsRoutes)

  // ------------------------------------
  // Register DATA ROUTES
  // ------------------------------------
  app.register(metarRoutes)
  app.register(tafRoutes)
  app.register(warningRoutes)
  app.register(forecastRoutes)
  app.register(summaryWbanRoutes)
  app.register(dailyRoutes)
  app.register(severeWarningRoutes)
  app.register(fothRoutes)
  app.register(pibalRoutes)

  // ------------------------------------
  // Register MAP ROUTES  ⭐สำคัญมาก
  // ------------------------------------
  app.register(surfaceRoutes)
  app.register(upperWindMainRoutes)
  app.register(upperWindSecondaryRoutes)
  app.register(pressureChangeRoutes)
  app.register(detailRoutes)
  app.register(skewtRoutes)
  app.register(weatherRadarRoutes) // 👈 route radar ที่คุณใช้ใน Postman

  return app
}
