import { blockDurationMinutes, exportBlocks } from "@/lib/server/data";
import { fail, ownerKey, requireViewer } from "@/lib/server/guard";

function csvCell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export async function GET(request: Request) {
  try {
    const viewer = await requireViewer(request);
    if (viewer instanceof Response) return viewer;
    const url = new URL(request.url);
    const format = url.searchParams.get("format") === "csv" ? "csv" : "json";
    const rows = await exportBlocks(ownerKey(viewer));
    const blocks = rows.map((row) => ({
      id: row.id,
      activity: row.name,
      category: row.category,
      startedAt: new Date(row.started_at).toISOString(),
      endedAt: new Date(row.ended_at).toISOString(),
      durationMinutes: blockDurationMinutes(row),
      pauseMinutes: Math.round((Number(row.pause_ms) || 0) / 60000),
      intention: row.intention ?? "",
      source: row.source,
      steps: row.steps == null ? null : Number(row.steps),
    }));

    if (format === "csv") {
      const header = ["activity", "category", "startedAt", "endedAt", "durationMinutes", "pauseMinutes", "intention", "source", "steps"];
      const lines = [
        header.join(","),
        ...blocks.map((block) =>
          [
            csvCell(block.activity),
            csvCell(block.category),
            csvCell(block.startedAt),
            csvCell(block.endedAt),
            String(block.durationMinutes),
            String(block.pauseMinutes),
            csvCell(block.intention),
            csvCell(block.source),
            block.steps == null ? "" : String(block.steps),
          ].join(","),
        ),
      ];
      return new Response(lines.join("\n"), {
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": 'attachment; filename="good-blocks.csv"',
          "cache-control": "private, no-store",
        },
      });
    }

    return new Response(JSON.stringify({ exportedAt: new Date().toISOString(), blocks }, null, 2), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": 'attachment; filename="good-blocks.json"',
        "cache-control": "private, no-store",
      },
    });
  } catch (error) {
    return fail(error, "Could not export your blocks.");
  }
}
