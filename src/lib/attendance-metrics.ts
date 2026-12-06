export type AttendanceConfirmation = {
  confirmed_by: string | null;
  self_reported: boolean;
};

export function isAttendanceConfirmed(record: AttendanceConfirmation): boolean {
  return Boolean(record.confirmed_by) || !record.self_reported;
}

export function confirmedAttendanceRows<T extends AttendanceConfirmation>(rows: readonly T[]): T[] {
  return rows.filter(isAttendanceConfirmed);
}

export type DatedAttendanceRecord = AttendanceConfirmation & {
  present: boolean;
  scheduleDate: string;
};

export function consecutiveAbsenceCount(rows: readonly DatedAttendanceRecord[]): number {
  const latestFirst = [...rows]
    .filter((row) => row.scheduleDate && isAttendanceConfirmed(row))
    .sort((a, b) => b.scheduleDate.localeCompare(a.scheduleDate));

  let count = 0;
  for (const row of latestFirst) {
    if (row.present) break;
    count++;
  }
  return count;
}