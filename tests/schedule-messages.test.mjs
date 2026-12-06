import { expect, test } from "bun:test";
import { buildScheduleMessageTargets } from "../src/lib/schedule-messages.ts";

test("schedule messages are grouped by deacon with their own services and service history", () => {
  const targets = buildScheduleMessageTargets(
    [
      { userId: "deacon-a", name: "مينا", phone: "01000000000", serviceName: "البولس" },
      { userId: "deacon-a", name: "مينا", phone: "01000000000", serviceName: "الإبركسيس" },
      { userId: "deacon-b", name: "بطرس", phone: null, serviceName: "خدمة الهيكل" },
    ],
    new Map([[
      "deacon-a",
      "2026-10-02",
    ]]),
  );

  expect(targets).toHaveLength(2);
  expect(targets.find((target) => target.userId === "deacon-a")).toMatchObject({
    name: "مينا",
    phone: "01000000000",
    serviceNames: ["البولس", "الإبركسيس"],
    lastServiceDate: "2026-10-02",
  });
  expect(targets.find((target) => target.userId === "deacon-b")).toMatchObject({
    name: "بطرس",
    serviceNames: ["خدمة الهيكل"],
    lastServiceDate: null,
  });
});