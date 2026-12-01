"use client";

import { useEffect, useState } from "react";
import { MapPin, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch, ApiError } from "@/lib/api";
import type { CalendarEvent } from "@/types/workspace";

export default function EventsPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [location, setLocation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadEvents() {
    try {
      const data = await apiFetch<CalendarEvent[]>("/api/events");
      setEvents(data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? "Please sign in at /auth to manage your calendar events."
          : "Could not load events from backend."
      );
    }
  }

  useEffect(() => {
    loadEvents();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !startsAt) return;
    setSubmitting(true);
    try {
      const created = await apiFetch<CalendarEvent>("/api/events", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          starts_at: new Date(startsAt).toISOString(),
          location: location.trim() || null,
        }),
      });
      setEvents((prev) =>
        [...prev, created].sort((a, b) => a.starts_at.localeCompare(b.starts_at))
      );
      setTitle("");
      setStartsAt("");
      setLocation("");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create event.");
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteEvent(id: string) {
    await apiFetch<void>(`/api/events/${id}`, { method: "DELETE" });
    setEvents((prev) => prev.filter((ev) => ev.id !== id));
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Calendar &amp; Events</h1>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add Event</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Event title"
              required
            />
            <Input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              required
            />
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (optional)"
            />
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Add Event"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {events.map((ev) => (
          <Card key={ev.id}>
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-medium">{ev.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {new Date(ev.starts_at).toLocaleString()}
                  {ev.location ? (
                    <span className="inline-flex items-center gap-1 ml-3">
                      <MapPin className="h-3 w-3" /> {ev.location}
                    </span>
                  ) : null}
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => deleteEvent(ev.id)}>
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
