/*
 * ============================================================================
 * DTM67-342 IoMT Toolbox — Layer B (Module M06)
 * M06_LCD16x2_I2C_Layout.ino : จอ LCD 16x2 I2C + Bar Graph 8 ช่อง (Non-Blocking)
 * ============================================================================
 * Target Board : NodeMCU 1.0 (ESP-12E Module) | Serial: 115200 baud
 * Library      : "LiquidCrystal_I2C" by Martin Kubovcik / Frank de Brabander
 *                (หมายเหตุ: หากมีโฟลเดอร์ LiquidCrystal_I2C ตัวเก่าที่ Error ให้ลบออกก่อนติดตั้งใหม่)
 *
 * !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
 * !! CRITICAL HARDWARE WARNING — HW-228 5V & COMMON GND (ออกสอบ/พังบ่อย!)   !!
 * !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
 *   1) จอ LCD 16x2 I2C ต้องการไฟเลี้ยง 5V (ต่อจากโมดูลจ่ายไฟ HW-228 ช่อง 5V หรือขา VV)
 *      ถ้าต่อ 3V3 จอจะมืดหรือตัวอักษรจางจนมองไม่เห็น!
 *   2) ต้องต่อสาย Common GND เชื่อมรางกราวด์ระหว่าง HW-228, NodeMCU, LCD และเซนเซอร์เข้าด้วยกันเสมอ
 *      ถ้าไม่เชื่อม Common GND บัส I2C จะสื่อสารไม่ได้หรือขึ้นอักษรขยะ!
 *   3) ห้ามต่อแรงดัน 5V จาก HW-228 เข้าขา A0 หรือขา GPIO ตรงๆ (A0 รับสูงสุด 3.20V)
 *      วงจร Potentiometer (VR 5k) ต้องจ่ายไฟ 3V3 และผ่าน R1(1k)+R2(10k) Voltage Divider!
 *   4) หากไฟ Backlight ติดแต่ไม่เห็นตัวหนังสือ -> ใช้ไขควงหมุน Potentiometer สีน้ำเงินด้านหลังจอ LCD
 * !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
 *
 * Pinout (Unified DTM67-342 — Lab 4.4):
 *   - LCD VCC -> 5V (จาก HW-228)
 *   - LCD GND -> Common GND (เชื่อมกับ NodeMCU GND)
 *   - LCD SDA -> D2 (GPIO4)
 *   - LCD SCL -> D1 (GPIO5)
 *   - A0      -> VR 5k (3V3..GND) ผ่าน Voltage Divider 1k + 10k (max 3.00V)
 * ============================================================================
 */

#include <Wire.h>
#include <LiquidCrystal_I2C.h>

// ===================== MODULE CONFIG =====================
#define PIN_I2C_SDA        D2
#define PIN_I2C_SCL        D1
#define PIN_POT_ADC        A0
const uint8_t LCD_ADDR     = 0x27;  // <-- เปลี่ยนเป็น 0x3F หากสแกนเจอ 0x3F จาก Bench_QuickCheck [I]
const unsigned long LCD_REFRESH_MS = 300UL;

const float ADC_FULL_SCALE_V = 3.20f;
const float MAX_A0_V         = 3.00f;

// ===================== MODULE STATE =====================
LiquidCrystal_I2C lcd(LCD_ADDR, 16, 2);
unsigned long lcdLastUpdateMs = 0;

// ===================== MODULE API =====================
void lcdModuleBegin() {
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);
  Wire.setClock(100000);

  lcd.init();
  lcd.backlight();
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(F("IoMT LCD Monitor"));
  lcd.setCursor(0, 1);
  lcd.print(F("M06 Ready (5V)  "));
  lcdLastUpdateMs = millis();
}

// วาดแถว 0 (ADC + Voltage) และแถว 1 (State + Bar Graph 8 ช่อง) แบบไม่กะพริบ (ไม่เรียก lcd.clear())
void lcdDrawMeter(int adc, float voltageV, float levelPct, const char* stateLabel) {
  // Row 0: "ADC:1023  3.00V " (16 chars fixed width)
  char row0[17];
  snprintf(row0, sizeof(row0), "ADC:%-4d  %4.2fV ", adc, voltageV);
  lcd.setCursor(0, 0);
  lcd.print(row0);

  // Row 1 Cols 0..7: State padded to 8 chars (เช่น "NORMAL  ")
  char labelBuf[9];
  snprintf(labelBuf, sizeof(labelBuf), "%-8.8s", stateLabel ? stateLabel : "NORMAL");
  lcd.setCursor(0, 1);
  lcd.print(labelBuf);

  // Row 1 Cols 8..15: 8-Block Bar Graph (char 255 = full block)
  int bars = constrain((int)(levelPct * 8.0f / 100.0f + 0.5f), 0, 8);
  lcd.setCursor(8, 1);
  for (int i = 0; i < 8; i++) {
    if (i < bars) {
      lcd.write((uint8_t)255);
    } else {
      lcd.print(' ');
    }
  }
}

bool lcdModuleUpdate(unsigned long now, int adc, float voltageV, float levelPct, const char* stateLabel) {
  if (now - lcdLastUpdateMs < LCD_REFRESH_MS) {
    return false;
  }
  lcdLastUpdateMs = now;
  lcdDrawMeter(adc, voltageV, levelPct, stateLabel);
  return true;
}

// ===================== STANDALONE DEMO =====================
void setup() {
  Serial.begin(115200);
  delay(200);
  lcdModuleBegin();
  Serial.println(F("M06_LCD16x2_I2C_Layout Ready (HW-228 5V + Common GND required!)"));
}

void loop() {
  unsigned long now = millis();
  if (now - lcdLastUpdateMs < LCD_REFRESH_MS) {
    return;
  }

  int adc = analogRead(PIN_POT_ADC);
  float voltageV = adc * ADC_FULL_SCALE_V / 1023.0f;
  float levelPct = constrain((voltageV / MAX_A0_V) * 100.0f, 0.0f, 100.0f);

  const char* state = "HIGH";
  if (voltageV < 1.00f) {
    state = "LOW";
  } else if (voltageV < 2.00f) {
    state = "NORMAL";
  }

  lcdModuleUpdate(now, adc, voltageV, levelPct, state);

  Serial.print(F("ADC="));
  Serial.print(adc);
  Serial.print(F(" V_A0="));
  Serial.print(voltageV, 2);
  Serial.print(F("V Level="));
  Serial.print(levelPct, 1);
  Serial.print(F("% State="));
  Serial.println(state);
}
