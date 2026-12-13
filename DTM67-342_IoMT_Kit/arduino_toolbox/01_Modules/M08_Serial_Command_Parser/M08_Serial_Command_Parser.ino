/*
 * ============================================================================
 * DTM67-342 IoMT Toolbox — Layer B (Module M08)
 * M08_Serial_Command_Parser.ino : ตัวรับคำสั่ง Serial แบบ Non-Blocking ครบชุด
 * ============================================================================
 * Target Board : NodeMCU 1.0 (ESP-12E Module) | Serial: 115200 baud
 * Libraries    : ไม่ต้องใช้ไลบรารีเสริม
 *
 * รองรับคำสั่งมาตรฐานครบทุก Lab (DTM67-342 Lab 2 / Lab 4 / Lab 5):
 *   [S] Sensor / Status : กลับโหมดอ่านเซนเซอร์จริง + แสดงสถานะระบบ
 *   [N] Normal Sim      : จำลองค่าปกติ (25.0C, 55.0%RH)
 *   [T] Temp Alert Sim  : จำลองร้อนเกินเกณฑ์ (32.0C, 55.0%RH)
 *   [H] Humid Alert Sim : จำลองชื้นสูงเกินเกณฑ์ (26.0C, 75.0%RH)
 *   [E] Edge / Deadband : จำลองใกล้เกณฑ์ Hysteresis (29.5C, 68.0%RH)
 *   [C] Clear Range Sim : จำลองกลับช่วงปลอดภัย (28.0C, 60.0%RH)
 *   [F] Fault Sim       : จำลองเซนเซอร์ล้มเหลว (SENSOR_ERROR)
 *   [A] Acknowledge     : รับทราบเหตุการณ์แจ้งเตือน / ปิดเสียง (Lab 2.3)
 *   [D] Dark Calibrate  : บันทึกค่ามืด DARK_ADC (Lab 4.3)
 *   [B] Bright Calibrate: บันทึกค่าสว่าง BRIGHT_ADC (Lab 4.3)
 *   [R] Reset Calibrate : รีเซ็ตการปรับเทียบ LDR (Lab 4.3)
 *
 * ข้อดี: ตัด '\r', '\n', ช่องว่างอัตโนมัติ และแปลงตัวเล็ก->ตัวใหญ่ให้ทันที
 *        ใช้งานได้ไม่ว่า Serial Monitor จะตั้ง Line Ending เป็นแบบใดก็ตาม!
 * ============================================================================
 */

// ===================== MODULE TYPES =====================
enum SerialCmd : uint8_t {
  CMD_NONE = 0,
  CMD_SENSOR_OR_STATUS, // 'S'
  CMD_SIM_NORMAL,       // 'N'
  CMD_SIM_TEMP,         // 'T'
  CMD_SIM_HUMID,        // 'H'
  CMD_SIM_EDGE,         // 'E'
  CMD_SIM_CLEAR,        // 'C'
  CMD_SIM_FAULT,        // 'F'
  CMD_ACK,              // 'A'
  CMD_CAL_DARK,         // 'D'
  CMD_CAL_BRIGHT,       // 'B'
  CMD_CAL_RESET,        // 'R'
  CMD_UNKNOWN
};

// ===================== MODULE API =====================
// อ่านทีละ 1 คำสั่งแบบ Non-Blocking (เรียกใน while loop หรือทุกครั้งใน loop())
SerialCmd serialCmdPoll(char* rawCharOut = nullptr) {
  while (Serial.available() > 0) {
    char raw = (char)Serial.read();
    if (raw == '\r' || raw == '\n' || raw == ' ' || raw == '\t') {
      continue; // ข้ามตัวขึ้นบรรทัดใหม่และช่องว่าง
    }

    char c = (char)toupper(raw);
    if (rawCharOut != nullptr) {
      *rawCharOut = c;
    }

    switch (c) {
      case 'S': return CMD_SENSOR_OR_STATUS;
      case 'N': return CMD_SIM_NORMAL;
      case 'T': return CMD_SIM_TEMP;
      case 'H': return CMD_SIM_HUMID;
      case 'E': return CMD_SIM_EDGE;
      case 'C': return CMD_SIM_CLEAR;
      case 'F': return CMD_SIM_FAULT;
      case 'A': return CMD_ACK;
      case 'D': return CMD_CAL_DARK;
      case 'B': return CMD_CAL_BRIGHT;
      case 'R': return CMD_CAL_RESET;
      default:  return CMD_UNKNOWN;
    }
  }
  return CMD_NONE;
}

const char* serialCmdName(SerialCmd cmd) {
  switch (cmd) {
    case CMD_SENSOR_OR_STATUS: return "SENSOR_OR_STATUS (S)";
    case CMD_SIM_NORMAL:       return "SIM_NORMAL (N)";
    case CMD_SIM_TEMP:         return "SIM_TEMP (T)";
    case CMD_SIM_HUMID:        return "SIM_HUMID (H)";
    case CMD_SIM_EDGE:         return "SIM_EDGE (E)";
    case CMD_SIM_CLEAR:        return "SIM_CLEAR (C)";
    case CMD_SIM_FAULT:        return "SIM_FAULT (F)";
    case CMD_ACK:              return "ACK (A)";
    case CMD_CAL_DARK:         return "CAL_DARK (D)";
    case CMD_CAL_BRIGHT:       return "CAL_BRIGHT (B)";
    case CMD_CAL_RESET:        return "CAL_RESET (R)";
    case CMD_UNKNOWN:          return "UNKNOWN";
    default:                   return "NONE";
  }
}

// ===================== STANDALONE DEMO =====================
void setup() {
  Serial.begin(115200);
  delay(200);
  Serial.println(F("M08_Serial_Command_Parser Ready."));
  Serial.println(F("Supported commands: S, N, T, H, E, C, F, A, D, B, R"));
}

void loop() {
  char rawChar = 0;
  SerialCmd cmd = serialCmdPoll(&rawChar);
  if (cmd == CMD_NONE) return;

  if (cmd == CMD_UNKNOWN) {
    Serial.print(F("WARN: Unsupported command '"));
    Serial.print(rawChar);
    Serial.println(F("' (valid: S/N/T/H/E/C/F/A/D/B/R)"));
  } else {
    Serial.print(F("CMD_RX -> "));
    Serial.print(serialCmdName(cmd));
    Serial.print(F(" at "));
    Serial.print(millis());
    Serial.println(F(" ms"));
  }
}
