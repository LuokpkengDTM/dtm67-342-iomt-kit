/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 4.2: OLED Basic Display (Code 2)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor: 115200 baud
 *   - Library ที่ต้องติดตั้งผ่าน Library Manager:
 *       1) Adafruit SSD1306
 *       2) Adafruit GFX Library
 *
 * วงจรที่ใช้: ผัง 5.1A (จอ OLED SSD1306 128x64)
 *   3V3 -> OLED VCC | GND -> OLED GND | D2 -> OLED SDA | D1 -> OLED SCL
 *
 * หมายเหตุ: แก้ไขค่า OLED_ADDR ด้านล่างให้ตรงกับ Address ที่สแกนได้จาก Lab 4.1 (เช่น 0x3C หรือ 0x3D)
 */

#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <Wire.h>

const uint8_t OLED_ADDR = 0x3C;  // <-- แก้ให้ตรงกับ Address จาก Lab 4.1 (เช่น 0x3C หรือ 0x3D)
const int SCREEN_W = 128;
const int SCREEN_H = 64;
Adafruit_SSD1306 display(SCREEN_W, SCREEN_H, &Wire, -1);

// รูปหัวใจขนาด 8x8 พิกเซล (เก็บใน Flash Memory ด้วย PROGMEM)
const unsigned char heart[] PROGMEM = {
  0x00,
  0x0A,
  0x1F,
  0x1F,
  0x0E,
  0x04,
  0x00,
  0x00
};

void setup() {
  Serial.begin(115200);
  Wire.begin(D2, D1);
  Wire.setClock(100000);

  if (!display.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR)) {
    Serial.println("OLED init failed: check address, driver and wiring");
    while (true) delay(1000);
  }
}

void loop() {
  unsigned long uptimeS = millis() / 1000;
  uint8_t progress = (uptimeS % 11) * 10;

  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(1);

  display.setCursor(0, 0);
  display.print("WE LOVE IoMT ");
  display.drawBitmap(72, 0, heart, 8, 8, SSD1306_WHITE);
  display.println();

  display.drawLine(0, 10, 127, 10, SSD1306_WHITE);

  display.setCursor(0, 17);
  display.print("I2C: 0x");
  display.println(OLED_ADDR, HEX);

  display.setCursor(0, 29);
  display.print("Uptime: ");
  display.print(uptimeS);
  display.println(" s");

  display.setCursor(0, 42);
  display.print("Progress ");
  display.print(progress);
  display.println('%');

  display.drawRect(0, 54, 128, 9, SSD1306_WHITE);
  display.fillRect(2, 56, (progress * 124) / 100, 5, SSD1306_WHITE);
  display.display();

  delay(500);
}
