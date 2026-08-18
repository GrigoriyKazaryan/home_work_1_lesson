# Triathlon Coach

Мобильное приложение для планирования и учёта триатлон-тренировок: дашборд, дневник тренировок, гонки, генератор тренировочного плана и аналитика нагрузки (CTL/ATL/TSB).

**Стек:** React Native + Expo (Expo Router), TypeScript (strict), Zustand + MMKV (с резервным копированием в AsyncStorage), NativeWind (Tailwind CSS), Victory Native (графики), Expo Notifications, Expo Print/FileSystem/Sharing (экспорт CSV/FIT/PDF).

## Структура проекта

```
app/                 # экраны (Expo Router: file-based routing)
  (tabs)/             — 5 вкладок: dashboard, training, races, plan, analytics
  settings.tsx         — настройки (тема, уведомления, профиль, импорт/экспорт)
  workout/[id].tsx      — детали/редактирование тренировки
  race/[id].tsx          — детали гонки (обратный отсчёт, прогноз, прогресс)
components/
  ui/                 — Button, Card, Input, ThemeToggle
  charts/              — VolumeChart, DistributionPie
  workout/              — WorkoutForm, WorkoutCard, WorkoutFilters
  race/                  — RaceCard, Countdown
store/                # Zustand-сторы с персистентностью через MMKV
utils/                # расчёты, экспорт/импорт, уведомления, шеринг
types/                # общие TypeScript-типы
hooks/                # useAppTheme — синхронизация темы с NativeWind
```

## Запуск проекта

### 1. Установка зависимостей

```bash
npm install
```

### 2. Запуск dev-сервера

```bash
npx expo start
```

Далее выберите платформу:
- `i` — открыть в iOS Simulator (требуется Xcode, только macOS)
- `a` — открыть в Android Emulator (требуется Android Studio)
- отсканируйте QR-код приложением **Expo Go** на реальном устройстве

### 3. Сборка dev-client / нативных проектов (при необходимости)

Приложение использует нативные модули (уведомления, MMKV, медиатека, шаринг), которые **не полностью работают в обычном Expo Go** на новых SDK — рекомендуется собрать dev-client:

```bash
npx expo prebuild
npx expo run:ios      # или
npx expo run:android
```

## Настройка прав доступа

### Android
Права уже прописаны в `app.json → expo.android.permissions`:
- `POST_NOTIFICATIONS` — локальные уведомления (Android 13+)
- `SCHEDULE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED` — точные напоминания и их восстановление после перезагрузки
- `READ_EXTERNAL_STORAGE` / `WRITE_EXTERNAL_STORAGE` — сохранение экспортированных файлов и скриншотов в галерею

При первом запуске приложение само запросит разрешение на уведомления (`requestNotificationPermissions` в `app/_layout.tsx`) и на доступ к галерее — при попытке сохранить скриншот (`utils/share.ts`).

### iOS
Ключи `Info.plist` уже добавлены в `app.json → expo.ios.infoPlist`:
- `NSPhotoLibraryAddUsageDescription`, `NSPhotoLibraryUsageDescription` — сохранение скриншотов статистики в галерею
- `UIBackgroundModes: remote-notification` — для будущей интеграции push-уведомлений

Разрешение на локальные уведомления запрашивается через `expo-notifications` при первом запуске (системный диалог iOS).

### Плагины Expo (`app.json → expo.plugins`)
- `expo-router` — файловая маршрутизация
- `expo-notifications` — локальные уведомления (иконка/цвет задаются в конфиге)
- `expo-media-library` — сохранение изображений в галерею (для шеринга статистики)
- `expo-document-picker` — выбор CSV-файла при импорте
- `expo-image-picker`, `expo-font` — вспомогательные плагины

## Хранение данных

- Основное хранилище — **MMKV** (синхронное, быстрое) через `store/storage.ts`.
- При каждой записи данные дублируются в **AsyncStorage** как резервная копия; при отсутствии значения в MMKV (например, после сбоя) оно восстанавливается из резервной копии.
- Даты сериализуются в ISO-строки и автоматически восстанавливаются обратно в `Date` через `dateReviver` при чтении.
- Опциональная синхронизация с Firebase не включена в этот билд — сторы спроектированы так, что добавление удалённого backend сводится к замене storage-адаптера в `store/storage.ts`.

## Ключевые расчёты (`utils/calculations.ts`)

- **Недельный объём** по дисциплинам — `calculateWeeklyVolume` / `calculateVolumeByWeek`.
- **Зоны ЧСС по Карвонену** — `calculateKarvonenZones(maxHR, restingHR)`.
- **Прогноз финишного времени** — `forecastFinishTime` берёт средний темп по последним 3 завершённым тренировкам дисциплины.
- **CTL/ATL/TSB** — `calculateLoadSeries` считает нагрузку (session-RPE: длительность × RPE) и сглаживает её экспоненциально (постоянные времени 42 и 7 дней, аналог модели TrainingPeaks).
- **Темп ↔ скорость** — `paceToSpeed` / `speedToPace`.
- **Калории по MET** — `calculateCalories(discipline, zone, duration, weightKg)`.

## Экспорт / импорт (`utils/export.ts`, `utils/import.ts`)

- CSV — полный экспорт/импорт тренировок с маппингом колонок.
- FIT — собственный минимальный бинарный энкодер по спецификации протокола Garmin FIT (корректные заголовок, CRC-16, сообщения `file_id` и `session`); покрывает базовый сценарий переноса тренировок в Garmin Connect/Strava-совместимые инструменты.
- PDF — рендер HTML-таблицы плана подготовки через `expo-print`.

## Известные ограничения демо-сборки

- Иконки/сплэш в `assets/` — минимальные PNG-заглушки, замените на брендированные перед публикацией в сторы.
- Firebase-синхронизация не подключена (см. раздел «Хранение данных»).
- FIT-экспорт покрывает базовые поля сессии (не полноценный GPS-трек по точкам).
