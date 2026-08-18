import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { Alert } from "react-native";
import type { Discipline, IntensityZone, RPE, Workout } from "../types";

export interface ColumnMapping {
  discipline: string;
  date: string;
  duration: string;
  distance: string;
  intensityZone: string;
  rpe: string;
  notes?: string;
}

export const DEFAULT_COLUMN_MAPPING: ColumnMapping = {
  discipline: "discipline",
  date: "date",
  duration: "duration_min",
  distance: "distance_km",
  intensityZone: "intensityZone",
  rpe: "rpe",
  notes: "notes",
};

export interface ParsedCsv {
  headers: string[];
  rows: Record<string, string>[];
}

/** Простой CSV-парсер с поддержкой кавычек и экранирования. */
export function parseCsv(content: string): ParsedCsv {
  const lines = content.split(/\r\n|\n/).filter((line) => line.length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };

  const parseLine = (line: string): string[] => {
    const fields: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i]!;
      if (inQuotes) {
        if (char === '"' && line[i + 1] === '"') {
          current += '"';
          i++;
        } else if (char === '"') {
          inQuotes = false;
        } else {
          current += char;
        }
      } else if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        fields.push(current);
        current = "";
      } else {
        current += char;
      }
    }
    fields.push(current);
    return fields;
  };

  const headers = parseLine(lines[0]!);
  const rows = lines.slice(1).map((line) => {
    const values = parseLine(line);
    const row: Record<string, string> = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] ?? "";
    });
    return row;
  });

  return { headers, rows };
}

const VALID_DISCIPLINES: Discipline[] = ["swim", "bike", "run"];

function clampIntensityZone(value: number): IntensityZone {
  const zone = Math.min(5, Math.max(1, Math.round(value)));
  return zone as IntensityZone;
}

function clampRpe(value: number): RPE {
  const rpe = Math.min(10, Math.max(1, Math.round(value)));
  return rpe as RPE;
}

/** Преобразует строки CSV в объекты Workout по заданному маппингу колонок. */
export function mapCsvRowsToWorkouts(
  rows: Record<string, string>[],
  mapping: ColumnMapping
): { workouts: Omit<Workout, "id" | "createdAt">[]; errors: string[] } {
  const workouts: Omit<Workout, "id" | "createdAt">[] = [];
  const errors: string[] = [];

  rows.forEach((row, index) => {
    try {
      const disciplineRaw = row[mapping.discipline]?.trim().toLowerCase() ?? "";
      if (!VALID_DISCIPLINES.includes(disciplineRaw as Discipline)) {
        errors.push(`Строка ${index + 2}: неизвестная дисциплина "${disciplineRaw}"`);
        return;
      }
      const date = new Date(row[mapping.date] ?? "");
      if (Number.isNaN(date.getTime())) {
        errors.push(`Строка ${index + 2}: некорректная дата`);
        return;
      }
      const duration = parseFloat(row[mapping.duration] ?? "0");
      const distance = parseFloat(row[mapping.distance] ?? "0");
      const intensityZone = clampIntensityZone(parseFloat(row[mapping.intensityZone] ?? "2"));
      const rpe = clampRpe(parseFloat(row[mapping.rpe] ?? "5"));

      workouts.push({
        discipline: disciplineRaw as Discipline,
        date,
        duration: Number.isFinite(duration) ? duration : 0,
        distance: Number.isFinite(distance) ? distance : 0,
        intensityZone,
        rpe,
        notes: mapping.notes ? row[mapping.notes] : undefined,
        completed: true,
      });
    } catch (error) {
      errors.push(`Строка ${index + 2}: не удалось разобрать данные`);
    }
  });

  return { workouts, errors };
}

/** Открывает системный выбор файла и парсит выбранный CSV. */
export async function pickAndParseCsvFile(): Promise<ParsedCsv | null> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["text/csv", "text/comma-separated-values", "public.comma-separated-values-text"],
      copyToCacheDirectory: true,
    });
    if (result.canceled || result.assets.length === 0) return null;

    const asset = result.assets[0]!;
    const content = await FileSystem.readAsStringAsync(asset.uri, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    return parseCsv(content);
  } catch (error) {
    Alert.alert("Ошибка импорта", "Не удалось прочитать выбранный файл.");
    return null;
  }
}
