import { z } from "zod";

export default async function skewtRoutes(fastify) {

  // 🎯 ตรวจข้อมูลฟอร์ม (ไม่รวมไฟล์)
  const uploadSchema = z.object({
    date: z.string(),   // วันที่ เช่น “2025-11-29”
    level: z.string(),  // ระดับ เช่น “850”, “700”, “500”
    time: z.string()    // เวลา เช่น “00.00”
  });

  // =====================================================
  // POST: /map/skewt/upload
  // สำหรับอัปโหลดไฟล์ SEKW-T/LOG-P
  // =====================================================
  fastify.post("/map/skewt/upload", async (req, reply) => {
    try {
      const parts = req.parts();
      let fields = {};
      let filePart = null;

      // 1) อ่าน multipart/form-data
      for await (const part of parts) {
        if (part.type === "file") {
          filePart = part;
        } else {
          fields[part.fieldname] = part.value;
        }
      }

      // 2) ตรวจค่าจากฟอร์ม
      const { date, level, time } = uploadSchema.parse(fields);

      if (!filePart) {
        return reply.badRequest("ต้องเลือกไฟล์ภาพ");
      }

      // 3) อ่านไฟล์
      const fileBuffer = await filePart.toBuffer();
      const fileName  = filePart.filename;
      const fileType  = filePart.mimetype;

      // 4) ไฟล์ไม่เกิน 5MB
      if (fileBuffer.length > 5 * 1024 * 1024) {
        return reply.badRequest("ไฟล์ต้องไม่เกิน 5 MB");
      }

      // 5) แปลงเวลาเป็น timestamp
      const issued_at = new Date(`${date} ${time}:00Z`).toISOString();

      // 6) บันทึกลงฐานข้อมูล
      const result = await fastify.pg.query(
        `INSERT INTO aviation.weather_maps
         (map_type, issued_at, date_only, time_only, level, file_name, file_type, file_data, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         RETURNING id`,
        [
          "SEKW_T_LOG_P",   // 👈 ประเภทแผนที่
          issued_at,
          date,
          time,
          level,
          fileName,
          fileType,
          fileBuffer,
          req.user.id
        ]
      );

      return reply.send({
        status: "ok",
        id: result.rows[0].id,
        message: "อัปโหลดแผนภูมิ SEKW-T/LOG-P สำเร็จ!"
      });

    } catch (err) {
      console.error(err);
      return reply.internalServerError(err.message);
    }
  });



  // =====================================================
  // GET: /map/skewt/latest?level=850
  // ดึงไฟล์ล่าสุดของระดับที่เลือก
  // =====================================================
  fastify.get("/map/skewt/latest", async (req, reply) => {
    const { level } = req.query;

    const result = await fastify.pg.query(
      `SELECT file_type, file_data
       FROM aviation.weather_maps
       WHERE map_type='SEKW_T_LOG_P'
         AND level=$1
       ORDER BY issued_at DESC
       LIMIT 1`,
      [level]
    );

    if (result.rowCount === 0) {
      return reply.notFound("ยังไม่มีข้อมูลสำหรับระดับนี้");
    }

    const row = result.rows[0];

    reply.header("Content-Type", row.file_type);
    reply.send(row.file_data);
  });

}
