/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 1.1: Board and Serial Monitor Test (Code 1)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - Port: COMx (ตรวจสอบจาก Device Manager > Ports)
 *   - Serial Monitor: 115200 baud
 *
 * วงจรที่ใช้: โหมด 1.1 (NodeMCU Standalone ต่อสาย USB data เข้าคอมพิวเตอร์อย่างเดียว)
 *   - ไม่ต้องต่อเซนเซอร์หรือวงจรภายนอก
 *   - LED_BUILTIN บนบอร์ด NodeMCU ESP8266 ทำงานแบบ Active-LOW:
 *       LOW  = ไฟสีน้ำเงินบนโมดูล ESP-12E ติดสว่าง (250 ms)
 *       HIGH = ไฟดับ (1750 ms)
 */

const int LED_PIN = LED_BUILTIN;
unsigned long count = 0;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, HIGH);
  Serial.begin(115200);
  delay(300);
  Serial.println("DTM67-342 | Lab 1.1 | Board Ready");
}

void loop() {
  digitalWrite(LED_PIN, LOW);
  delay(250);
  digitalWrite(LED_PIN, HIGH);
  delay(1750);

  count++;
  Serial.print("Count=");
  Serial.print(count);
  Serial.print(" Uptime ms=");
  Serial.println(millis());
}
