/*
 * DTM67-342 Internet of Things for Medical Application (IoMT)
 * Lab 6.1: Ultrasonic Distance Acquisition (HC-SR04)
 *
 * บอร์ด: NodeMCU 1.0 (ESP-12E Module) | Serial Monitor: 115200 baud
 * การต่อสาย (อ้างอิงผัง 5.1 และ Lab6_3D_Wiring_Guide.html โหมด 5.1):
 *   - HC-SR04 VCC  -> NodeMCU VV (5V USB)
 *   - HC-SR04 GND  -> NodeMCU GND
 *   - HC-SR04 TRIG -> NodeMCU D5 (GPIO14)
 *   - HC-SR04 ECHO -> ผ่าน Voltage Divider R1=2.2 kΩ (ECHO->กลาง) + R2=3.3 kΩ (กลาง->GND)
 *                     จุดกึ่งกลาง (~3.0 V) -> NodeMCU D6 (GPIO12)
 *   *** ห้ามต่อ ECHO 5V เข้าขา D6 ตรง ๆ โดยไม่ผ่าน Voltage Divider ***
 */

const uint8_t TRIG_PIN = D5;
const uint8_t ECHO_PIN = D6;
const unsigned long ECHO_TIMEOUT_US = 26000UL; // Timeout ~26 ms (ครอบคลุมระยะ ~4.4 m)

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  digitalWrite(TRIG_PIN, LOW);
  Serial.println("Lab 6.1 | Ultrasonic distance");
}

void loop() {
  // ส่งพัลส์ Trigger กว้าง 10 µs เพื่อกระตุ้นคลื่นอัลตราโซนิก 40 kHz
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(3);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  // วัดความกว้างพัลส์ขา ECHO (หน่วยไมโครวินาที) พร้อมกำหนด Timeout
  unsigned long echoUs = pulseIn(ECHO_PIN, HIGH, ECHO_TIMEOUT_US);
  if (echoUs == 0) {
    // ไม่มีสัญญาณสะท้อนกลับภายในเวลาที่กำหนด ไม่ใช่ระยะ 0 cm
    Serial.println("NO_ECHO | Timeout, not 0 cm");
  } else {
    // ความเร็วเสียง ~343 m/s = 0.0343 cm/µs หาร 2 (ไป-กลับ)
    float distanceCm = echoUs * 0.0343f / 2.0f;
    if (distanceCm < 2.0f || distanceCm > 400.0f) {
      Serial.println("OUT_OF_RANGE");
    } else {
      Serial.print("Echo_us = "); Serial.print(echoUs);
      Serial.print(" | Distance_cm = "); Serial.println(distanceCm, 1);
    }
  }
  delay(250);
}
