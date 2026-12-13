/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 4.1: I2C Device Address Scanning (Code 1)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor: 115200 baud
 *
 * วงจรที่ใช้:
 *   - ผัง 5.1A (จอ OLED SSD1306): 3V3 -> VCC, GND -> GND, D2 -> SDA, D1 -> SCL
 *   - ผัง 5.1B (จอ LCD 16x2 I2C):  VV -> VCC, GND -> GND, D2 -> SDA, D1 -> SCL
 *
 * เป้าหมาย:
 *   สแกนหา I2C Address ของจอ OLED (มักเป็น 0x3C หรือ 0x3D) และจอ LCD (มักเป็น 0x27 หรือ 0x3F)
 *   เพื่อนำไปกรอกใน Lab 4.2, Lab 4.3 และ Lab 4.4
 */

#include <Wire.h>

void setup() {
  Serial.begin(115200);
  Wire.begin(D2, D1);       // SDA = D2 (GPIO4), SCL = D1 (GPIO5)
  Wire.setClock(100000);    // ความเร็วบัส I2C มาตรฐาน 100 kHz
  delay(300);
  Serial.println("Lab 4.1 | I2C scanner ready");
}

void loop() {
  uint8_t found = 0;
  Serial.println("Scanning I2C bus...");

  for (uint8_t address = 0x08; address <= 0x77; address++) {
    Wire.beginTransmission(address);
    uint8_t result = Wire.endTransmission();

    if (result == 0) {
      Serial.print("Found at 0x");
      if (address < 0x10) Serial.print('0');
      Serial.println(address, HEX);
      found++;
    } else if (result == 4) {
      Serial.print("Unknown I2C error at 0x");
      if (address < 0x10) Serial.print('0');
      Serial.println(address, HEX);
    }
    delay(2);
  }

  if (found == 0) Serial.println("No I2C device found");
  Serial.print("Device count: ");
  Serial.println(found);
  Serial.println();
  delay(2500);
}
