/*
 * ============================================================================
 * DTM67-342 IoMT Toolbox — Layer B (Module M05)
 * M05_OLED_SSD1306_Layout.ino : จอ OLED I2C 128x64 (Header / Body / Status)
 * ============================================================================
 * Target Board : NodeMCU 1.0 (ESP-12E Module) | Serial: 115200 baud
 * Libraries    : 1) Adafruit SSD1306
 *                2) Adafruit GFX Library
 *                3) Adafruit BusIO (ติดตั้งอัตโนมัติพร้อม GFX)
 *
 * Pinout (Unified DTM67-342):
 *   - OLED VCC -> 3V3
 *   - OLED GND -> GND
 *   - OLED SDA -> D2 (GPIO4)
 *   - OLED SCL -> D1 (GPIO5)
 *
 * ข้อควรระวังหน้าห้องสอบ:
 *   1) เรียก Wire.begin(D2, D1) + Wire.setClock(100000) ก่อน display.begin() เสมอ
 *   2) สแกนหา OLED_ADDR ด้วย Bench_QuickCheck [I] ก่อน (มักเป็น 0x3C หรือ 0x3D)
 *   3) รีเฟรชจอทุก 500 ms (Non-Blocking) ไม่ควรอัปเดตถี่กว่า 100 ms เพราะกินเวลาบัส I2C
 * ============================================================================
 */

#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// ===================== MODULE CONFIG =====================
#define PIN_I2C_SDA        D2
#define PIN_I2C_SCL        D1
const uint8_t OLED_ADDR    = 0x3C;  // <-- เปลี่ยนเป็น 0x3D หากสแกนเจอ 0x3D
const uint8_t OLED_WIDTH   = 128;
const uint8_t OLED_HEIGHT  = 64;
const unsigned long OLED_REFRESH_MS = 500UL;

// ===================== MODULE TYPES & STATE =====================
Adafruit_SSD1306 oled(OLED_WIDTH, OLED_HEIGHT, &Wire, -1);
bool oledReady = false;
unsigned long oledLastDrawMs = 0;

struct OledViewModel {
  const char* header;   // บรรทัดบนสุด (y=0)
  const char* line1;    // ค่าหลักที่ 1 (y=17)
  const char* line2;    // ค่าหลักที่ 2 (y=29)
  const char* status;   // สถานะระบบ (y=43)
  const char* footer;   // ข้อความล่างสุด (y=56)
};

// ===================== MODULE API =====================
bool oledModuleBegin() {
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);
  Wire.setClock(100000);

  if (!oled.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR)) {
    oledReady = false;
    Serial.println(F("WARN: OLED init failed — check 0x3C/0x3D & D2(SDA)/D1(SCL)"));
    return false;
  }

  oledReady = true;
  oled.clearDisplay();
  oled.setTextColor(SSD1306_WHITE);
  oled.setTextSize(1);
  oled.setCursor(0, 0);
  oled.println(F("DTM67-342 IoMT"));
  oled.drawLine(0, 11, 127, 11, SSD1306_WHITE);
  oled.setCursor(0, 24);
  oled.println(F("OLED Module Ready"));
  oled.display();

  oledLastDrawMs = millis();
  return true;
}

// วาดจอแบบ Non-Blocking ทุก 500ms (คืนค่า true เมื่อวาดรอบใหม่)
bool oledModuleRender(unsigned long now, const OledViewModel& vm) {
  if (!oledReady) return false;
  if (now - oledLastDrawMs < OLED_REFRESH_MS) return false;
  oledLastDrawMs = now;

  oled.clearDisplay();
  oled.setTextColor(SSD1306_WHITE);
  oled.setTextSize(1);

  // Header Zone (y=0..11)
  oled.setCursor(0, 0);
  oled.println(vm.header ? vm.header : "IoMT MONITOR");
  oled.drawLine(0, 11, 127, 11, SSD1306_WHITE);

  // Body Zone (y=17..39)
  oled.setCursor(0, 17);
  oled.println(vm.line1 ? vm.line1 : "");
  oled.setCursor(0, 29);
  oled.println(vm.line2 ? vm.line2 : "");

  // Status & Footer Zone (y=43..63)
  oled.setCursor(0, 43);
  oled.print(F("ST: "));
  oled.println(vm.status ? vm.status : "NORMAL");

  oled.setCursor(0, 56);
  oled.println(vm.footer ? vm.footer : "DEMO / NON-CLINICAL");

  oled.display();
  return true;
}

// ===================== STANDALONE DEMO =====================
void setup() {
  Serial.begin(115200);
  delay(200);
  oledModuleBegin();
  Serial.println(F("M05_OLED_SSD1306_Layout Ready (refresh=500ms)"));
}

void loop() {
  unsigned long now = millis();

  char l1[24];
  char l2[24];
  char ft[24];
  snprintf(l1, sizeof(l1), "T: 26.5 C  RH: 58%%");
  snprintf(l2, sizeof(l2), "Uptime: %lu s", now / 1000UL);
  snprintf(ft, sizeof(ft), "I2C:0x%02X | 500ms", OLED_ADDR);

  OledViewModel vm = {
    "IoMT MONITOR DEMO",
    l1,
    l2,
    "NORMAL",
    ft
  };

  oledModuleRender(now, vm);
}
