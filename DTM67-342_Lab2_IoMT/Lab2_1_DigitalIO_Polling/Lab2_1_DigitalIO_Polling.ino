/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 2.1: Digital Input and Output using Polling (Code 1)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor: 115200 baud
 *   - ไม่ต้องติดตั้ง Library เพิ่มเติม
 *
 * วงจรที่ใช้: โหมด 2.1 / 2.2 (Push Button + LED แดง/เขียว โดยยังไม่ต่อ Buzzer)
 *   - NodeMCU GND -> รางน้ำเงิน L- (GND ร่วม)
 *   - NodeMCU D5 (GPIO14) -> Switch (INPUT_PULLUP) -> GND (Active-LOW: กด=LOW, ปล่อย=HIGH)
 *   - NodeMCU D6 (GPIO12) -> R1 (330 โอห์ม) -> LED แดง (+) -> GND (-)
 *   - NodeMCU D7 (GPIO13) -> R2 (330 โอห์ม) -> LED เขียว (+) -> GND (-)
 *   - NodeMCU D0 (GPIO16) -> BUZZER_PIN (กำหนดปิดเป็น LOW ในโค้ดนี้)
 *
 * หมายเหตุความปลอดภัย: ถอดสาย USB ทุกครั้งก่อนต่อ/แก้สาย และห้ามต่อ LED โดยไม่ผ่านตัวต้านทาน 220-330 โอห์ม
 */

const uint8_t BUTTON_PIN = D5;
const uint8_t RED_PIN = D6;
const uint8_t GREEN_PIN = D7;
const uint8_t BUZZER_PIN = D0;

bool lastPressed = false;

void setup() {
  Serial.begin(115200);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(RED_PIN, LOW);
  digitalWrite(GREEN_PIN, HIGH);
  Serial.println("Lab 2.1 ready: press push button");
}

void loop() {
  bool pressed = (digitalRead(BUTTON_PIN) == LOW);
  digitalWrite(RED_PIN, pressed ? HIGH : LOW);
  digitalWrite(GREEN_PIN, pressed ? LOW : HIGH);

  if (pressed != lastPressed) {
    Serial.print("Button: ");
    Serial.println(pressed ? "PRESSED" : "RELEASED");
    lastPressed = pressed;
  }
  delay(30);
}
