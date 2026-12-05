import { expect, test } from "bun:test";
import { confirmedAttendanceRows, isAttendanceConfirmed } from "../src/lib/attendance-metrics.ts";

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