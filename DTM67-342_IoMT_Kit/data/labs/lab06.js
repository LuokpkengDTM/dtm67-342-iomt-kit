/*
 * DTM67-342 IoMT Offline Exam Kit — Lab 6 Metadata
 */
(function () {
  'use strict';
  if (!window.IOMT_KIT || !window.IOMT_KIT.registerLab) return;

  window.IOMT_KIT.registerLab({
    id: 6,
    code: 'Lab 6',
    folderName: 'DTM67-342_Lab6_IoMT',
    title: 'Lab 6: Motion, Proximity and Tilt Sensing for IoMT',
    shortTitle: 'Ultrasonic, PIR & Tilt',
    category: 'Motion, Proximity & Tilt',
    status: 'completed',
    board: 'NodeMCU 1.0 (ESP-12E Module)',
    baudRate: 115200,
    summary: 'การติดตามบริเวณข้างเตียงจำลองด้วย 3 เซนเซอร์: วัดระยะ Ultrasonic HC-SR04 พร้อมวงจรแบ่งแรงดัน ECHO (2.2 kΩ / 3.3 kΩ ลด 5V → 3.0V) และตรวจ NO_ECHO, ตรวจจับการเคลื่อนไหว PIR HC-SR501 (Warm-up 60s + Time Delay), ตรวจแนวเอียง Tilt Switch SW-520D (INPUT_PULLUP + Debounce 80 ms) และบูรณาการแจ้งเตือนรวม Near < 60 cm AND (PIR OR Tilt) ค้าง ≥ 750 ms พร้อมรับทราบ ACK (A) และจับแนวอ้างอิงใหม่ (C)',
    pinsUsed: [
      { pin: 'VV', gpio: '5V USB', role: '5V Supply (ราง L+/R+)', device: 'HC-SR04 VCC & PIR HC-SR501 VCC', color: '#dc2626' },
      { pin: 'GND', gpio: 'GROUND', role: 'Common GND (ราง L-/R-)', device: 'เชื่อมร่วมทุกเซนเซอร์, Divider 3.3kΩ, LEDs, Buzzer', color: '#1e293b' },
      { pin: 'D5', gpio: 'GPIO14', role: 'HC-SR04 TRIG (Output)', device: 'HC-SR04 Ultrasonic (j18)', color: '#ea580c' },
      { pin: 'D6', gpio: 'GPIO12', role: 'HC-SR04 ECHO 3.0V (Input)', device: 'จุดกึ่งกลาง Divider R1=2.2kΩ / R2=3.3kΩ (a19)', color: '#ca8a04' },
      { pin: 'D7', gpio: 'GPIO13', role: 'PIR OUT (3.3V Digital)', device: 'PIR HC-SR501 Motion Sensor', color: '#9333ea' },
      { pin: 'D2', gpio: 'GPIO4', role: 'Tilt Switch (INPUT_PULLUP)', device: 'Tilt Switch SW-520D (e13–e15)', color: '#2563eb' },
      { pin: 'D1', gpio: 'GPIO5', role: 'Red LED (+ 330 Ω)', device: 'ALERT กะพริบ 250ms / SENSOR_FAULT ติดค้าง', color: '#e11d48' },
      { pin: 'D8', gpio: 'GPIO15', role: 'Green LED (+ 330 Ω)', device: 'READY/WARMUP ติดสว่าง (ดึง LOW ตอนบูต ปลอดภัย)', color: '#059669' },
      { pin: 'D0', gpio: 'GPIO16', role: 'Active Buzzer (2-Pin)', device: 'ดัง ~0.8 วินาที (800 ms) เมื่อเริ่ม ALERT', color: '#0891b2' }
    ],
    libraries: [
      { name: 'ESP8266 Core (Built-in)', header: 'Arduino.h', author: 'ESP8266 Community (ไม่ต้องลงเพิ่ม)', required: true }
    ],
    serialCommands: [
      { cmd: 'C', desc: 'Lab 6.3 & 6.4: บันทึกสถานะ Tilt ปัจจุบันเป็นแนวอ้างอิงใหม่ (Reference)', response: 'REFERENCE_CAPTURED / TILT_REFERENCE_CAPTURED' },
      { cmd: 'A', desc: 'Lab 6.4: รับทราบการแจ้งเตือน (ACK) ขณะอยู่ในสถานะ ALERT — ต้องเคลียร์เงื่อนไข ≥ 1s จึง Re-arm', response: 'ACK: condition must clear before re-alarm' }
    ],
    formulas: [
      {
        title: 'สูตรคำนวณระยะทาง Ultrasonic HC-SR04',
        formula: 's (cm) = Echo_us × 0.0343 / 2   |   ตัวอย่าง 2,915 µs → 49.99 ≈ 50.0 cm',
        note: 'Timeout 26,000 µs (echoUs == 0) ต้องรายงาน NO_ECHO / SENSOR_FAULT ห้ามตีความว่าเป็นระยะ 0 cm เด็ดขาด!'
      },
      {
        title: 'สูตรแบ่งแรงดันขา ECHO (Voltage Divider)',
        formula: 'V_D6 = 5.0 × 3.3k / (2.2k + 3.3k) = 3.00 V ≤ 3.3 V',
        note: 'R1 = 2.2 kΩ (แดง-แดง-แดง-ทอง) ต่อจาก ECHO → จุดกลาง D6; R2 = 3.3 kΩ (ส้ม-ส้ม-แดง-ทอง) ต่อจากจุดกลาง D6 → GND'
      },
      {
        title: 'เงื่อนไขแจ้งเตือนรวม (Sensor Fusion FSM — Lab 6.4)',
        formula: 'Warmed (≥60s) AND Near (<60cm) AND (PIR_HIGH OR TiltChanged) ค้าง ≥ 750ms → ALERT',
        note: 'Debounce Tilt = 80 ms • Buzzer ดัง 800 ms • Red LED กะพริบทุก 250 ms (ติดค้างเมื่อ SENSOR_FAULT) • Re-arm เมื่อเงื่อนไขหายต่อเนื่อง ≥ 1000 ms'
      }
    ],
    troubleshooting: [
      {
        symptom: 'HC-SR04 ขึ้น NO_ECHO ตลอดเวลา',
        cause: 'จ่ายไฟ 3V3 แทน 5V (VV), สลับสาย TRIG (D5)/ECHO (D6), วาง R1/R2 ผิดแถว หรือวัตถุเอียง/นิ่มดูดซับเสียง',
        fix: 'เช็ก VCC เข้า VV (5V), เช็ก R1 (2.2kΩ) คร่อม f19→e19, R2 (3.3kΩ) d19→d22→GND, สาย D6 เสียบที่ a19 และวางวัตถุผิวเรียบตั้งฉากที่ 30 cm'
      },
      {
        symptom: 'PIR ขึ้น MOTION/HIGH ค้างนานผิดปกติ',
        cause: 'ตัวปรับ Time-Delay หมุนตามเข็มนาฬิกา (CW) ไว้สูง หรืออยู่ในช่วง Warm-up 60 วินาทีแรก',
        fix: 'หมุน Time-Delay ทวนเข็ม (CCW) ไปต่ำสุด (~3–5 วินาที) และรอให้พ้นช่วง Warm-up 60 วินาทีโดยไม่เคลื่อนไหวหน้าโดม'
      },
      {
        symptom: 'ส่งคำสั่ง A แล้วไม่มีข้อความ ACK',
        cause: 'ระบบยังไม่ได้เข้าสถานะ ALERT (alarmLatched == false) หรือ Baud Rate ไม่ตรง 115200',
        fix: 'ทำให้เงื่อนไข Near<60 + (PIR หรือ Tilt) ค้างเกิน 750 ms จนขึ้น STATE=ALERT ก่อน แล้วจึงส่งตัวอักษร A'
      },
      {
        symptom: 'Tilt Switch ขึ้น OPEN/CLOSED สลับกับตัวอย่าง',
        cause: 'ทิศทางเริ่มต้นของลูกบอลโลหะภายในสวิตช์ต่างกันตามแนววาง',
        fix: 'วางในแนวอ้างอิงที่ต้องการแล้วส่งคำสั่ง C (REFERENCE_CAPTURED) เพราะโค้ดเทียบการเปลี่ยนสถานะจาก Reference'
      }
    ],
    examTips: [
      'HC-SR04 ECHO ส่งลอจิก 5V ต้องผ่าน Voltage Divider 2.2 kΩ / 3.3 kΩ เหลือ 3.0V ก่อนเข้า D6 เสมอ และถ้า echoUs == 0 คือ NO_ECHO / SENSOR_FAULT ไม่ใช่ระยะ 0 cm!',
      'สูตรออกสอบชัวร์: s(cm) = Echo_us × 0.0343 / 2 (เช่น 2,915 µs = 49.99 ≈ 50.0 cm)',
      'PIR HC-SR501 ตรวจจับการเปลี่ยนแปลงรังสีอินฟราเรดความร้อน มี Warm-up 60s และ Time-Delay ค้าง HIGH; ส่วน Tilt Switch ตรวจแนวเอียงทางกลแบบ 2 สถานะ (OPEN/CLOSED) ใช้ INPUT_PULLUP กันขา Floating และ Debounce 80 ms กัน Switch Bounce',
      'ตัวอย่าง False Alert ของ Near AND (PIR OR Tilt): พยาบาล/ญาติเดินเข้ามาใกล้เตียง (<60 cm), สัตว์เลี้ยง/ลมร้อนผ่าน PIR ขณะมีสิ่งของบังหน้า Ultrasonic, หรือโต๊ะสั่นจน Tilt เปลี่ยนสถานะ',
      'เหตุผลที่ใช้เป็นระบบตรวจจับการหกล้มจริงไม่ได้: เซนเซอร์เกรดศึกษามี False Alarm / Missed Event สูง (ไม่วัดมุม/ความเร่ง 3 แกน), ไม่มี UPS/Fault Coverage ครบ และไม่ผ่านมาตรฐานเครื่องมือแพทย์ (IEC 60601 / ISO 14971)'
    ],
    paths: {
      guide3d: '../DTM67-342_Lab6_IoMT/Lab6_3D_Wiring_Guide.html',
      referenceMd: '../DTM67-342_Lab6_IoMT/Lab6_Reference_Guide.md'
    },
    networkConfig: null
  });
})();
