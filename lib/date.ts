import dayjs from "dayjs";
import buddhistEra from "dayjs/plugin/buddhistEra";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import "dayjs/locale/th";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(buddhistEra);

const ISO_DATE = "YYYY-MM-DD";
const TZ = "Asia/Bangkok";

export const toDate = (iso: string) => dayjs.utc(iso).toDate();
export const toIso = (d: Date) => dayjs.utc(d).format(ISO_DATE);
export const today = () => dayjs().tz(TZ).format(ISO_DATE);
/** Calendar day in Bangkok for a timestamp (e.g. `paidAt`), as `YYYY-MM-DD`. */
export const bangkokIso = (d: Date) => dayjs(d).tz(TZ).format(ISO_DATE);

/**
 * `iso` moved by `n` payment periods (negative goes back). Monthly steps keep
 * the day of month where possible: Jan 31 + 1 → Feb 28.
 */
export function addPeriods(
    iso: string,
    n: number,
    frequency: "WEEKLY" | "BIWEEKLY" | "MONTHLY",
): string {
    const d = dayjs.utc(iso);
    const moved =
        frequency === "MONTHLY"
            ? d.add(n, "month")
            : d.add((frequency === "WEEKLY" ? 1 : 2) * n, "week");
    return moved.format(ISO_DATE);
}

/** "2026-12" moved by `n` months → "2027-01" for n = 1. */
export const addMonths = (ym: string, n: number) =>
    dayjs.utc(`${ym}-01`).add(n, "month").format("YYYY-MM");

export const daysUntil = (iso: string, fromIso: string = today()) =>
    dayjs.utc(iso).diff(dayjs.utc(fromIso), "day");

const formatThai = (iso: string, pattern: string) =>
    dayjs(iso).locale("th").format(pattern);
export const thaiDate = (iso: string) => formatThai(iso, "D MMM BBBB");
export const thaiWeekday = (iso: string) => formatThai(iso, "dddd");
export const thaiMonth = (iso: string) => formatThai(iso, "MMMM BBBB");
export const thaiShortMonth = (iso: string) => formatThai(iso, "MMM");
export const thaiShortMonthYear = (iso: string) => formatThai(iso, "MMM BB");
