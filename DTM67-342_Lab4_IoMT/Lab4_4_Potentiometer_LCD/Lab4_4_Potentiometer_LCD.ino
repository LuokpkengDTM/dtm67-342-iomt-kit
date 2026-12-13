/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 4.4: Potentiometer-Based Voltage Monitoring on LCD 16x2 (Code 4)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor: 115200 baud
 *   - Library (สำคัญตามใบแลปหน้า 10):
 *       1) ลบโฟลเดอร์ LiquidCrystal_I2C ตัวเดิมใน Arduino\libraries ออกก่อน
 *       2) ติดตั้ง "LiquidCrystal_I2C" by Martin Kubovcik, Frank de Brabander ผ่าน Library Manager
 *
 * วงจรที่ใช้: ผัง 5.3 (NodeMCU + LCD 16x2 I2C + VR 5k + R1 1k + R2 10k + HW-228 5V)
 *   - HW-228: 5V -> LCD VCC, GND -> Common GND ร่วมกับ NodeMCU, LCD, VR และ R2
 *   - LCD I2C: SDA -> D2, SCL -> D1
 *   - VR 5k: ขาซ้าย -> NodeMCU 3V3, ขาขวา -> GND, ขากลาง (Wiper) -> R1 (1k) -> จุดร่วม (A0 & R2 10k) -> GND
 *
 * หมายเหตุ: แก้ไขค่า LCD_ADDRESS ให้ตรงกับค่าที่สแกนได้จาก Lab 4.1 (เช่น 0x27 หรือ 0x3F)
 */

#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Arduino.h>

const uint8_t LCD_ADDRESS = 0x27;  // <-- แก้ให้ตรงกับ Address จาก Lab 4.1 (เช่น 0x27 หรือ 0x3F)
LiquidCrystal_I2C lcd(LCD_ADDRESS, 16, 2);

const uint8_t POT_PIN = A0;
const float ADC_FULL_SCALE_V = 3.20f;
const float MAX_A0_V = 3.00f;

void setup() {
  Serial.begin(115200);
  Wire.begin(D2, D1);
  lcd.init();
  lcd.backlight();
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("IoMT LCD Monitor");
  lcd.setCursor(0, 1);
  lcd.print("Lab 4.4 Ready");
  delay(1500);
}

void loop() {
  const int adc = analogRead(POT_PIN);
  const float voltage = adc * ADC_FULL_SCALE_V / 1023.0f;
  const float levelPct = constrain(voltage / MAX_A0_V * 100.0f, 0.0f, 100.0f);

  const char* state = "HIGH";
  if (voltage < 1.00f) {
    state = "LOW";
  } else if (voltage < 2.00f) {
    state = "NORMAL";
  }

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("ADC: ");
  lcd.print(adc);
  lcd.print(" ");

  lcd.setCursor(10, 0);
  lcd.print(voltage, 2);
  lcd.print("V");

  lcd.setCursor(0, 1);
  lcd.print(" ");
  lcd.setCursor(0, 1);
  lcd.print(state);

  const int bars = constrain((int)(levelPct * 8.0f / 100.0f + 0.5f), 0, 8);
  lcd.setCursor(8, 1);
  for (int i = 0; i < 8; i++) {
    if (i < bars) {
      lcd.write((uint8_t)255);  // บล็อกทึบ (Full block character)
    } else {
      lcd.print(' ');
    }
  }

  Serial.print("ADC = ");
  Serial.print(adc);
  Serial.print(" A0_V = ");
  Serial.print(voltage, 2);
  Serial.print(" Level_pct = ");
  Serial.print(levelPct, 1);
  Serial.print(" State = ");
  Serial.println(state);

  delay(300);
}
