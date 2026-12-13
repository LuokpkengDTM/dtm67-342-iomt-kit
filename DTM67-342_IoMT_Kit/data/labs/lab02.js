/*
 * DTM67-342 IoMT Offline Exam Kit — Lab 2 Metadata
 */
(function () {
  'use strict';
  if (!window.IOMT_KIT || !window.IOMT_KIT.registerLab) return;

  window.IOMT_KIT.registerLab({
    id: 2,
    code: 'Lab 2',
    folderName: 'DTM67-342_Lab2_IoMT',
    title: 'Lab 2: Digital Input/Output and Interrupt for IoMT',
    shortTitle: 'Button ISR & Nurse Call',
    category: 'Digital I/O & Interrupt',
    status: 'completed',
    board: 'NodeMCU 1.0 (ESP-12E Module)',
    baudRate: 115200,
    summary: 'เปรียบเทียบ Polling กับ External Interrupt (IRAM_ATTR + FALLING + Debounce 150 ms), การใช้ INPUT_PULLUP ป้องกันขา Floating และสร้างต้นแบบระบบ Nurse Call แบบ Latching Alert ที่ต้องรับทราบเหตุด้วยคำสั่ง ACK (A) และตรวจสถานะ (S)',
    pinsUsed: [
      { pin: 'D5', gpio: 'GPIO14', role: 'Push Button (INPUT_PULLUP + ISR)', device: 'Tactile Switch 4-Pin (e10/f10 - e12/f12)', color: '#f97316' },
      { pin: 'D6', gpio: 'GPIO12', role: 'Red Alert LED (+ 330 Ω)', device: 'Red LED (Rows 16–22)', color: '#dc2626' },
      { pin: 'D7', gpio: 'GPIO13', role: 'Green Ready LED (+ 330 Ω)', device: 'Green LED (Rows 24–30)', color: '#16a34a' },
      { pin: 'D0', gpio: 'GPIO16', role: 'Active Buzzer Output (Lab 2.3)', device: 'Active Buzzer (Rows 2–5)', color: '#0284c7' },
      { pin: 'GND', gpio: 'GROUND', role: 'Common Ground (L-)', device: 'Button, LEDs, Buzzer', color: '#1e293b' }
    ],
    libraries: [],
    serialCommands: [
      { cmd: 'S', desc: 'Lab 2.3: ขอดูสถานะระบบปัจจุบัน (และส่ง Heartbeat อัตโนมัติทุก 10 วินาที)', response: 'STATUS,state=WAITING_FOR_ACK,call_count=1,active_id=1,wait_ms=...' },
      { cmd: 'A', desc: 'Lab 2.3: รับทราบเหตุ (ACK) ปิดไฟแดงกะพริบ/Buzzer และคืนสถานะ READY', response: 'ACK,id=1,wait_ms=...' }
    ],
    formulas: [
      {
        title: 'Non-Blocking LED Blink (Lab 2.3)',
        formula: 'bool redOn = (((now - callStartedMs) / 500) % 2 == 0);',
        note: 'กะพริบไฟแดงทุก 500 ms โดยไม่ใช้ delay() เพื่อให้รับคำสั่ง Serial A/S และปุ่มกดได้ทันที'
      },
      {
        title: 'จังหวะเวลาสำคัญของ Nurse Call',
        formula: 'DEBOUNCE=150ms | EVENT_LED=400ms | RED_BLINK=500ms | BUZZER=1500ms | HEARTBEAT=10000ms',
        note: 'เมื่อกดปุ่มเกิด CALL จะล็อกสถานะ WAITING_FOR_ACK (Latching) แม้มือจะปล่อยปุ่มแล้ว จนกว่าจะส่ง A'
      }
    ],
    troubleshooting: [
      {
        symptom: 'ยังไม่ได้กดปุ่มแต่ไฟแดงติดค้าง / ขึ้น PRESSED ตลอดเวลา',
        cause: 'เสียบปุ่ม Tactile 4 ขาหมุนผิดทิศ 90° ทำให้ขาที่เชื่อมถึงกันภายในช็อต D5 ลง GND ตลอดเวลา',
        fix: 'หมุนปุ่ม 90° ให้ขาที่งุ้มหันคร่อมร่องกลาง Breadboard (e10/f10 และ e12/f12) หรือต่อสายที่มุมทแยงตรงข้ามกัน'
      },
      {
        symptom: 'LED ไม่ติดแต่ Serial Monitor แสดงสถานะเปลี่ยนถูกต้อง',
        cause: 'เสียบ LED กลับขั้ว หรือเสียบขาคนละแถวกับตัวต้านทาน 330 Ω',
        fix: 'เช็กขายาว (+) อยู่แถวเดียวกับตัวต้านทาน (b20/b28) และขาสั้น/ขอบเรียบ (-) ต่อลงราง GND (b22/b30)'
      },
      {
        symptom: 'Lab 2.3 ไฟแดงติดค้างไม่กะพริบเมื่อเกิด CALL',
        cause: 'ลืมเรียก updateIndicators(millis()) ทุกรอบ loop() หรือตกบรรทัด callIrqPending = false; ใน Critical Section',
        fix: 'ใช้ไฟล์ Lab2_3_NurseCall_Ack.ino ที่เติม callIrqPending = false; เรียบร้อยแล้ว และตรวจว่า loop() ไม่มี delay() ยาว'
      },
      {
        symptom: 'บอร์ดรีเซ็ตเอง (WDT Reset / Exception) เมื่อกดปุ่ม Interrupt',
        cause: 'ลืมใส่ IRAM_ATTR หน้าฟังก์ชัน ISR หรือเผลอเรียก Serial.println() / delay() ภายใน ISR',
        fix: 'ใส่ IRAM_ATTR void onButtonFalling() และให้ ISR ทำแค่ตั้งค่า volatile bool flag = true; เท่านั้น'
      }
    ],
    examTips: [
      'INPUT_PULLUP เปิดตัวต้านทานดึงไฟขึ้นภายในเพื่อกันขา Floating — ตอนปล่อยปุ่มอ่านได้ HIGH (1), ตอนกดปุ่มอ่านได้ LOW (0) แบบ Active-LOW',
      'ห้ามใช้ Serial.println() หรือ delay() ใน ISR เพราะอาจเกิด Deadlock และ WDT Reset; ให้ตั้ง volatile flag แล้วอ่านใน loop() ภายใต้ noInterrupts() / interrupts()',
      'ห้ามใช้ D0 (GPIO16) ทำ attachInterrupt() และหลีกเลี่ยง D3/D4/D8 เพราะเป็นขา Boot-strapping',
      'ถ้าโจทย์สอบรวมปุ่มกด (Lab 2) เข้ากับ DHT11 (Lab 5) ทั้งคู่จะชนกันที่ D5! ต้องย้ายปุ่มไป D6/D7 หรือขาว่างที่รองรับ Interrupt',
      'ระบบ Nurse Call ต้อง Latching ค้างไว้จนกว่าจะได้รับ ACK เพราะผู้ป่วยอาจกดแล้วหมดแรงปล่อยมือ'
    ],
    paths: {
      guide3d: '../DTM67-342_Lab2_IoMT/Lab2_3D_Wiring_Guide.html',
      referenceMd: '../DTM67-342_Lab2_IoMT/Lab2_Reference_Guide.md'
    },
    networkConfig: null
  });
})();
