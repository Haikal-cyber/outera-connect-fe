import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/id";

dayjs.extend(relativeTime);
dayjs.locale("id");

export function dateFmt(iso: string | null | undefined): string {
  return iso ? dayjs(iso).format("D MMM YYYY") : "—";
}

export function dateTime(iso: string | null | undefined): string {
  return iso ? dayjs(iso).format("D MMM YYYY, HH:mm") : "—";
}

export function timeFmt(iso: string | null | undefined): string {
  return iso ? dayjs(iso).format("HH:mm") : "—";
}

/** Compact timestamp for conversation lists: time today, weekday this week, date otherwise. */
export function inboxTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = dayjs(iso);
  if (d.isSame(dayjs(), "day")) return d.format("HH:mm");
  if (d.isAfter(dayjs().subtract(6, "day"))) return d.format("ddd");
  return d.format("D/M/YY");
}

export function relativeTimeFmt(iso: string | null | undefined): string {
  return iso ? dayjs(iso).fromNow() : "—";
}

/** Short id-relative time used in dense table cells: "2 mnt lalu", "1 jam lalu". */
export function agoFmt(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = dayjs(iso);
  const mins = Math.max(0, dayjs().diff(d, "minute"));
  if (mins < 60) return `${Math.max(mins, 1)} mnt lalu`;
  const hours = dayjs().diff(d, "hour");
  if (hours < 24) return `${hours} jam lalu`;
  return `${dayjs().diff(d, "day")} hari lalu`;
}

/** Compact "42 mnt" / "2 jam" / "3 hari" for dense table cells. */
export function agoShortFmt(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = dayjs(iso);
  const mins = Math.max(0, dayjs().diff(d, "minute"));
  if (mins < 60) return `${Math.max(mins, 1)} mnt`;
  const hours = dayjs().diff(d, "hour");
  if (hours < 24) return `${hours} jam`;
  return `${dayjs().diff(d, "day")} hari`;
}

/** +62 812-3456-7890 style grouping for phone identifiers. */
export function phoneFmt(phone: string | null | undefined): string {
  if (!phone) return "—";
  const digits = phone.replace(/[^\d+]/g, "");
  const m = digits.match(/^(\+\d{2})(\d{3})(\d{3,4})(\d{3,4})(\d+)?$/);
  if (m) {
    const [, cc, a, b, c, rest] = m;
    return `${cc} ${a}-${b}-${[c, rest].filter(Boolean).join("-")}`;
  }
  return digits.replace(/(\d{4})(?=\d)/g, "$1-");
}
