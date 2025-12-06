import { z } from "zod";

export default async function weatherRadarRoutes(fastify) {

  // 1) ตรวจ input ด้วย Zod
  const uploadSchema = z.object({
    station: z.string(),    // VTMD / VTBB / ฯลฯ
    date: z.string(),       // YYYY-MM-DD
    hour: z.string(),       // "00"
    minute: z.string()      // "30"
  });

  // ======================================================
  // POST /map/radar/upload
  // อัปโหลดภาพเรดาร์ตรวจอากาศ
  // ======================================================
  fastify.post("/map/radar/upload", async (req, reply) => {
    try {
      const parts = req.parts();
      let fields = {};
      let filePart = null;

      // อ่าน multipart form-data
      for await (const part of parts) {
        if (part.type === "file") {
          filePart = part;
        } else {
          fields[part.fieldname] = part.value;
        }
      }

      // ตรวจข้อมูลจากฟอร์ม
      const { station, date, hour, minute } = uploadSchema.parse(fields);

      if (!filePart) {
        return reply.badRequest("กรุณาอัปโหลดภาพเรดาร์");
      }

      // อ่านไฟล์
      const fileBuffer = await filePart.toBuffer();
      const fileName = filePart.filename;
      const fileType = filePart.mimetype;

      // จำกัดขนาดไฟล์ ≤ 5MB
      if (fileBuffer.length > 5 * 1024 * 1024) {
        return reply.badRequest("ไฟล์ต้องไม่เกิน 5 MB");
      }

      // สร้างเวลาแบบเต็ม
      const time_only = `${hour}:${minute}`;
      const issued_at = new Date(`${date} ${hour}:${minute}:00Z`).toISOString();

      // INSERT ลงฐานข้อมูล
      const result = await fastify.pg.query(
        `INSERT INTO aviation.weather_maps
         (map_type, issued_at, date_only, time_only, station, file_name, file_type, file_data, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         RETURNING id`,
        [
          "WEATHER_RADAR",
          issued_at,
          date,
          time_only,
          station,
          fileName,
          fileType,
          fileBuffer,
          req.user.id
        ]
      );

      return reply.send({
        status: "ok",
        id: result.rows[0].id,
        message: "อัปโหลดภาพเรดาร์ตรวจอากาศสำเร็จ!"
      });

    } catch (err) {
      console.error(err);
      return reply.internalServerError(err.message);
    }
  });


  // ======================================================
  // GET /map/radar/latest?station=VTMD
  // ดึงภาพเรดาร์ล่าสุดของสถานีที่เลือก
  // ======================================================
  fastify.get("/map/radar/latest", async (req, reply) => {
    const { station } = req.query;

    const result = await fastify.pg.query(
      `SELECT file_type, file_data
       FROM aviation.weather_maps
       WHERE map_type='WEATHER_RADAR'
         AND station=$1
       ORDER BY issued_at DESC
       LIMIT 1`,
      [station]
    );

    if (result.rowCount === 0) {
      return reply.notFound("ยังไม่มีข้อมูลเรดาร์ของสถานีนี้");
    }

    const row = result.rows[0];

    reply.header("Content-Type", row.file_type);
    reply.send(row.file_data);
  });

}
