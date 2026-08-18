import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as Print from "expo-print";
import { Alert } from "react-native";
import type { Discipline, Race, TrainingPlan, Workout } from "../types";

// ============================================================
// CSV экспорт
// ============================================================

const CSV_HEADERS = [
  "id",
  "discipline",
  "date",
  "duration_min",
  "distance_km",
  "intensityZone",
  "rpe",
  "completed",
  "notes",
  "raceId",
];

function escapeCsvField(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function workoutsToCsvString(workouts: Workout[]): string {
  const rows = workouts.map((w) =>
    [
      w.id,
      w.discipline,
      w.date.toISOString(),
      String(w.duration),
      String(w.distance),
      String(w.intensityZone),
      String(w.rpe),
      String(w.completed),
      w.notes ?? "",
      w.raceId ?? "",
    ]
      .map(escapeCsvField)
      .join(",")
  );
  return [CSV_HEADERS.join(","), ...rows].join("\n");
}

export async function exportWorkoutsToCSV(workouts: Workout[]): Promise<void> {
  try {
    const csv = workoutsToCsvString(workouts);
    const fileUri = `${FileSystem.cacheDirectory}triathlon_workouts_${Date.now()}.csv`;
    await FileSystem.writeAsStringAsync(fileUri, csv, { encoding: FileSystem.EncodingType.UTF8 });
    await shareFile(fileUri, "text/csv", "Экспорт тренировок (CSV)");
  } catch (error) {
    Alert.alert("Ошибка экспорта", "Не удалось экспортировать тренировки в CSV.");
  }
}

async function shareFile(uri: string, mimeType: string, dialogTitle: string): Promise<void> {
  const isAvailable = await Sharing.isAvailableAsync();
  if (!isAvailable) {
    Alert.alert("Файл сохранён", uri);
    return;
  }
  await Sharing.shareAsync(uri, { mimeType, dialogTitle });
}

// ============================================================
// FIT экспорт (упрощённый бинарный энкодер по спецификации Garmin FIT)
// ============================================================

const FIT_EPOCH_OFFSET_SEC = 631065600; // секунд между 1970-01-01 и 1989-12-31 (эпоха FIT)

const SPORT_BY_DISCIPLINE: Record<Discipline, number> = { run: 1, bike: 2, swim: 5 };

// Стандартная таблица CRC-16 из спецификации протокола FIT
const FIT_CRC_TABLE = [
  0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401,
  0xa001, 0x6c00, 0x7800, 0xb401, 0x5000, 0x9c01, 0x8801, 0x4400,
];

function fitCrc16(bytes: number[]): number {
  let crc = 0;
  for (const byte of bytes) {
    let tmp = FIT_CRC_TABLE[crc & 0xf]!;
    crc = (crc >> 4) & 0x0fff;
    crc = crc ^ tmp ^ FIT_CRC_TABLE[byte & 0xf]!;
    tmp = FIT_CRC_TABLE[crc & 0xf]!;
    crc = (crc >> 4) & 0x0fff;
    crc = crc ^ tmp ^ FIT_CRC_TABLE[(byte >> 4) & 0xf]!;
  }
  return crc;
}

/** Простой бинарный буфер для последовательной записи little-endian значений. */
class ByteWriter {
  bytes: number[] = [];
  u8(v: number) {
    this.bytes.push(v & 0xff);
  }
  u16(v: number) {
    this.bytes.push(v & 0xff, (v >> 8) & 0xff);
  }
  u32(v: number) {
    this.bytes.push(v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >> 24) & 0xff);
  }
}

/** Определение сообщения session (global mesg #18): timestamp, start_time, sport, elapsed_time, distance. */
function writeSessionDefinition(w: ByteWriter, localType: number) {
  w.u8(0x40 | localType); // definition message header
  w.u8(0); // reserved
  w.u8(0); // little-endian architecture
  w.u16(18); // global message number: session
  w.u8(5); // число полей
  // field_def_num, size, base_type
  w.u8(253); w.u8(4); w.u8(0x86); // timestamp (uint32)
  w.u8(2); w.u8(4); w.u8(0x86); // start_time (uint32)
  w.u8(5); w.u8(1); w.u8(0x00); // sport (enum)
  w.u8(7); w.u8(4); w.u8(0x86); // total_elapsed_time (uint32, scale 1000)
  w.u8(9); w.u8(4); w.u8(0x86); // total_distance (uint32, scale 100)
}

function writeSessionData(w: ByteWriter, localType: number, workout: Workout) {
  const startEpoch = Math.floor(workout.date.getTime() / 1000) - FIT_EPOCH_OFFSET_SEC;
  w.u8(0x00 | localType); // data message header
  w.u32(startEpoch); // timestamp
  w.u32(startEpoch); // start_time
  w.u8(SPORT_BY_DISCIPLINE[workout.discipline]); // sport
  w.u32(Math.round(workout.duration * 60 * 1000)); // elapsed_time, scale 1000 (мс из секунд)
  w.u32(Math.round(workout.distance * 1000 * 100)); // distance, scale 100 (см из км*1000м)
}

function writeFileIdDefinition(w: ByteWriter) {
  w.u8(0x40 | 0);
  w.u8(0);
  w.u8(0);
  w.u16(0); // global message number: file_id
  w.u8(3);
  w.u8(0); w.u8(1); w.u8(0x00); // type (enum) = 4 (activity) записывается ниже
  w.u8(1); w.u8(2); w.u8(0x84); // manufacturer (uint16)
  w.u8(4); w.u8(4); w.u8(0x86); // time_created (uint32)
}

