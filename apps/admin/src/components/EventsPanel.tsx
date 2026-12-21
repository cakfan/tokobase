import { useEffect, useState } from "react";
import { apiFetch, type EventLogEntry } from "../api";

function pesan(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function EventsPanel() {
  const [events, setEvents] = useState<EventLogEntry[]>([]);
  const [error, setError] = useState("");

  async function load() {
    try {
      const data = await apiFetch<{ events: EventLogEntry[] }>("/api/v1/admin/settings/events");
      setEvents(data.events);
      setError("");
    } catch (err) {
      setError(pesan(err, "Gagal memuat event."));
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Event plugin</h2>
          <p className="muted">100 event terakhir yang dipancarkan aplikasi ke plugin.</p>
        </div>
        <button type="button" className="ghost" onClick={() => void load()}>Muat ulang</button>
      </div>
      {error && <p className="error">{error}</p>}
      <table>
        <thead><tr><th>Waktu</th><th>Event</th><th>Detail</th></tr></thead>
        <tbody>
          {events.map((event, index) => (
            <tr key={`${event.at}-${index}`}>
              <td>{new Date(event.at).toLocaleString("id-ID")}</td>
              <td>{event.type}</td>
              <td><code>{JSON.stringify(event.payload)}</code></td>
            </tr>
          ))}
        </tbody>
      </table>
      {events.length === 0 && <p className="muted">Belum ada event.</p>}
    </section>
  );
}
