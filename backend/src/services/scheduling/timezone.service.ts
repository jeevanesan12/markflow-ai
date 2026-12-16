import { AppError } from "../../utils/appError";

export const isValidTimeZone = (timeZone: string): boolean => {
  try {
    Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch {
    return false;
  }
};

const getTimeZoneOffsetMs = (date: Date, timeZone: string): number => {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });

  const parts = formatter.formatToParts(date);
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = Number(part.value);
    }
  }

  const hour = map.hour === 24 ? 0 : map.hour;
  const asUtc = Date.UTC(
    map.year,
    map.month - 1,
    map.day,
    hour,
    map.minute,
    map.second
  );
  return asUtc - date.getTime();
};

export const parseScheduledTimeToUtc = (
  scheduledAtInput: string,
  timeZone = "UTC"
): Date => {
  if (!isValidTimeZone(timeZone)) {
    throw new AppError(`Invalid IANA timezone: ${timeZone}`, 400);
  }

  const trimmed = scheduledAtInput.trim();
  const hasExplicitOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);

  if (hasExplicitOffset) {
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError("Invalid scheduledAt timestamp", 400);
    }
    return parsed;
  }

  const match = trimmed.match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/
  );
  if (!match) {
    throw new AppError(
      "scheduledAt must be an ISO 8601 timestamp or YYYY-MM-DDTHH:mm local datetime",
      400
    );
  }

  const [, y, m, d, h, min, sec] = match;
  const wallClockUtc = Date.UTC(
    Number(y),
    Number(m) - 1,
    Number(d),
    Number(h),
    Number(min),
    Number(sec || "0")
  );

  const initialGuess = new Date(wallClockUtc);
  const firstOffset = getTimeZoneOffsetMs(initialGuess, timeZone);
  const adjusted = new Date(wallClockUtc - firstOffset);
  const secondOffset = getTimeZoneOffsetMs(adjusted, timeZone);
  return new Date(wallClockUtc - secondOffset);
};

export const formatDateInTimeZone = (
  date: Date,
  timeZone = "UTC"
): string => {
  if (!isValidTimeZone(timeZone)) {
    return date.toISOString();
  }
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short"
  }).format(date);
};
