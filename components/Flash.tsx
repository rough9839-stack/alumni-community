import { sp } from "@/lib/utils";

export function Flash({ params }: { params: Record<string, string | string[] | undefined> }) {
  const error = sp(params.error);
  const msg = sp(params.msg);
  if (!error && !msg) return null;
  return (
    <div
      className={`mb-4 rounded-lg px-4 py-3 text-sm ${
        error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
      }`}
    >
      {error ?? msg}
    </div>
  );
}
