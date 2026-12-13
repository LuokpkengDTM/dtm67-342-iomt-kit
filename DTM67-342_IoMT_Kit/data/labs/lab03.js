/*
 * DTM67-342 IoMT Offline Exam Kit — Lab 3 Metadata
 */
(function () {
  'use strict';
  if (!window.IOMT_KIT || !window.IOMT_KIT.registerLab) return;

  window.IOMT_KIT.registerLab({
    id: 3,
    code: 'Lab 3',
    folderName: 'DTM67-342_Lab3_IoMT',
    title: 'Lab 3: Analog Signal Acquisition and Light Monitoring',
    shortTitle: 'LDR ADC & Moving Avg',
    category: 'Analog & ADC Filtering',
    status: 'completed',
    board: 'NodeMCU 1.0 (ESP-12E Module)',
    baudRate: 115200,
    summary: 'การอ่านสัญญาณแอนะล็อก 10-bit ผ่านขา A0 ด้วยวงจรแบ่งแรงดันป้องกัน (R1=1kΩ + LDR + R2=10kΩ), แปลงค่า ADC เป็นแรงดัน V_A0 และดัชนีแสงสัมพัทธ์ LightIndex %, และการกรองสัญญาณรบกวนด้วย Moving Average (WINDOW=10 vs 3)',
    pinsUsed: [
      { pin: 'A0', gpio: 'ADC0', role: 'Analog Input (จุดร่วมแถว 15)', device: 'Voltage Divider (R1 1kΩ + LDR + R2 10kΩ)', color: '#eab308' },
      { pin: '3V3', gpio: 'POWER', role: '3.3V Top Supply (a5)', device: 'เข้าขาบน R1 (1 kΩ) — ห้ามใช้ 5V!', color: '#dc2626' },
      { pin: 'GND', gpio: 'GROUND', role: 'Ground Reference (a21)', device: 'เข้าขาล่าง R2 (10 kΩ)', color: '#1e293b' }
    ],
    libraries: [],
    serialCommands: [
      { cmd: 'Monitor 115200', desc: 'Lab 3.1: อ่าน Raw ADC (0–1023)', response: 'ADC_raw=412' },
      { cmd: 'Monitor 115200', desc: 'Lab 3.2: แสดง ADC, Voltage (V) และ LightIndex (%)', response: 'ADC=400 V=1.25V LightIndex=50.0%' },
      { cmd: 'Plotter 115200', desc: 'Lab 3.3: เทียบกราฟ Raw_pct กับ Smoothed_pct (Circular Buffer MA)', response: 'Raw_pct:52.1\\tSmoothed_pct:49.8' }
    ],
    formulas: [
      {
        title: 'วงจรแบ่งแรงดัน (Voltage Divider) & เพดานปลอดภัย A0',
        formula: 'V_A0 = 3.3 × R2 / (R1 + R_LDR + R2)  |  V_A0,max = 3.3 × 10k / (1k + 10k) = 3.00 V ≤ 3.20 V',
        note: 'R1 (1 kΩ น้ำตาล-ดำ-แดง-ทอง) ป้องกันไม่ให้แรงดันเข้า A0 เกิน 3.20 V แม้แสงจ้าจน R_LDR ≈ 0 Ω'
      },
      {
        title: 'ความละเอียด ADC 10-bit ของ ESP8266',
        formula: 'ADC_Resolution = 3.20 V / 1023 ≈ 3.13 mV/step  |  V_A0 = ADC × 3.20 / 1023.0',
        note: '10-bit มี 1024 ระดับ (0–1023) เท่ากับ 1023 ช่วงขั้น'
      },
      {
        title: 'ดัชนีแสงสัมพัทธ์ 2 จุด (Relative Light Index)',
        formula: 'LightIndex(%) = 100 × (ADC - ADC_DARK) / (ADC_BRIGHT - ADC_DARK)',
        note: 'ตัวอย่าง: DARK=100, BRIGHT=700, ADC=400 → 100 × (300/600) = 50.0% (ไม่ใช่ 50 Lux!)'
      },
      {
        title: 'ตัวกรองค่าเฉลี่ยเคลื่อนที่ (Moving Average)',
        formula: 'y[n] = (1 / M) × Σ x[n - k]  (k = 0..M-1)',
        note: 'SAMPLE_MS=500ms: M=10 (5 วิ) เรียบมากแต่หน่วงสูง | M=3 (1.5 วิ) ตอบสนองไวแต่กราฟแกว่งกว่า'
      }
    ],
    troubleshooting: [
      {
        symptom: 'ค่า ADC ค้างที่ 0 หรือ 1023 ตลอดเวลา',
        cause: 'สาย A0 หลุด (Floating), ลืมต่อ 3V3/GND หรือสลับตำแหน่ง R1 (1 kΩ) กับ R2 (10 kΩ)',
        fix: 'เช็กแถบสี R1=น้ำตาล-ดำ-แดง-ทอง (e5→e9), LDR (d9→d15), R2=น้ำตาล-ดำ-ส้ม-ทอง (e15→e21) และสายเหลือง A0 ที่แถว 15'
      },
      {
        symptom: 'ค่า LightIndex % ติดลบหรือเกิน 100%',
        cause: 'ยังไม่ได้อัปเดตค่า ADC_DARK / ADC_BRIGHT ในโค้ดให้ตรงกับสภาพแสงห้องจริง หรือลืม constrain(pct, 0, 100)',
        fix: 'วัดค่ามืดสุด/สว่างสุดจาก Lab 3.2 มาใส่ในโค้ด Lab 3.3 และใช้ฟังก์ชัน clamp 0.0–100.0%'
      },
      {
        symptom: 'กราฟ Smoothed_pct ใน Lab 3.3 ตามหลังแสงจริงช้ามาก',
        cause: 'ใช้ WINDOW = 10 ที่ SAMPLE_MS = 500 ms ทำให้มีหน้าต่างเฉลี่ยยาวถึง 5 วินาที (เป็นพฤติกรรมปกติของ MA)',
        fix: 'ลด WINDOW เป็น 3 (1.5 วินาที) หากต้องการตอบสนองไวขึ้น โดยแลกกับความเรียบที่ลดลง'
      }
    ],
    examTips: [
      'LDR เปลี่ยนแสงเป็นความต้านทาน (ยิ่งสว่าง R_LDR ยิ่งลด → V_A0 เพิ่ม → ADC เพิ่ม) ต้องใช้ Voltage Divider แปลงเป็นแรงดันให้ขา A0 อ่าน',
      '50% LightIndex ไม่เท่ากับ 50 Lux เพราะเป็นสเกลสัมพัทธ์ 2 จุดและ R_LDR ไม่เป็นเชิงเส้น (Non-linear) การวัด Lux ต้องสอบเทียบกับ Lux Meter หรือใช้เซนเซอร์ดิจิทัล BH1750',
      'จำความสัมพันธ์ Trade-off ของ Moving Average: M มาก = เรียบมาก + หน่วง (Lag) สูง | M น้อย = ไว + นอยส์เหลือเยอะ',
      'จำแถบสี R1=1kΩ (น้ำตาล-ดำ-แดง-ทอง) และ R2=10kΩ (น้ำตาล-ดำ-ส้ม-ทอง) เพื่อกันต่อสลับวันสอบ'
    ],
    paths: {
      guide3d: '../DTM67-342_Lab3_IoMT/Lab3_3D_Wiring_Guide.html',
      referenceMd: '../DTM67-342_Lab3_IoMT/Lab3_Reference_Guide.md'
    },
    networkConfig: null
  });
})();
