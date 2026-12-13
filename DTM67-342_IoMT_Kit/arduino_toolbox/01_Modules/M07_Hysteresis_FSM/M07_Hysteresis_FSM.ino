/*
 * ============================================================================
 * DTM67-342 IoMT Toolbox — Layer B (Module M07)
 * M07_Hysteresis_FSM.ino : เกณฑ์ Hysteresis + 5-State FSM + EVENT Logger
 * ============================================================================
 * Target Board : NodeMCU 1.0 (ESP-12E Module) | Serial: 115200 baud
 * Libraries    : ไม่ต้องใช้ไลบรารีเสริม (Pure Logic — นำไปต่อยอดได้ทุก Lab!)
 *
 * เกณฑ์ Hysteresis มาตรฐาน Lab 5.3 (ป้องกันการกระพริบแจ้งเตือนซ้ำๆ บริเวณขอบเกณฑ์):
 *   - อุณหภูมิ : เปิดเตือนเมื่อ t >= 30.0 C (T_ON)  | ปิดเตือนเมื่อ t <= 29.0 C (T_OFF)
 *   - ความชื้น  : เปิดเตือนเมื่อ h >= 70.0 % (H_ON)  | ปิดเตือนเมื่อ h <= 65.0 % (H_OFF)
 *   - ช่วง Deadband (29.0 < t < 30.0 และ 65.0 < h < 70.0) จะ "คงสถานะเดิมไว้"
 *
 * 5 สถานะของ FSM (ลำดับความสำคัญจากบนลงล่าง):
 *   1) SENSOR_ERROR : ข้อมูลไม่ถูกต้อง (เช่น NaN หรือสายหลุด)
 *   2) BOTH_ALERT   : ทั้งอุณหภูมิและความชื้นอยู่ในสถานะแจ้งเตือน
 *   3) TEMP_ALERT   : เฉพาะอุณหภูมิแจ้งเตือน
 *   4) HUMID_ALERT  : เฉพาะความชื้นแจ้งเตือน
 *   5) NORMAL       : ปกติ
 *
 * ทดสอบผ่าน Serial Monitor (115200 baud) — ลองพิมพ์เรียง T -> E -> C เพื่อดูผล Hysteresis:
 *   N = 25.0C, 55% | T = 32.0C, 55% | H = 26.0C, 75%
 *   E = 29.5C, 68% (Deadband!) | C = 28.0C, 60% (Clear) | F = Fault (NaN)
 * ============================================================================
 */

#include <string.h>

// ===================== MODULE CONFIG =====================
const float HYST_T_ON  = 30.0f;
const float HYST_T_OFF = 29.0f;
const float HYST_H_ON  = 70.0f;
const float HYST_H_OFF = 65.0f;

// ===================== MODULE TYPES & STATE =====================
enum SystemState : uint8_t {
  STATE_BOOT = 0,
  STATE_NORMAL,
  STATE_TEMP_ALERT,
  STATE_HUMID_ALERT,
  STATE_BOTH_ALERT,
  STATE_SENSOR_ERROR
};

struct HysteresisFsm {
  bool tempAlarm;
  bool humAlarm;
  SystemState currentState;
  char lastStateName[20];
};

HysteresisFsm fsm = { false, false, STATE_BOOT, "BOOT" };

// ===================== MODULE API =====================
const char* fsmStateName(SystemState st) {
  switch (st) {
    case STATE_SENSOR_ERROR: return "SENSOR_ERROR";
    case STATE_BOTH_ALERT:   return "BOTH_ALERT";
    case STATE_TEMP_ALERT:   return "TEMP_ALERT";
    case STATE_HUMID_ALERT:  return "HUMID_ALERT";
    case STATE_NORMAL:       return "NORMAL";
    default:                 return "BOOT";
  }
}

