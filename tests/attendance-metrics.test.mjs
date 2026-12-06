import { expect, test } from "bun:test";
import { confirmedAttendanceRows, consecutiveAbsenceCount, isAttendanceConfirmed } from "../src/lib/attendance-metrics.ts";

test("an unconfirmed self-report does not count toward attendance", () => {
  const pending = { confirmed_by: null, self_reported: true, present: true };

  expect(isAttendanceConfirmed(pending)).toBe(false);
  expect(confirmedAttendanceRows([pending])).toEqual([]);
});

test("staff-entered attendance remains countable without a confirmation marker", () => {
  const staffEntry = { confirmed_by: null, self_reported: false, present: true };

  expect(confirmedAttendanceRows([staffEntry])).toEqual([staffEntry]);
});

test("a self-report counts after a staff member confirms it", () => {
  const confirmed = { confirmed_by: "staff-user", self_reported: true, present: true };

  expect(confirmedAttendanceRows([confirmed])).toEqual([confirmed]);
});

test("consecutive absences count from the latest scheduled service and stop at attendance", () => {
  const rows = [
    { present: false, scheduleDate: "2026-10-16", confirmed_by: "staff", self_reported: false },
    { present: false, scheduleDate: "2026-10-09", confirmed_by: "staff", self_reported: false },
    { present: true, scheduleDate: "2026-10-02", confirmed_by: "staff", self_reported: false },
    { present: false, scheduleDate: "2026-09-25", confirmed_by: "staff", self_reported: false },
  ];

  expect(consecutiveAbsenceCount(rows)).toBe(2);
});

test("unconfirmed self-reports do not increase the consecutive absence count", () => {
  const rows = [
    { present: false, scheduleDate: "2026-10-16", confirmed_by: null, self_reported: true },
    { present: false, scheduleDate: "2026-10-09", confirmed_by: "staff", self_reported: false },
  ];

  expect(consecutiveAbsenceCount(rows)).toBe(1);
});