function writeFileIdData(w: ByteWriter) {
  const now = Math.floor(Date.now() / 1000) - FIT_EPOCH_OFFSET_SEC;
  w.u8(0x00 | 0);
  w.u8(4); // type = activity
  w.u16(255); // manufacturer = development
  w.u32(now); // time_created
}

/** Кодирует список тренировок в бинарный .fit файл (base64) с валидным заголовком и CRC. */
export function encodeWorkoutsToFit(workouts: Workout[]): string {
  const body = new ByteWriter();
  writeFileIdDefinition(body);
  writeFileIdData(body);

  const SESSION_LOCAL_TYPE = 1;
  writeSessionDefinition(body, SESSION_LOCAL_TYPE);
  for (const w of workouts) {
    writeSessionData(body, SESSION_LOCAL_TYPE, w);
  }

  const dataSize = body.bytes.length;

  const header = new ByteWriter();
  header.u8(12); // header size
  header.u8(0x10); // protocol version
  header.u16(100); // profile version
  header.u32(dataSize); // размер блока данных
  header.bytes.push(0x2e, 0x46, 0x49, 0x54); // ".FIT"

  const fileBytes = [...header.bytes, ...body.bytes];
  const crc = fitCrc16(fileBytes);
  const crcWriter = new ByteWriter();
  crcWriter.u16(crc);

  const allBytes = [...fileBytes, ...crcWriter.bytes];
  return uint8ArrayToBase64(new Uint8Array(allBytes));
}

const BASE64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let result = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]!;
    const b1 = i + 1 < bytes.length ? bytes[i + 1]! : undefined;
    const b2 = i + 2 < bytes.length ? bytes[i + 2]! : undefined;

    result += BASE64_CHARS[b0 >> 2];
    result += BASE64_CHARS[((b0 & 0x03) << 4) | (b1 !== undefined ? b1 >> 4 : 0)];
    result += b1 !== undefined ? BASE64_CHARS[((b1 & 0x0f) << 2) | (b2 !== undefined ? b2 >> 6 : 0)] : "=";
    result += b2 !== undefined ? BASE64_CHARS[b2 & 0x3f] : "=";
  }
  return result;
}

export async function exportWorkoutsToFIT(workouts: Workout[]): Promise<void> {
  try {
    const base64 = encodeWorkoutsToFit(workouts);
    const fileUri = `${FileSystem.cacheDirectory}triathlon_workouts_${Date.now()}.fit`;
    await FileSystem.writeAsStringAsync(fileUri, base64, { encoding: FileSystem.EncodingType.Base64 });
    await shareFile(fileUri, "application/octet-stream", "Экспорт тренировок (FIT)");
  } catch (error) {
    Alert.alert("Ошибка экспорта", "Не удалось экспортировать тренировки в FIT.");
  }
}

// ============================================================
// PDF экспорт плана подготовки
// ============================================================

const PHASE_LABELS: Record<string, string> = {
  base: "База",
  build: "Интенсивность",
  peak: "Пик",
  taper: "Тапер",
};

function buildPlanHtml(plan: TrainingPlan, race: Race): string {
  const rows = plan.weeks
    .map(
      (week) => `
        <tr>
          <td>${week.weekNumber}</td>
          <td>${PHASE_LABELS[week.phase] ?? week.phase}</td>
          <td>${week.swimHours.toFixed(1)} ч</td>
          <td>${week.bikeHours.toFixed(1)} ч</td>
          <td>${week.runHours.toFixed(1)} ч</td>
          <td>${(week.swimHours + week.bikeHours + week.runHours).toFixed(1)} ч</td>
          <td>${week.keyWorkouts.join("<br/>")}</td>
        </tr>`
    )
    .join("");

  return `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: -apple-system, Helvetica, Arial, sans-serif; padding: 24px; color: #121212; }
          h1 { font-size: 20px; margin-bottom: 4px; }
          h2 { font-size: 14px; font-weight: normal; color: #555; margin-top: 0; }
          table { width: 100%; border-collapse: collapse; margin-top: 16px; }
          th, td { border: 1px solid #ddd; padding: 8px; font-size: 11px; text-align: left; vertical-align: top; }
          th { background: #1565C0; color: white; }
          tr:nth-child(even) { background: #f5f7fa; }
        </style>
      </head>
      <body>
        <h1>План подготовки: ${race.name}</h1>
        <h2>Дистанция: ${race.distance} · Дата старта: ${race.date.toLocaleDateString("ru-RU")} · Всего недель: ${plan.totalWeeks}</h2>
        <table>
          <thead>
            <tr>
              <th>Неделя</th>
              <th>Фаза</th>
              <th>Плавание</th>
              <th>Вело</th>
              <th>Бег</th>
              <th>Всего</th>
              <th>Ключевые тренировки</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </body>
    </html>`;
}

export async function exportPlanToPDF(plan: TrainingPlan, race: Race): Promise<void> {
  try {
    const html = buildPlanHtml(plan, race);
    const { uri } = await Print.printToFileAsync({ html });
    await shareFile(uri, "application/pdf", "Экспорт плана подготовки (PDF)");
  } catch (error) {
    Alert.alert("Ошибка экспорта", "Не удалось создать PDF отчёт плана.");
  }
}
