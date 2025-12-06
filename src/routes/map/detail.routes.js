import { z } from "zod";

export default async function detailMapRoutes(fastify) {

  // 1) ตรวจฟิลด์จากฟอร์ม (ไม่รวมไฟล์)
  const uploadSchema = z.object({
    date: z.string(),   // ex. "2025-11-29"
    time: z.string()    // ex. "00.00"
  });

  // ============================================
  // POST /map/detail/upload
  // อัปโหลดแผนที่แสดงรายละเอียด (DETAIL)
  // ============================================
  fastify.post("/map/detail/upload", async (req, reply) => {
    try {
      const parts = req.parts();
      let fields = {};
      let filePart = null;

      // 1. อ่านทุกส่วนจาก multipart/form-data
      for await (const part of parts) {
        if (part.type === "file") {
          filePart = part;         // เก็บส่วนที่เป็นไฟล์
        } else {
          fields[part.fieldname] = part.value; // date, time
        }
      }

      // 2. ตรวจสอบ date & time ด้วย Zod
      const { date, time } = uploadSchema.parse(fields);

      // 3. ถ้าไม่มีไฟล์ → error
      if (!filePart) {
        return reply.badRequest("ต้องอัปโหลดไฟล์ภาพอย่างน้อยหนึ่งไฟล์");
      }

      // 4. อ่านไฟล์เป็น buffer
      const fileBuffer = await filePart.toBuffer();
      const fileName  = filePart.filename;
      const fileType  = filePart.mimetype;

      // 5. จำกัดขนาดไฟล์ไม่เกิน 5MB
      if (fileBuffer.length > 5 * 1024 * 1024) {
        return reply.badRequest("ไฟล์ต้องมีขนาดไม่เกิน 5 MB");
      }

      // 6. แปลง date + time เป็นเวลามาตรฐานสำหรับ issued_at
      const issued_at = new Date(`${date} ${time}:00Z`).toISOString();

      // 7. บันทึกลงตาราง aviation.weather_maps
      const result = await fastify.pg.query(
        `INSERT INTO aviation.weather_maps
         (map_type, issued_at, date_only, time_only, file_name, file_type, file_data, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         RETURNING id`,
        [
          "DETAIL",        // 👈 ประเภทแผนที่
          issued_at,
          date,
          time,
          fileName,
          fileType,
          fileBuffer,
          req.user.id      // id ผู้ใช้จาก JWT
        ]
      );

      return reply.send({
        status: "ok",
        id: result.rows[0].id,
        message: "อัปโหลดแผนที่แสดงรายละเอียด (DETAIL) สำเร็จ!"
      });

    } catch (err) {
      console.error(err);
      return reply.internalServerError(err.message);
    }
  });


  // ============================================
  // GET /map/detail/latest
  // ดึงรูปล่าสุดของแผนที่ DETAIL
  // ============================================
  fastify.get("/map/detail/latest", async (req, reply) => {

    const result = await fastify.pg.query(
      `SELECT file_type, file_data
       FROM aviation.weather_maps
       WHERE map_type='DETAIL'
       ORDER BY issued_at DESC
       LIMIT 1`
    );

    if (result.rowCount === 0) {
      return reply.notFound("ยังไม่มีข้อมูลแผนที่แสดงรายละเอียด (DETAIL)");
    }

    const row = result.rows[0];

    // เซ็ต Content-Type ให้ตรงชนิดรูป
    reply.header("Content-Type", row.file_type);
    reply.send(row.file_data);
  });

}
