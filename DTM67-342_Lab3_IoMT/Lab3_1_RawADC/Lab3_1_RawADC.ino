/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 3.1: Analog Signal Acquisition (Code 1)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor: 115200 baud
 *
 * วงจร: 3V3 -> R1 (1k) -> LDR -> จุดร่วม (A0 & R2 10k) -> GND
 * เป้าหมาย: อ่านค่า ADC แบบดิบ (0-1023) สังเกตว่าแสงมาก -> ADC สูงขึ้น, บังแสง -> ADC ลดลง
 */

const uint8_t LDR_PIN = A0;

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println("Lab 3.1 | LDR Analog ADC");
}

void loop() {
  int rawADC = analogRead(LDR_PIN);
  Serial.print("ADC_raw = ");
  Serial.println(rawADC);
  delay(500);
}
