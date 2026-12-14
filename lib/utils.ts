const TZ = "Asia/Seoul";

export function fmtDate(iso: string) {
  return new Intl.DateTimeFormat("ko-KR", { timeZone: TZ, dateStyle: "medium" }).format(new Date(iso));
}

export function fmtDateTime(iso: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: TZ,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function fmtWon(n: number) {
  return `${n.toLocaleString("ko-KR")}원`;
}

/** ISO 시각 → <input type="datetime-local">용 KST 문자열 */
export function toKstInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() + 9 * 3600 * 1000);
  return d.toISOString().slice(0, 16);
}

/** <input type="datetime-local"> 값(KST로 간주) → ISO */
export function fromKstInput(v: string) {
  if (!v) return null;
  const d = new Date(`${v}:00+09:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function currentKstYear() {
  return Number(new Intl.DateTimeFormat("en", { timeZone: TZ, year: "numeric" }).format(new Date()));
}

/** PostgREST 필터 문자열에 쓰일 사용자 입력 정리 */
export function cleanSearch(q: string | undefined) {
  return (q ?? "").replace(/[%_,.()*\\:"']/g, " ").trim().slice(0, 50);
}

export function str(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

/** 경로에 ?error= / ?msg= 를 붙여 반환 */
export function withFlash(path: string, kind: "error" | "msg", text: string) {
  const url = new URL(path, "http://local");
  url.searchParams.set(kind, text);
  return url.pathname + url.search;
}

/** 내부 경로만 허용 (오픈 리다이렉트 방지) */
export function safePath(p: string | null | undefined, fallback = "/board") {
  return p && p.startsWith("/") && !p.startsWith("//") ? p : fallback;
}

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function sp(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}
