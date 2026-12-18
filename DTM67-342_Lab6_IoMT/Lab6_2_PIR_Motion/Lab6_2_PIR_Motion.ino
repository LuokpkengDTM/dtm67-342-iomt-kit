/*
 * DTM67-342 Internet of Things for Medical Application (IoMT)
 * Lab 6.2: PIR Motion Event Detection (HC-SR501)
 *
 * บอร์ด: NodeMCU 1.0 (ESP-12E Module) | Serial Monitor: 115200 baud
 * การต่อสาย (อ้างอิงผัง 5.2 และ Lab6_3D_Wiring_Guide.html โหมด 5.2):
 *   - PIR HC-SR501 VCC -> NodeMCU VV (5V USB)
 *   - PIR HC-SR501 OUT -> NodeMCU D7 (GPIO13)  [เอาต์พุตเป็นลอจิก 3.3V โดยตรง]
 *   - PIR HC-SR501 GND -> NodeMCU GND
 * หมายเหตุ: หลังจ่ายไฟต้องรอช่วงปรับตัว (Warm-up) ประมาณ 60 วินาที
 */

const uint8_t PIR_PIN = D7;
const unsigned long WARMUP_MS = 60000UL; // หน่วงเวลารอ PIR ปรับสภาพ 60 วินาที

bool lastState = false;
unsigned long lastStatusMs = 0;

void setup() {
  Serial.begin(115200);
  pinMode(PIR_PIN, INPUT);
  Serial.println("Lab 6.2 | PIR warm-up 60 seconds");
}

void loop() {
  unsigned long now = millis();

  // ช่วง Warm-up 60 วินาทีแรก: รายงานทุก 5 วินาทีและยังไม่ประเมินการเคลื่อนไหว
  if (now < WARMUP_MS) {
    if (now - lastStatusMs >= 5000UL) {
      lastStatusMs = now;
      Serial.println("WARMUP: wait before testing");
    }
    delay(20);
    return;
  }

  // อ่านสถานะ Digital HIGH/LOW และรายงานเฉพาะเมื่อสถานะเปลี่ยน
  bool current = digitalRead(PIR_PIN) == HIGH;
  if (current != lastState) {
    lastState = current;
    Serial.print("t_ms = "); Serial.print(now);
    Serial.print(" | PIR = ");
    Serial.println(current ? "MOTION/HIGH" : "NO_MOTION/LOW");
  }
  delay(30);
}