void fsmBegin() {
  fsm.tempAlarm = false;
  fsm.humAlarm = false;
  fsm.currentState = STATE_BOOT;
  strncpy(fsm.lastStateName, "BOOT", sizeof(fsm.lastStateName) - 1);
  fsm.lastStateName[sizeof(fsm.lastStateName) - 1] = '\0';
}

// ประเมินค่าเซนเซอร์และอัปเดต FSM — พิมพ์บรรทัด EVENT อัตโนมัติทุกครั้งที่เปลี่ยนสถานะ
SystemState fsmEvaluate(bool valid, float tempC, float rhPct, unsigned long now) {
  if (valid) {
    // Temperature Hysteresis
    if (!fsm.tempAlarm && tempC >= HYST_T_ON) {
      fsm.tempAlarm = true;
    } else if (fsm.tempAlarm && tempC <= HYST_T_OFF) {
      fsm.tempAlarm = false;
    }

    // Humidity Hysteresis
    if (!fsm.humAlarm && rhPct >= HYST_H_ON) {
      fsm.humAlarm = true;
    } else if (fsm.humAlarm && rhPct <= HYST_H_OFF) {
      fsm.humAlarm = false;
    }
  }

  SystemState nextState = STATE_NORMAL;
  if (!valid) {
    nextState = STATE_SENSOR_ERROR;
  } else if (fsm.tempAlarm && fsm.humAlarm) {
    nextState = STATE_BOTH_ALERT;
  } else if (fsm.tempAlarm) {
    nextState = STATE_TEMP_ALERT;
  } else if (fsm.humAlarm) {
    nextState = STATE_HUMID_ALERT;
  } else {
    nextState = STATE_NORMAL;
  }

  fsm.currentState = nextState;
  const char* nextName = fsmStateName(nextState);

  if (strcmp(fsm.lastStateName, nextName) != 0) {
    Serial.print(F("EVENT at "));
    Serial.print(now);
    Serial.print(F(" ms: "));
    Serial.print(fsm.lastStateName);
    Serial.print(F(" -> "));
    Serial.println(nextName);

    strncpy(fsm.lastStateName, nextName, sizeof(fsm.lastStateName) - 1);
    fsm.lastStateName[sizeof(fsm.lastStateName) - 1] = '\0';
  }

  return nextState;
}

bool fsmIsAlertActive() {
  return (fsm.currentState == STATE_TEMP_ALERT ||
          fsm.currentState == STATE_HUMID_ALERT ||
          fsm.currentState == STATE_BOTH_ALERT);
}

// ===================== STANDALONE DEMO =====================
float demoT = 25.0f;
float demoH = 55.0f;
bool demoValid = true;

void setup() {
  Serial.begin(115200);
  delay(200);
  fsmBegin();
  Serial.println(F("M07_Hysteresis_FSM Ready. Test sequence: send N, T, E, C, H, F"));
  fsmEvaluate(demoValid, demoT, demoH, millis());
}

void loop() {
  while (Serial.available() > 0) {
    char c = (char)toupper(Serial.read());
    bool trigger = true;
    switch (c) {
      case 'N': demoValid = true;  demoT = 25.0f; demoH = 55.0f; break;
      case 'T': demoValid = true;  demoT = 32.0f; demoH = 55.0f; break;
      case 'H': demoValid = true;  demoT = 26.0f; demoH = 75.0f; break;
      case 'E': demoValid = true;  demoT = 29.5f; demoH = 68.0f; break; // Deadband!
      case 'C': demoValid = true;  demoT = 28.0f; demoH = 60.0f; break;
      case 'F': demoValid = false; demoT = NAN;   demoH = NAN;   break;
      default:  trigger = false; break;
    }

    if (trigger) {
      SystemState st = fsmEvaluate(demoValid, demoT, demoH, millis());
      Serial.print(F("INPUT["));
      Serial.print(c);
      Serial.print(F("] T="));
      Serial.print(demoT, 1);
      Serial.print(F(" RH="));
      Serial.print(demoH, 1);
      Serial.print(F(" => STATE="));
      Serial.println(fsmStateName(st));
    }
  }
}
