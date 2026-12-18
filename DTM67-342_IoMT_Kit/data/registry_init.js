/*
 * DTM67-342 IoMT Offline Exam Kit — Shared Registry Bootstrap (file:// Zero-CORS)
 * Loaded first by index.html and cheat_sheet_print.html.
 */
(function () {
  'use strict';

  const kit = {
    meta: {
      courseCode: 'DTM67-342',
      courseName: 'Internet of Things for Medical Application (IoMT)',
      boardName: 'NodeMCU ESP8266 (LoLin / ESP-12E)',
      defaultBaud: 115200,
      totalPlannedLabs: 10,
      version: '1.0.0'
    },
    pinout: null,        // set by data/pinout_db.js: { pins: [...], devices: [...], rules: [...], breadboardZones: [...] }
    toolbox: null,       // set by data/toolbox_db.js: { categories: [...], recipes: [...], diagnostics: {...}, starterTemplate: {...} }
    manifest: null,      // set by data/labs_manifest.js: { syncedAt, completedLabIds, offlineAudit, libraryAudit, slots: [...] }
    labsById: {},        // { 1: labMetaObj, 2: ... }
    bundlesById: {},     // { 1: { id, referenceMarkdown, sketches: [{ name, relPath, code }], reports: [{ name, relPath, ext }], has3DGuide }, ... }
    resistors: [
      { value: '220 Ω', bands: ['แดง', 'แดง', 'น้ำตาล', 'ทอง'], colors: ['#dc2626', '#dc2626', '#92400e', '#eab308'], use: 'จำกัดกระแส LED (ESP8266 3.3V)' },
      { value: '330 Ω', bands: ['ส้ม', 'ส้ม', 'น้ำตาล', 'ทอง'], colors: ['#ea580c', '#ea580c', '#92400e', '#eab308'], use: 'จำกัดกระแส LED แดง/เขียว (มาตรฐาน Lab 2, Lab 5 & Lab 6)' },
      { value: '1 kΩ',  bands: ['น้ำตาล', 'ดำ', 'แดง', 'ทอง'],  colors: ['#92400e', '#171717', '#dc2626', '#eab308'], use: 'R1 ตัวบน Voltage Divider จำกัดแรงดันเข้า A0 (Lab 3 & Lab 4)' },
      { value: '2.2 kΩ', bands: ['แดง', 'แดง', 'แดง', 'ทอง'],   colors: ['#dc2626', '#dc2626', '#dc2626', '#eab308'], use: 'R1 ตัวบน Voltage Divider ขา ECHO ของ HC-SR04 (Lab 6: 5V → 3.0V)' },
      { value: '3.3 kΩ', bands: ['ส้ม', 'ส้ม', 'แดง', 'ทอง'],   colors: ['#ea580c', '#ea580c', '#dc2626', '#eab308'], use: 'R2 ตัวล่าง Voltage Divider ขา ECHO ลง GND (Lab 6: 5V → 3.0V)' },
      { value: '10 kΩ', bands: ['น้ำตาล', 'ดำ', 'ส้ม', 'ทอง'],  colors: ['#92400e', '#171717', '#ea580c', '#eab308'], use: 'R2 ตัวล่าง Voltage Divider / Pull-down (Lab 3 & Lab 4)' }
    ],

    registerLab: function (labObj) {
      if (!labObj || typeof labObj.id !== 'number') return;
      kit.labsById[labObj.id] = labObj;
    },

    registerLabBundle: function (bundleObj) {
      if (!bundleObj || typeof bundleObj.id !== 'number') return;
      kit.bundlesById[bundleObj.id] = bundleObj;
    },

    getLabsOrdered: function () {
      const result = [];
      for (let id = 1; id <= kit.meta.totalPlannedLabs; id++) {
        if (kit.labsById[id]) {
          result.push(kit.labsById[id]);
        } else {
          result.push({
            id: id,
            code: 'Lab ' + id,
            folderName: 'DTM67-342_Lab' + id + '_IoMT',
            title: 'Lab ' + id + ' (รอดำเนินการในอนาคต)',
            shortTitle: 'Pending Lab ' + id,
            category: 'Upcoming',
            status: 'planned',
            summary: 'สล็อตว่างพร้อมรองรับใบงานในอนาคต — ดูคู่มือเพิ่ม Lab ได้ที่ docs/ADD_NEW_LAB_GUIDE.md',
            pinsUsed: [],
            libraries: [],
            serialCommands: [],
            formulas: [],
            troubleshooting: [],
            examTips: [],
            paths: {
              guide3d: '../DTM67-342_Lab' + id + '_IoMT/Lab' + id + '_3D_Wiring_Guide.html',
              referenceMd: '../DTM67-342_Lab' + id + '_IoMT/Lab' + id + '_Reference_Guide.md'
            },
            networkConfig: null
          });
        }
      }
      return result;
    },

    getAllTroubleshooting: function () {
      const items = [];
      Object.keys(kit.labsById).sort((a, b) => Number(a) - Number(b)).forEach(function (k) {
        const lab = kit.labsById[k];
        (lab.troubleshooting || []).forEach(function (t) {
          items.push(Object.assign({ labId: lab.id, labCode: lab.code }, t));
        });
      });
      return items;
    },

    getAllFormulas: function () {
      const items = [];
      Object.keys(kit.labsById).sort((a, b) => Number(a) - Number(b)).forEach(function (k) {
        const lab = kit.labsById[k];
        (lab.formulas || []).forEach(function (f) {
          items.push(Object.assign({ labId: lab.id, labCode: lab.code }, f));
        });
      });
      return items;
    },

    getAllSerialCommands: function () {
      const items = [];
      Object.keys(kit.labsById).sort((a, b) => Number(a) - Number(b)).forEach(function (k) {
        const lab = kit.labsById[k];
        (lab.serialCommands || []).forEach(function (c) {
          items.push(Object.assign({ labId: lab.id, labCode: lab.code }, c));
        });
      });
      return items;
    }
  };

  window.IOMT_KIT = kit;
})();
