/*
 * DTM67-342 IoMT Toolbox — M09: Ultrasonic HC-SR04 Non-Blocking Reader
 * บอร์ด: NodeMCU 1.0 (ESP-12E Module) | Baud: 115200
 * การต่อสายมาตรฐาน Lab 6:
 *   - VCC  -> VV (5V USB)
 *   - GND  -> GND
 *   - TRIG -> D5 (GPIO14)
 *   - ECHO -> ผ่าน Voltage Divider R1=2.2 kΩ (ECHO->กลาง) + R2=3.3 kΩ (กลาง->GND) -> D6 (GPIO12)
 *   *** ห้ามต่อ ECHO 5V เข้า D6 ตรง ๆ โดยไม่ผ่าน Voltage Divider (ลด 5V -> 3.0V) ***
 */

const uint8_t PIN_TRIG = D5;
const uint8_t PIN_ECHO = D6;
const unsigned long SAMPLE_MS = 250UL;
const unsigned long ECHO_TIMEOUT_US = 26000UL;
const float NEAR_LIMIT_CM = 60.0f;

unsigned long lastSampleMs = 0;

bool readUltrasonicCm(float &outCm) {
  digitalWrite(PIN_TRIG, LOW);
  delayMicroseconds(3);
  digitalWrite(PIN_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);

  unsigned long echoUs = pulseIn(PIN_ECHO, HIGH, ECHO_TIMEOUT_US);
  if (echoUs == 0) return false; // NO_ECHO / Timeout — ห้ามตีความเป็น 0 cm!
  outCm = echoUs * 0.0343f / 2.0f;
  return (outCm >= 2.0f && outCm <= 400.0f);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  digitalWrite(PIN_TRIG, LOW);
  Serial.println("M09 | Ultrasonic HC-SR04 Ready (TRIG=D5, ECHO=D6 via 2.2k/3.3k)");
}

void loop() {
  unsigned long now = millis();
  if (now - lastSampleMs >= SAMPLE_MS) {
    lastSampleMs = now;
    float distCm = 0.0f;
    if (!readUltrasonicCm(distCm)) {
      Serial.println("DIST_CM=INVALID (NO_ECHO or OUT_OF_RANGE, not 0 cm)");
    } else {
      bool isNear = (distCm < NEAR_LIMIT_CM);
      Serial.print("DIST_CM="); Serial.print(distCm, 1);
      Serial.print(" | NEAR="); Serial.println(isNear ? "1" : "0");
    }
  }
  yield();
}
