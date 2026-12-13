/*
 * ============================================================================
 * DTM67-342 IoMT Toolbox — Layer B (Module M04)
 * M04_ADC_MovingAverage.ino : Circular Buffer Moving Average + Calibrate A0
 * ============================================================================
 * Target Board : NodeMCU 1.0 (ESP-12E Module) | Serial: 115200 baud
 * Libraries    : ไม่ต้องใช้ไลบรารีเสริม
 *
 * Pinout & Safety (Unified DTM67-342 — Lab 3 & Lab 4.3/4.4):
 *   - NodeMCU A0 รับแรงดันสูงสุดได้ 3.20V (ห้ามต่อ 5V เข้า A0 เด็ดขาด!)
 *   - วงจรแบ่งแรงดัน (Voltage Divider): Sensor_AO -> R1 (1k) -> จุดร่วม (A0 & R2 10k) -> GND
 *     V_A0_max = 3.30V * 10k / (1k + 10k) = 3.00V <= 3.20V (ปลอดภัย)
 *
 * คำสั่งปรับเทียบผ่าน Serial Monitor (115200 baud):
 *   - พิมพ์ D -> บันทึกค่ามืด (Dark ADC) ณ ปัจจุบัน
 *   - พิมพ์ B -> บันทึกค่าสว่าง (Bright ADC) ณ ปัจจุบัน
 *   - พิมพ์ R -> รีเซ็ตกลับไปใช้ค่าเริ่มต้น (ADC_DARK=100, ADC_BRIGHT=700)
 * ============================================================================
 */

// ===================== MODULE CONFIG =====================
#define PIN_ADC             A0
const uint8_t MA_WINDOW     = 10;     // ลองสลับ 10 (เรียบ) หรือ 3 (ตอบสนองไว) ตาม Lab 3.3
const unsigned long ADC_SAMPLE_MS = 500UL;

const float ADC_FULL_SCALE_V = 3.20f; // NodeMCU full-scale ~3.20V (บางบอร์ด 3.30V)
const int MIN_CAL_SPAN       = 20;
const int DEFAULT_DARK_ADC   = 100;
const int DEFAULT_BRIGHT_ADC = 700;

// ===================== MODULE STATE =====================
struct AdcFilterState {
  int ring[MA_WINDOW];
  long sum;
  uint8_t count;
  uint8_t idx;

  int darkAdc;
  int brightAdc;
  bool customCalibrated;

  int lastRaw;
  float lastSmoothAdc;
  float lastVoltageV;
  float lastRawPct;
  float lastSmoothPct;
  unsigned long lastSampleMs;
};

AdcFilterState adcState;

// ===================== MODULE API =====================
void adcModuleBegin() {
  for (uint8_t i = 0; i < MA_WINDOW; i++) {
    adcState.ring[i] = 0;
  }
  adcState.sum = 0;
  adcState.count = 0;
  adcState.idx = 0;
  adcState.darkAdc = DEFAULT_DARK_ADC;
  adcState.brightAdc = DEFAULT_BRIGHT_ADC;
  adcState.customCalibrated = false;
  adcState.lastRaw = 0;
  adcState.lastSmoothAdc = 0.0f;
  adcState.lastVoltageV = 0.0f;
  adcState.lastRawPct = 0.0f;
  adcState.lastSmoothPct = 0.0f;
  adcState.lastSampleMs = 0;
}

bool adcIsCalValid() {
  return (adcState.darkAdc >= 0 && adcState.brightAdc >= 0 &&
          abs(adcState.brightAdc - adcState.darkAdc) >= MIN_CAL_SPAN);
}

float adcToPercent(float adcVal) {
  if (!adcIsCalValid()) return 0.0f;
  float pct = (adcVal - adcState.darkAdc) * 100.0f /
              (float)(adcState.brightAdc - adcState.darkAdc);
  return constrain(pct, 0.0f, 100.0f);
}

void adcCaptureDark() {
  adcState.darkAdc = analogRead(PIN_ADC);
  adcState.customCalibrated = true;
  Serial.print(F("CAL: DARK_ADC = "));
  Serial.println(adcState.darkAdc);
}

void adcCaptureBright() {
  adcState.brightAdc = analogRead(PIN_ADC);
  adcState.customCalibrated = true;
  Serial.print(F("CAL: BRIGHT_ADC = "));
  Serial.println(adcState.brightAdc);
}

void adcResetCalibration() {
  adcState.darkAdc = DEFAULT_DARK_ADC;
  adcState.brightAdc = DEFAULT_BRIGHT_ADC;
  adcState.customCalibrated = false;
  Serial.println(F("CAL: Reset to defaults (DARK=100, BRIGHT=700)"));
}

bool adcModuleUpdate(unsigned long now) {
  if (now - adcState.lastSampleMs < ADC_SAMPLE_MS) {
    return false;
  }
  adcState.lastSampleMs = now;

  int raw = analogRead(PIN_ADC);

  // Circular Buffer Moving Average O(1)
  if (adcState.count == MA_WINDOW) {
    adcState.sum -= adcState.ring[adcState.idx];
  } else {
    adcState.count++;
  }
  adcState.ring[adcState.idx] = raw;
  adcState.sum += raw;
  adcState.idx = (adcState.idx + 1) % MA_WINDOW;

  adcState.lastRaw = raw;
  adcState.lastSmoothAdc = (float)adcState.sum / (float)adcState.count;
  adcState.lastVoltageV = adcState.lastSmoothAdc * ADC_FULL_SCALE_V / 1023.0f;
  adcState.lastRawPct = adcToPercent((float)raw);
  adcState.lastSmoothPct = adcToPercent(adcState.lastSmoothAdc);
  return true;
}

// ===================== STANDALONE DEMO =====================
void setup() {
  Serial.begin(115200);
  delay(200);
  adcModuleBegin();
  Serial.println(F("M04_ADC_MovingAverage Ready. Commands: D=Dark, B=Bright, R=Reset"));
}

void loop() {
  unsigned long now = millis();

  while (Serial.available() > 0) {
    char c = (char)toupper(Serial.read());
    if (c == 'D') adcCaptureDark();
    else if (c == 'B') adcCaptureBright();
    else if (c == 'R') adcResetCalibration();
  }

  if (adcModuleUpdate(now)) {
    Serial.print(F("Raw_ADC="));
    Serial.print(adcState.lastRaw);
    Serial.print(F(" Smooth_ADC="));
    Serial.print(adcState.lastSmoothAdc, 1);
    Serial.print(F(" V_A0="));
    Serial.print(adcState.lastVoltageV, 2);
    Serial.print(F("V Raw_pct="));
    Serial.print(adcState.lastRawPct, 1);
    Serial.print(F("% Smooth_pct="));
    Serial.print(adcState.lastSmoothPct, 1);
    Serial.println(F("%"));
  }
}
