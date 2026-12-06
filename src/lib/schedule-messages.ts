import { formatFridayDate } from "./services";

export type ScheduleMessageAssignment = {
  userId: string;
  name: string;
  phone: string | null;
  serviceName: string;
};

export type ScheduleMessageTarget = {
  userId: string;
  name: string;
  phone: string | null;
  serviceNames: string[];
  lastServiceDate: string | null;
};

export function buildScheduleMessageTargets(
  assignments: readonly ScheduleMessageAssignment[],
  lastServiceDates: ReadonlyMap<string, string>,
): ScheduleMessageTarget[] {
  const grouped = new Map<string, ScheduleMessageTarget>();

  for (const assignment of assignments) {
    const target = grouped.get(assignment.userId) ?? {
      userId: assignment.userId,
      name: assignment.name,
      phone: assignment.phone,
      serviceNames: [],
      lastServiceDate: lastServiceDates.get(assignment.userId) ?? null,
    };

    if (!target.serviceNames.includes(assignment.serviceName)) {
      target.serviceNames.push(assignment.serviceName);
    }
    grouped.set(assignment.userId, target);
  }

  return Array.from(grouped.values()).sort((a, b) => a.name.localeCompare(b.name, "ar"));
}

export function buildScheduleMessage(
  target: ScheduleMessageTarget,
  scheduleDate: string,
  scheduleLabel: string,
): string {
  const services = target.serviceNames.map((name) => `• ${name}`).join("\n") || "• لم تُسند إليك خدمة بعد";
  const history = target.lastServiceDate
    ? `آخر خدمة مسجلة لك كانت يوم ${formatFridayDate(target.lastServiceDate)}.`
    : "لا يظهر لك دور سابق في الجداول المنشورة.";

  return `سلام ونعمة يا ${target.name} 🙏\n\nخدمتك في ${scheduleLabel} يوم ${formatFridayDate(scheduleDate)}:\n${services}\n\n${history}\n\nيرجى تأكيد الحضور أو تسجيل الاعتذار من التطبيق.\nربنا يبارك خدمتك.`;
}