/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 2.2: External Interrupt and Debouncing (Code 2)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor: 115200 baud
 *   - ไม่ต้องติดตั้ง Library เพิ่มเติม
 *
 * วงจรที่ใช้: โหมด 2.1 / 2.2 (วงจรเดิมจาก Lab 2.1 โดย Buzzer ยังคงปิดเสียง)
 *   - NodeMCU D5 (GPIO14) -> Switch (INPUT_PULLUP, Interrupt FALLING) -> GND
 *   - NodeMCU D6 (GPIO12) -> R1 (330 โอห์ม) -> LED แดง (+) -> GND (-)
 *   - NodeMCU D7 (GPIO13) -> R2 (330 โอห์ม) -> LED เขียว (+) -> GND (-)
 *   - NodeMCU D0 (GPIO16) -> BUZZER_PIN (ปิด LOW ตลอดเวลาในแลปนี้)
 *
 * หมายเหตุจากโค้ดต้นฉบับใบแลปหน้า 5:
 *   - ปรับชื่อตัวแปร lastAcceptedMS ให้เป็น lastAcceptedMs ตรงกับการประกาศทุกจุดเพื่อให้ C++ คอมไพล์ผ่าน
 *   - ISR ใช้ IRAM_ATTR เพื่อเก็บในหน่วยความจำ IRAM ของ ESP8266 และตั้งค่า flag เท่านั้น
 */

const uint8_t BUTTON_PIN = D5;
const uint8_t RED_PIN = D6;
const uint8_t GREEN_PIN = D7;
const uint8_t BUZZER_PIN = D0;
const unsigned long DEBOUNCE_MS = 150;
const unsigned long EVENT_LED_MS = 400;

volatile bool irqPending = false;
unsigned long lastAcceptedMs = 0;
unsigned long eventLedUntilMs = 0;
unsigned long eventCount = 0;

void IRAM_ATTR onButtonFalling() {
  irqPending = true;
}

void setup() {
  Serial.begin(115200);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(RED_PIN, LOW);
  digitalWrite(GREEN_PIN, HIGH);
  lastAcceptedMs = millis() - DEBOUNCE_MS;
  attachInterrupt(digitalPinToInterrupt(BUTTON_PIN),
                  onButtonFalling, FALLING);
  Serial.println("Lab2.2 ready: interrupt on FALLING edge");
}

void loop() {
  bool observedEvent;
  noInterrupts();
  observedEvent = irqPending;
  irqPending = false;
  interrupts();

  unsigned long now = millis();
  if (observedEvent &&
      (now - lastAcceptedMs >= DEBOUNCE_MS) &&
      digitalRead(BUTTON_PIN) == LOW) {
    lastAcceptedMs = now;
    eventCount++;
    eventLedUntilMs = now + EVENT_LED_MS;
    Serial.print("EVENT #");
    Serial.print(eventCount);
    Serial.print(" at ");
    Serial.print(now);
    Serial.println(" ms");
  }

  bool redOn = ((long)(eventLedUntilMs - now) > 0);
  digitalWrite(RED_PIN, redOn ? HIGH : LOW);
  digitalWrite(GREEN_PIN, redOn ? LOW : HIGH);
}
