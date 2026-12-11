import { Ticket } from "lucide-react";

function App() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-white">
          <Ticket size={32} />
        </div>

        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-indigo-600">
          Event Ticket Booking
        </p>

        <h1 className="text-4xl font-bold tracking-tight text-slate-900">
          Your next experience awaits.
        </h1>

        <p className="mt-4 leading-relaxed text-slate-500">
          Discover upcoming events, reserve your tickets,
          and manage your bookings in one place.
        </p>

        <div className="mt-8 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
          Frontend initialized successfully
        </div>
      </section>
    </main>
  );
}

export default App;
