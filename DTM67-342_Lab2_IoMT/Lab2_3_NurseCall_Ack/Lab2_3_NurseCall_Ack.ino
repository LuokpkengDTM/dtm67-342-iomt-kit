/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 2.3: Prototype Nurse Call System — Latching Alert & Acknowledgement (Code 3)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor: 115200 baud (เลือก Line ending เป็น "No line ending" หรือแบบที่ส่ง 'A'/'S' ได้)
 *
 * วงจรที่ใช้: โหมด 2.3 (วงจรเดิมจาก Lab 2.1 + เพิ่ม Active Buzzer ที่ D0)
 *   - NodeMCU D5 (GPIO14) -> Switch ปุ่มเรียกเจ้าหน้าที่ (INPUT_PULLUP, Interrupt FALLING) -> GND
 *   - NodeMCU D6 (GPIO12) -> R1 (330 โอห์ม) -> LED แดง (+) -> GND (-) [กะพริบทุก 500 ms เมื่อรอ ACK]
 *   - NodeMCU D7 (GPIO13) -> R2 (330 โอห์ม) -> LED เขียว (+) -> GND (-) [ติดค้างเมื่อ READY]
 *   - NodeMCU D0 (GPIO16) -> Active Buzzer (+) -> GND (-) [ดัง 1.5 วินาทีแรกเมื่อมี CALL ใหม่]
 *
 * คำสั่งทาง Serial Monitor:
 *   - 'S' หรือ 's' : แสดงสถานะปัจจุบัน (STATUS,state=...,call_count=...,uptime_ms=...)
 *   - 'A' หรือ 'a' : รับทราบเหตุการณ์ (ACK,id=...,wait_ms=...) และรีเซ็ตกลับสู่สถานะ READY
 *
 * หมายเหตุจากโค้ดต้นฉบับใบแลปหน้า 6:
 *   - เพิ่มบรรทัด `callIrqPending = false;` ภายในบล็อก noInterrupts()...interrupts()
 *     ตามหลัก ISR ที่ถูกต้อง (เช่นเดียวกับ Code 2) เพื่อป้องกัน flag ค้างเป็น true เมื่อกดปุ่มค้างไว้
 */

const uint8_t CALL_PIN = D5;
const uint8_t RED_PIN = D6;
const uint8_t GREEN_PIN = D7;
const uint8_t BUZZER_PIN = D0;

const unsigned long DEBOUNCE_MS = 150;
const unsigned long RED_BLINK_MS = 500;
const unsigned long BUZZER_ON_MS = 1500;
const unsigned long HEARTBEAT_MS = 10000;

volatile bool callIrqPending = false;
bool callActive = false;
unsigned long callCount = 0;
unsigned long callStartedMs = 0;
unsigned long lastAcceptedMs = 0;
unsigned long lastHeartbeatMs = 0;

void IRAM_ATTR onCallButton() {
  callIrqPending = true;
}

void printStatus() {
  Serial.print("STATUS,state=");
  Serial.print(callActive ? "WAITING_FOR_ACK" : "READY");
  Serial.print(",call_count=");
  Serial.print(callCount);
  Serial.print(",uptime_ms=");
  Serial.println(millis());
}

void handleSerial() {
  while (Serial.available() > 0) {
    char command = (char)Serial.read();
    if (command == 'A' || command == 'a') {
      if (callActive) {
        unsigned long acknowledgedAtMs = millis();
        Serial.print("ACK,id=");
        Serial.print(callCount);
        Serial.print(",wait_ms=");
        Serial.println(acknowledgedAtMs - callStartedMs);
        callActive = false;
      } else {
        Serial.println("INFO,no_active_call");
      }
    } else if (command == 'S' || command == 's') {
      printStatus();
    }
  }
}

void updateIndicators(unsigned long now) {
  if (callActive) {
    bool redOn = (((now - callStartedMs) / RED_BLINK_MS) % 2 == 0);
    digitalWrite(RED_PIN, redOn ? HIGH : LOW);
    digitalWrite(GREEN_PIN, LOW);
    bool buzzerOn = (now - callStartedMs < BUZZER_ON_MS);
    digitalWrite(BUZZER_PIN, buzzerOn ? HIGH : LOW);
  } else {
    digitalWrite(RED_PIN, LOW);
    digitalWrite(GREEN_PIN, HIGH);
    digitalWrite(BUZZER_PIN, LOW);
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(CALL_PIN, INPUT_PULLUP);
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(RED_PIN, LOW);
  digitalWrite(GREEN_PIN, HIGH);
  lastAcceptedMs = millis() - DEBOUNCE_MS;
  lastHeartbeatMs = millis();
  attachInterrupt(digitalPinToInterrupt(CALL_PIN),
                  onCallButton, FALLING);
  Serial.println("Lab 2.3 ready. Send A to ACK or S for status.");
  printStatus();
}

void loop() {
  bool observedCall;
  noInterrupts();
  observedCall = callIrqPending;
  callIrqPending = false;
  interrupts();

  unsigned long now = millis();
  if (observedCall &&
      (now - lastAcceptedMs >= DEBOUNCE_MS) &&
      (digitalRead(CALL_PIN) == LOW)) {
    lastAcceptedMs = now;
    if (!callActive) {
      callActive = true;
      callCount++;
      callStartedMs = now;
      Serial.print("CALL,id=");
      Serial.print(callCount);
      Serial.print(",t_ms=");
      Serial.println(now);
    } else {
      Serial.println("INFO,call_already_waiting_for_ack");
    }
  }

  handleSerial();
  updateIndicators(millis());

  if (millis() - lastHeartbeatMs >= HEARTBEAT_MS) {
    lastHeartbeatMs = millis();
    printStatus();
  }
}
