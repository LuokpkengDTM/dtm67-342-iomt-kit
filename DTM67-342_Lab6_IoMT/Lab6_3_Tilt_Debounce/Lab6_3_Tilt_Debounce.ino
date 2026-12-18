/*
 * DTM67-342 Internet of Things for Medical Application (IoMT)
 * Lab 6.3: Posture and Tilt Detection (Tilt Switch SW-520D + Debouncing 80 ms)
 *
 * บอร์ด: NodeMCU 1.0 (ESP-12E Module) | Serial Monitor: 115200 baud
 * การต่อสาย (อ้างอิงผัง 5.3 และ Lab6_3D_Wiring_Guide.html โหมด 5.3):
 *   - Tilt Switch ขาที่ 1 -> NodeMCU D2 (GPIO4) [เปิดใช้งาน INPUT_PULLUP]
 *   - Tilt Switch ขาที่ 2 -> NodeMCU GND
 * คำสั่ง Serial Monitor:
 *   - พิมพ์ 'C' หรือ 'c' แล้วกด Enter เพื่อบันทึกแนวอ้างอิง (Reference) ใหม่
 */

const uint8_t TILT_PIN = D2;
const unsigned long DEBOUNCE_MS = 80UL; // รอให้หน้าสัมผัสคงที่ >= 80 ms ป้องกัน Switch Bounce
const unsigned long REPORT_MS = 1000UL; // รายงานสถานะเป็นระยะทุก 1 วินาที

int rawState = HIGH;
int stableState = HIGH;
int referenceState = HIGH;
unsigned long rawChangedAt = 0;
unsigned long lastReport = 0;

void setup() {
  Serial.begin(115200);
  pinMode(TILT_PIN, INPUT_PULLUP);
  delay(100);
  rawState = stableState = referenceState = digitalRead(TILT_PIN);
  rawChangedAt = millis();
  Serial.println("Lab 6.3 | Tilt orientation / debounce");
  Serial.println("Send C to capture a new reference position");
}

void loop() {
  unsigned long now = millis();
  int current = digitalRead(TILT_PIN);

  // ตรวจจับการเปลี่ยนแปลงของสัญญาณดิบแล้วเริ่มนับเวลา Debounce ใหม่
  if (current != rawState) {
    rawState = current;
    rawChangedAt = now;
  }

  // ยอมรับสถานะใหม่เมื่อสัญญาณคงที่ต่อเนื่องอย่างน้อย DEBOUNCE_MS (80 ms)
  if (current == rawState && (now - rawChangedAt >= DEBOUNCE_MS) && stableState != rawState) {
    stableState = rawState;
    Serial.print("TILT_SWITCH = ");
    Serial.print(stableState == LOW ? "CLOSED" : "OPEN");
    Serial.print(" | CHANGED_FROM_REFERENCE = ");
    Serial.println(stableState != referenceState ? "YES" : "NO");
  }

  // รับคำสั่ง 'C' เพื่อบันทึกตำแหน่งปัจจุบันเป็น Reference ใหม่
  while (Serial.available()) {
    char c = Serial.read();
    if (c == 'C' || c == 'c') {
      referenceState = stableState;
      Serial.println("REFERENCE_CAPTURED");
    }
  }

  // แสดงสถานะปัจจุบันทุก 1 วินาที
  if (now - lastReport >= REPORT_MS) {
    lastReport = now;
    Serial.print("State = "); Serial.print(stableState == LOW ? "CLOSED" : "OPEN");
    Serial.print(" | Changed = "); Serial.println(stableState != referenceState ? "1" : "0");
  }
  delay(10);
}
