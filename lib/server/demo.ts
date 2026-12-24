import "server-only";

import { randomUUID } from "node:crypto";
import { addCalendarDays, zonedLocalToUtc, zonedParts } from "../time";
import { sql, withTransaction } from "./db";

type Sample = {
  slug: string;
  daysAgo: number;
  hour: number;
  minute: number;
  durationMin: number;
  intention: string;
};

const SAMPLES: Sample[] = [
  { slug: "workout", daysAgo: 0, hour: 7, minute: 10, durationMin: 50, intention: "Easy strength session" },
  { slug: "read", daysAgo: 0, hour: 12, minute: 20, durationMin: 35, intention: "A chapter over lunch" },
  { slug: "smoothie", daysAgo: 0, hour: 16, minute: 5, durationMin: 20, intention: "" },
  { slug: "walk", daysAgo: 1, hour: 8, minute: 0, durationMin: 40, intention: "Around the neighborhood" },
  { slug: "call-friend", daysAgo: 1, hour: 18, minute: 30, durationMin: 35, intention: "Catch up with Sam" },
  { slug: "guitar", daysAgo: 2, hour: 19, minute: 15, durationMin: 30, intention: "The new chord shapes" },
  { slug: "sauna", daysAgo: 2, hour: 17, minute: 40, durationMin: 25, intention: "" },
  { slug: "creative-project", daysAgo: 3, hour: 9, minute: 30, durationMin: 55, intention: "Outline the next section" },
  { slug: "healthy", daysAgo: 3, hour: 13, minute: 0, durationMin: 30, intention: "" },
  { slug: "parents", daysAgo: 4, hour: 11, minute: 10, durationMin: 40, intention: "Sunday call" },
  { slug: "unplug", daysAgo: 4, hour: 21, minute: 0, durationMin: 45, intention: "Phone in the other room" },
  { slug: "content", daysAgo: 5, hour: 10, minute: 0, durationMin: 50, intention: "Draft the opening" },
  { slug: "text-friend", daysAgo: 5, hour: 15, minute: 20, durationMin: 15, intention: "" },
  { slug: "workout", daysAgo: 6, hour: 7, minute: 5, durationMin: 45, intention: "" },
  { slug: "read", daysAgo: 6, hour: 20, minute: 10, durationMin: 40, intention: "Finish the chapter" },
  { slug: "date", daysAgo: 8, hour: 14, minute: 0, durationMin: 35, intention: "Look at a few ideas" },
  { slug: "invest", daysAgo: 9, hour: 9, minute: 15, durationMin: 25, intention: "Monthly contribution" },
  { slug: "walk", daysAgo: 11, hour: 17, minute: 30, durationMin: 35, intention: "" },
  { slug: "guitar", daysAgo: 12, hour: 18, minute: 45, durationMin: 30, intention: "" },
  { slug: "donate", daysAgo: 13, hour: 10, minute: 40, durationMin: 20, intention: "The local food fund" },
  { slug: "creative-project", daysAgo: 16, hour: 9, minute: 0, durationMin: 50, intention: "" },
  { slug: "call-friend", daysAgo: 18, hour: 19, minute: 0, durationMin: 30, intention: "" },
  { slug: "sauna", daysAgo: 22, hour: 16, minute: 20, durationMin: 25, intention: "" },
  { slug: "read", daysAgo: 25, hour: 21, minute: 5, durationMin: 35, intention: "" },
];

export async function clearDemo(owner: string): Promise<void> {
  await sql("delete from blocks where owner = $1 and source = 'demo'", [owner]);
}

export async function loadDemo(owner: string, timeZone: string): Promise<void> {
  const today = zonedParts(new Date(), timeZone);
  const activities = await sql<{ id: string; slug: string }>(
    "select id, slug from activities where owner = $1 and slug is not null and archived = false",
    [owner],
  );
  const bySlug = new Map(activities.map((row) => [row.slug, row.id]));

  await withTransaction(async (query) => {
    await query("delete from blocks where owner = $1 and source = 'demo'", [owner]);
    for (const sample of SAMPLES) {
      const activityId = bySlug.get(sample.slug);
      if (!activityId) continue;
      const day = addCalendarDays(today.year, today.month, today.day, -sample.daysAgo);
      const start = zonedLocalToUtc(day.year, day.month, day.day, sample.hour, sample.minute, timeZone);
      if (start.getTime() > Date.now() - 60_000) continue;
      const end = new Date(start.getTime() + sample.durationMin * 60_000);
      await query(
        `insert into blocks (id, owner, user_id, activity_id, started_at, ended_at, pause_ms, intention, target_minutes, source)
         values ($1, $2, $2, $3, $4, $5, 0, $6, null, 'demo')`,
        [randomUUID(), owner, activityId, start.toISOString(), end.toISOString(), sample.intention],
      );
    }
  });
}
