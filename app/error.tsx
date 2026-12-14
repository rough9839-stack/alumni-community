"use client";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-lg px-6 py-20 text-center">
      <h1 className="mb-2 text-xl font-bold">문제가 발생했습니다</h1>
      <p className="mb-6 text-sm text-slate-600">{error.message || "잠시 후 다시 시도해 주세요."}</p>
      <button className="btn" onClick={reset}>다시 시도</button>
    </main>
  );
}
