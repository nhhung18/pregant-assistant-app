import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Allow base64 compressed ultrasound images up to 12MB
  app.use(express.json({ limit: '12mb' }));

  /**
   * POST /api/read-ultrasound
   * Phase 5: Server-side Gemini API ultrasound sheet extraction.
   * Privacy policy enforcement:
   * - Requires consentHealthData === true from the client.
   * - When consentAiImprovement === false (or true), the server NEVER stores or persists
   *   the uploaded image on disk or in any database; it processes in memory and discards immediately.
   */
  app.post('/api/read-ultrasound', async (req, res) => {
    try {
      const { imageBase64, mimeType, consentHealthData, consentAiImprovement } = req.body || {};

      if (!consentHealthData) {
        res.status(403).json({
          error:
            'Mẹ cần đồng ý cho phép xử lý dữ liệu sức khỏe thai kỳ trước khi sử dụng tính năng đọc phiếu siêu âm.',
        });
        return;
      }

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'Không tìm thấy dữ liệu ảnh phiếu siêu âm.' });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error:
            'Chưa cấu hình khóa kết nối Gemini trên máy chủ (Settings > Secrets > GEMINI_API_KEY).',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const cleanBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;

      const promptText = `Bạn là công cụ đọc chữ quang học (OCR) cho phiếu siêu âm thai bằng tiếng Việt/tiếng Anh.
Quy tắc bắt buộc:
1. Chỉ trích xuất các con số được IN hoặc VIẾT rõ trên phiếu siêu âm. TUYỆT ĐỐI KHÔNG suy đoán, KHÔNG tự tính toán thêm, KHÔNG đưa ra nhận xét hay chẩn đoán y khoa.
2. Trường nào không thấy hoặc không đọc được trên phiếu thì trả về null.
3. Với các chỉ số sinh trắc thai nhi (BPD, HC, AC, FL): đơn vị chuẩn trả về là mm. Nếu trên phiếu ghi đơn vị là cm (ví dụ BPD 7.1 cm), hãy quy đổi về mm (71) và ghi rõ trong trường note của mục đó: "Phiếu ghi đơn vị cm, đã quy đổi sang mm. Mẹ kiểm tra lại với phiếu nhé." Nếu phiếu không ghi rõ đơn vị, ghi trong note: "Phiếu không ghi đơn vị. Mẹ xác nhận đơn vị trên phiếu nhé."
4. Với trường nào chữ bị mờ, nhòe, khó phân biệt (confidence < 0.8), hãy ghi rõ câu giải thích bằng tiếng Việt thân thiện trong note (ví dụ: "Chữ trên ảnh bị mờ. Mẹ xem lại số trên phiếu nhé.").
5. Danh sách key chuẩn trong mảng fields: "examDate" (YYYY-MM-DD), "gaWeeks", "gaDays", "bpdMm", "hcMm", "acMm", "flMm", "efwGrams", "fetalHeartRate", "afiCm".`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType || 'image/jpeg',
                data: cleanBase64,
              },
            },
            {
              text: promptText,
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              examDate: {
                type: Type.STRING,
                nullable: true,
                description: 'Ngày khám định dạng YYYY-MM-DD nếu đọc được, hoặc null',
              },
              gaWeeks: {
                type: Type.NUMBER,
                nullable: true,
                description: 'Tuần tuổi thai ghi trên phiếu, hoặc null',
              },
              gaDays: {
                type: Type.NUMBER,
                nullable: true,
                description: 'Số ngày lẻ tuổi thai ghi trên phiếu, hoặc null',
              },
              bpdMm: {
                type: Type.NUMBER,
                nullable: true,
                description: 'Đường kính lưỡng đỉnh BPD tính bằng mm, hoặc null',
              },
              hcMm: {
                type: Type.NUMBER,
                nullable: true,
                description: 'Chu vi đầu HC tính bằng mm, hoặc null',
              },
              acMm: {
                type: Type.NUMBER,
                nullable: true,
                description: 'Chu vi bụng AC tính bằng mm, hoặc null',
              },
              flMm: {
                type: Type.NUMBER,
                nullable: true,
                description: 'Chiều dài xương đùi FL tính bằng mm, hoặc null',
              },
              efwGrams: {
                type: Type.NUMBER,
                nullable: true,
                description: 'Ước lượng cân nặng thai nhi EFW tính bằng gram, hoặc null',
              },
              fetalHeartRate: {
                type: Type.NUMBER,
                nullable: true,
                description: 'Nhịp tim thai tính bằng lần/phút, hoặc null',
              },
              afiCm: {
                type: Type.NUMBER,
                nullable: true,
                description: 'Chỉ số nước ối AFI tính bằng cm, hoặc null',
              },
              unitsDetected: {
                type: Type.OBJECT,
                properties: {
                  bpd: { type: Type.STRING, nullable: true },
                  hc: { type: Type.STRING, nullable: true },
                  ac: { type: Type.STRING, nullable: true },
                  fl: { type: Type.STRING, nullable: true },
                  efw: { type: Type.STRING, nullable: true },
                  afi: { type: Type.STRING, nullable: true },
                },
              },
              fields: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    key: { type: Type.STRING },
                    value: { type: Type.STRING, nullable: true },
                    confidence: { type: Type.NUMBER },
                    note: { type: Type.STRING, nullable: true },
                  },
                  required: ['key', 'confidence'],
                },
              },
            },
            required: ['fields', 'unitsDetected'],
          },
        },
      });

      // Privacy guarantee: If consentAiImprovement is false, image data is never logged or retained after processing.
      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        ...parsed,
        retainedForAiImprovement: Boolean(consentAiImprovement) && false,
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Lỗi không xác định khi đọc phiếu siêu âm.';
      res.status(500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*all', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`An Tam server running on http://localhost:${PORT}`);
  });
}

startServer();
