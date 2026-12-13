/*
 * DTM67-342 IoMT Offline Exam Kit — Lab 4 Metadata
 */
(function () {
  'use strict';
  if (!window.IOMT_KIT || !window.IOMT_KIT.registerLab) return;

  window.IOMT_KIT.registerLab({
    id: 4,
    code: 'Lab 4',
    folderName: 'DTM67-342_Lab4_IoMT',
    title: 'Lab 4: I2C Communication and Display Interface for IoMT',
    shortTitle: 'I2C OLED & LCD 16×2',
    category: 'I2C & Displays',
    status: 'completed',
    board: 'NodeMCU 1.0 (ESP-12E Module)',
    baudRate: 115200,
    summary: 'การสื่อสารบัส I2C (Wire.begin(D2, D1)), สแกนหา Address อุปกรณ์ (OLED 0x3C/0x3D, LCD 0x27/0x3F), แสดงผลกราฟิกและค่าแสง LDR พร้อม Calibration (D/B/R) บน OLED SSD1306 128×64 และการวัดแรงดัน VR 5kΩ บน LCD 16×2 ที่ใช้แหล่งจ่าย 5V แยก HW-228 + Common GND',
    pinsUsed: [
      { pin: 'D2', gpio: 'GPIO4', role: 'I2C SDA (Serial Data)', device: 'OLED SSD1306 / LCD 16x2 Backpack', color: '#2563eb' },
      { pin: 'D1', gpio: 'GPIO5', role: 'I2C SCL (Serial Clock)', device: 'OLED SSD1306 / LCD 16x2 Backpack', color: '#16a34a' },
      { pin: 'A0', gpio: 'ADC0', role: 'Analog Input (แถว 15)', device: 'LDR Module (4.3) หรือ VR 5kΩ (4.4) ผ่าน 1k+10k', color: '#eab308' },
      { pin: '3V3', gpio: 'POWER', role: '3.3V Supply', device: 'OLED VCC, LDR VCC, VR 5k ขาซ้าย', color: '#dc2626' },
      { pin: 'GND', gpio: 'GROUND', role: 'Common GND', device: 'เชื่อมร่วม NodeMCU + HW-228 + LCD + Divider', color: '#1e293b' }
    ],
    libraries: [
      { name: 'Adafruit SSD1306', header: 'Adafruit_SSD1306.h', author: 'Adafruit', required: true },
      { name: 'Adafruit GFX Library', header: 'Adafruit_GFX.h', author: 'Adafruit', required: true },
      { name: 'Adafruit BusIO', header: 'Adafruit_I2CDevice.h', author: 'Adafruit (Dependency)', required: true },
      { name: 'LiquidCrystal_I2C', header: 'LiquidCrystal_I2C.h', author: 'Martin Kubovčík / Frank de Brabander', required: true }
    ],
    serialCommands: [
      { cmd: 'D', desc: 'Lab 4.3: บันทึกจุดปรับเทียบมืด (DARK ADC) ขณะปิดหน้า LDR', response: 'DARK ADC = ...' },
      { cmd: 'B', desc: 'Lab 4.3: บันทึกจุดปรับเทียบสว่าง (BRIGHT ADC) ขณะส่องไฟที่ LDR', response: 'BRIGHT ADC = ...' },
      { cmd: 'R', desc: 'Lab 4.3: รีเซ็ตค่าปรับเทียบกลับไปโหมด CALIBRATE', response: 'Calibration reset' }
    ],
    formulas: [
      {
        title: 'เกณฑ์สถานะแสง Lab 4.3 (OLED + LDR)',
        formula: 'MIN_CAL_SPAN = |BRIGHT - DARK| >= 20  |  DIM: Light < 30.0%  |  NORMAL: Light >= 30.0%',
        note: 'สูตร (adc - dark) / (bright - dark) ใช้ได้ทั้งโมดูล LDR ที่ค่า ADC เพิ่มขึ้นหรือลดลงเมื่อสว่าง (เครื่องหมายลบตัดกันเอง!)'
      },
      {
        title: 'เกณฑ์แรงดันและ Bar Graph 8 ช่อง Lab 4.4 (LCD + VR 5k)',
        formula: 'V_A0 = ADC × 3.20 / 1023.0  |  LOW < 1.00V | NORMAL 1.00–1.99V | HIGH >= 2.00V',
        note: 'เพดานแรงดันสูงสุดที่มัลติมิเตอร์วัดได้ ≈ 2.90–3.00 V (ไม่ใช่ 3.30 V) เพราะผ่าน R1=1kΩ + R2=10kΩ'
      }
    ],
    troubleshooting: [
      {
        symptom: 'I2C Scanner ขึ้น No I2C device found',
        cause: 'สลับสาย SDA (D2) กับ SCL (D1), สายหลวม, ลืมเรียก Wire.begin(D2, D1) หรือลืมต่อ Common GND',
        fix: 'เช็ก D2→SDA, D1→SCL, ตรวจไฟเลี้ยง (OLED 3.3V / LCD 5V) และรัน Bench_QuickCheck กด [I] ยืนยัน'
      },
      {
        symptom: 'จอ OLED มืดสนิท / ขึ้น OLED init failed',
        cause: 'Address ไม่ตรง (0x3C vs 0x3D) หรือขา VCC/GND บนบอร์ด OLED สลับด้านจากรูปตัวอย่าง',
        fix: 'สแกน I2C ก่อนเสมอแล้วแก้ OLED_ADDR ให้ตรง และอ่านฉลากสกรีนหน้าจอ OLED จริงทุกครั้ง'
      },
      {
        symptom: 'จอ LCD 16×2 ไฟพื้นหลังติดแต่ไม่เห็นตัวอักษร หรือขึ้นบล็อกขาวเต็มแถวบน',
        cause: 'ปรับ Contrast ด้านหลังไม่เหมาะสม หรือ Address 0x27/0x3F ไม่ตรง หรือลืมต่อ Common GND จาก HW-228',
        fix: 'ใช้ไขควงหมุนปุ่ม Contrast สีฟ้าหลังโมดูล I2C ช้า ๆ, เช็ก Common GND และยืนยัน LCD_ADDRESS'
      },
      {
        symptom: 'Lab 4.4 คอมไพล์ Error ฟ้อง lcd.init() ไม่มีอยู่จริง',
        cause: 'ติดตั้งไลบรารี LiquidCrystal_I2C ผิดเวอร์ชัน หรือมีโฟลเดอร์เก่าชนกันใน libraries/',
        fix: 'ลบโฟลเดอร์ LiquidCrystal_I2C ตัวเก่าออก แล้วติดตั้ง LiquidCrystal_I2C โดย Martin Kubovčík / Frank de Brabander'
      }
    ],
    examTips: [
      '4 ฟังก์ชันหลัก OLED: clearDisplay() ล้าง Frame Buffer ใน RAM → setCursor(x,y) ตั้งพิกัด → print() เขียนลง RAM → display() ส่งเฟรมผ่าน I2C ขึ้นจอจริง (ลืม display() = จอไม่อัปเดต!)',
      'SDA = สายข้อมูลสองทิศทาง (D2), SCL = สายสัญญาณนาฬิกาจาก Master (D1) — แชร์บัสหลายอุปกรณ์ได้ถ้า Address ไม่ซ้ำ',
      'บอร์ด HW-228 สีฟ้า: ใช้เฉพาะชุดซ้าย (5V OUT / GND), ปล่อยว่าง 3V3 OUT, ห้ามเสียบชุดขวา DC-IN/OUT (9–12V!) และต้องเชื่อม Common GND เสมอ',
      'เหตุผลที่ V_A0 คำนวณจากโปรแกรมต่างจากมัลติมิเตอร์เล็กน้อย (0.02–0.15V): ค่า ADC_FULL_SCALE_V=3.20 เป็นค่าประมาณกลาง, ความคลาดเคลื่อนตัวต้านทานภายใน 220k/100k และ Quantization Error'
    ],
    paths: {
      guide3d: '../DTM67-342_Lab4_IoMT/Lab4_3D_Wiring_Guide.html',
      referenceMd: '../DTM67-342_Lab4_IoMT/Lab4_Reference_Guide.md'
    },
    networkConfig: null
  });
})();
