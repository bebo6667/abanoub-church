export type ServiceType =
  | "morning_incense"
  | "gospel_matins"
  | "gospel_first"
  | "gospel_third"
  | "gospel_sixth"
  | "gospel_ninth"
  | "gospel_vespers"
  | "gospel_compline"
  | "paul_epistle"
  | "catholic_epistle"
  | "acts_reading"
  | "altar_service"
  | "altar_service_pre_gospel"
  | "altar_service_post_gospel"
  | "pascha_prophecies"
  | "pascha_sermon"
  | "pascha_psalm"
  | "pascha_gospel"
  | "pascha_tarh"
  | "screen_service";

export const SERVICE_LABELS: Record<ServiceType, string> = {
  morning_incense: "رفع بخور باكر",
  gospel_matins: "إنجيل باكر",
  gospel_first: "إنجيل الساعة الأولى",
  gospel_third: "إنجيل الساعة الثالثة",
  gospel_sixth: "إنجيل الساعة السادسة",
  gospel_ninth: "إنجيل الساعة التاسعة",
  gospel_vespers: "إنجيل الغروب",
  gospel_compline: "إنجيل النوم",
  paul_epistle: "البولس",
  catholic_epistle: "الكاثوليكون",
  acts_reading: "الإبركسيس",
  altar_service: "خدمة الهيكل",
  altar_service_pre_gospel: "خدمة الهيكل (من الحمل إلى الإنجيل)",
  altar_service_post_gospel: "خدمة الهيكل (من الإنجيل إلى نهاية القداس)",
  pascha_prophecies: "نبوات البصخة",
  pascha_sermon: "عظة الساعة",
  pascha_psalm: "مزمور الساعة",
  pascha_gospel: "إنجيل الساعة",
  pascha_tarh: "طرح الساعة",
  screen_service: "خدمة الشاشة",
};

export const SERVICE_ORDER: ServiceType[] = [
  "morning_incense",
  "gospel_matins",
  "gospel_third",
  "gospel_sixth",
  "gospel_ninth",
  "gospel_vespers",
  "gospel_compline",
  "paul_epistle",
  "catholic_epistle",
  "acts_reading",
  "altar_service_pre_gospel",
  "altar_service_post_gospel",
  "screen_service",
];


export const MULTI_SELECT_SERVICES: ServiceType[] = [
  "morning_incense",
  "altar_service_pre_gospel",
  "altar_service_post_gospel",
  "pascha_prophecies",
  "screen_service",
];

export type ScheduleType = "friday" | "occasion" | "holy_week";

export const SCHEDULE_TYPE_LABELS: Record<ScheduleType, string> = {
  friday: "قداس الجمعة",
  occasion: "قداس مناسبة",
  holy_week: "جدول أسبوع الآلام",
};

export const HOLY_WEEK_SERVICE_ORDER: ServiceType[] = [
  "pascha_prophecies",
  "pascha_sermon",
  "pascha_psalm",
  "pascha_gospel",
  "pascha_tarh",
];

export function getScheduleServiceOrder(scheduleType?: string | null): ServiceType[] {
  return scheduleType === "holy_week" ? HOLY_WEEK_SERVICE_ORDER : SERVICE_ORDER;
}

export const DECLINE_REASONS: Record<string, string> = {
  exams: "امتحانات",
  travel: "سفر",
  illness: "مرض",
  family: "ظروف عائلية",
  other: "سبب آخر",
};

export const ROLE_LABELS: Record<string, string> = {
  admin: "خادم رئيسي",
  deacon: "شماس",
  servant: "خادم",
  pending: "بانتظار الموافقة",
};

export const STATUS_LABELS: Record<string, string> = {
  pending: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
};

export type DeaconRank = "psaltos" | "agnostos" | "ibodiakon" | "diakon" | "archdiakon";
export const RANK_LABELS: Record<DeaconRank, string> = {
  psaltos: "ابصلتس",
  agnostos: "أغنسطس",
  ibodiakon: "إيبودياكون",
  diakon: "دياكون",
  archdiakon: "أرشي دياكون",
};
export const RANK_ORDER: DeaconRank[] = ["psaltos", "agnostos", "ibodiakon", "diakon", "archdiakon"];

export type EducationStage = "nursery" | "primary" | "preparatory" | "secondary" | "university" | "graduate";
export const EDUCATION_LABELS: Record<EducationStage, string> = {
  nursery: "حضانة",
  primary: "ابتدائي",
  preparatory: "إعدادي",
  secondary: "ثانوي",
  university: "جامعي",
  graduate: "خريج",
};
export const EDUCATION_ORDER: EducationStage[] = ["nursery", "primary", "preparatory", "secondary", "university", "graduate"];

export const STAGE_GRADES: Partial<Record<EducationStage, number>> = { nursery: 2, primary: 6, preparatory: 3, secondary: 3, university: 6 };
export const GRADE_NAMES = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس"];
export function gradeLabel(stage?: string | null, grade?: number | null) {
  if (!stage) return null;
  const base = EDUCATION_LABELS[stage as EducationStage] ?? stage;
  if (!grade) return base;
  if (stage === "nursery") return grade === 1 ? "KG1" : "KG2";
  if (stage === "university") return `${base} - الفرقة ${GRADE_NAMES[grade - 1]}`;
  return `الصف ${GRADE_NAMES[grade - 1]} ${base}`;
}

export function formatFridayDate(d: string) {
  try {
    return new Date(d).toLocaleDateString("ar-EG-u-nu-latn", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return d;
  }
}

/** Always returns a WhatsApp number with +20 prefix (Egypt). */
export function normalizeWhatsapp(raw?: string | null): string | null {
  if (!raw) return null;
  let digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("20")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return `+20${digits}`;
}

export function whatsappDigits(raw?: string | null): string | null {
  const n = normalizeWhatsapp(raw);
  return n ? n.replace(/\D/g, "") : null;
}

export function formatDate(d?: string | null) {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("ar-EG-u-nu-latn", {
      year: "numeric", month: "2-digit", day: "2-digit",
    });
  } catch { return d; }
}

export function mapsUrl(lat?: number | null, lng?: number | null): string | null {
  if (lat == null || lng == null) return null;
  // Opens Google Maps directly in navigation/directions mode to the location.
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
}
