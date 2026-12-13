/*
 * ============================================================================
 * DTM67-342 IoMT Toolbox — Layer B (Module M02)
 * M02_Button_ISR_Debounce.ino : ปุ่มกด External Interrupt + Software Debounce
 * ============================================================================
 * Target Board : NodeMCU 1.0 (ESP-12E Module) | Serial: 115200 baud
 * Libraries    : ไม่ต้องใช้ไลบรารีเสริม (Standard ESP8266 Core)
 *
 * Pinout (Unified DTM67-342):
 *   - Push Button : ขาหนึ่งต่อ PIN_BTN (ค่าเริ่มต้น D5/GPIO14) อีกขาต่อ GND
 *                   ใช้ INPUT_PULLUP -> กด = LOW (ขอบขาลง FALLING)
 *
 * กฎเหล็ก ESP8266 Interrupt (ออกสอบบ่อย!):
 *   1) ฟังก์ชัน ISR ต้องมี `IRAM_ATTR` เสมอ มิฉะนั้นบอร์ดจะค้าง/รีเซ็ต (ISR not in IRAM)
 *   2) ห้ามเรียก Serial.print() หรือ delay() ใน ISR — ให้ตั้ง flag สั้นๆ เท่านั้น
 *   3) อ่านและล้าง flag ภายในบล็อก `noInterrupts()` ... `interrupts()` เพื่อป้องกัน Race Condition
 *   4) ห้ามใช้ D0 (GPIO16) ทำ Interrupt เด็ดขาด เพราะ ESP8266 ไม่รองรับ attachInterrupt บน GPIO16
 *   5) ถ้ารวมกับ DHT11 (ที่ใช้ D5) ให้ย้าย PIN_BTN ไป D6/D7 (ถ้าว่าง) หรือ D3 (ห้ามกดค้างตอนบูต)
 * ============================================================================
 */

// ===================== MODULE CONFIG =====================
#define PIN_BTN         D5     // เปลี่ยนเป็น D6/D7/D3 หาก D5 ถูกใช้โดย DHT11
const unsigned long BTN_DEBOUNCE_MS = 150UL;

// Compile-Time Guard: กันพลาดไม่ให้ใช้ D0 ทำ Interrupt
// (บน ESP8266 ค่า D0..D8 เป็น static const uint8_t จึงใช้ static_assert ตรวจค่า GPIO จริง)
static_assert(PIN_BTN != D0,
              "INVALID PIN: D0 (GPIO16) on ESP8266 does NOT support attachInterrupt()!");

// ===================== MODULE STATE =====================
volatile bool btnIrqPending = false;
unsigned long btnLastAcceptedMs = 0;
unsigned long btnPressCount = 0;

// ISR ต้องอยู่บน IRAM และทำงานสั้นที่สุด
void IRAM_ATTR onButtonFallingISR() {
  btnIrqPending = true;
}

// ===================== MODULE API =====================
void buttonModuleBegin() {
  pinMode(PIN_BTN, INPUT_PULLUP);
  btnLastAcceptedMs = millis() - BTN_DEBOUNCE_MS;
  attachInterrupt(digitalPinToInterrupt(PIN_BTN), onButtonFallingISR, FALLING);
}

// เรียกใน loop() — คืนค่า true เมื่อตรวจพบการกดปุ่มที่ผ่าน Debounce 150ms แล้ว
bool buttonConsumePress(unsigned long now) {
  bool pending = false;

  // Atomic read-and-clear ป้องกัน flag ค้างหรือหล่นหาย
  noInterrupts();
  pending = btnIrqPending;
  btnIrqPending = false;
  interrupts();

  if (pending &&
      (now - btnLastAcceptedMs >= BTN_DEBOUNCE_MS) &&
      (digitalRead(PIN_BTN) == LOW)) {
    btnLastAcceptedMs = now;
    btnPressCount++;
    return true;
  }
  return false;
}

// ===================== STANDALONE DEMO =====================
void setup() {
  Serial.begin(115200);
  delay(200);
  buttonModuleBegin();
  Serial.println(F("M02_Button_ISR_Debounce Ready (INPUT_PULLUP, FALLING, debounce=150ms)"));
}

void loop() {
  unsigned long now = millis();

  if (buttonConsumePress(now)) {
    Serial.print(F("BTN_EVENT,count="));
    Serial.print(btnPressCount);
    Serial.print(F(",t_ms="));
    Serial.println(now);
  }
}
