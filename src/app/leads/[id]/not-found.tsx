import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center shadow-lg">
        <p className="text-sm text-zinc-300">No encontramos este expediente.</p>
        <h1 className="mt-2 text-2xl font-semibold">Lead no disponible</h1>
        <Link href="/" className="mt-4 inline-block rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow">
          Volver al dashboard
        </Link>
      </div>
    </div>
  );
}
