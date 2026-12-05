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