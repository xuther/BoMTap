// Collects finished daily games: POST /result { date, version, player, rounds }
// Clients can fake results (answers and scoring ship in game.js); this only checks shape.

const ORIGINS = ["https://bom-tap.xuther.com", "https://xuther.github.io"];
const ROUNDS = 5;
const VERSES = 6604;
const MAX_BODY = 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const respond = (origin, status) => {
  const headers = { Vary: "Origin" };
  if (ORIGINS.includes(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return new Response(null, { status, headers });
};

const int = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;

// Players submit their local date, which is at most a day from UTC's
function validDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date)) return false;
  const today = new Date().toISOString().slice(0, 10);
  return Math.abs(Date.parse(date) - Date.parse(today)) <= 864e5;
}

function validRound(r) {
  if (!Array.isArray(r) || r.length !== 4) return false;
  const [start, end, guess, points] = r;
  return [start, end, guess].every((x) => int(x, VERSES - 1)) && start <= end && int(points, 100)
    && (points === 100) === (guess >= start && guess <= end);
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin");
    const reply = (status) => respond(origin, status);
    if (new URL(req.url).pathname !== "/result") return reply(404);
    if (req.method !== "POST") return reply(405);
    if (!ORIGINS.includes(origin)) return reply(403);
    // The IP is only a rate-limit key; it is never stored
    const { success } = await env.LIMIT.limit({ key: req.headers.get("CF-Connecting-IP") ?? "unknown" });
    if (!success) return reply(429);

    let body;
    try {
      const text = await req.text();
      if (text.length > MAX_BODY) return reply(413);
      body = JSON.parse(text);
    } catch { return reply(400); }

    const { date, version, player, rounds } = body ?? {};
    if (!validDate(date) || typeof version !== "string" || !/^v\d{1,3}$/.test(version)
      || typeof player !== "string" || !UUID.test(player)
      || !Array.isArray(rounds) || rounds.length !== ROUNDS || !rounds.every(validRound)) return reply(400);

    const total = rounds.reduce((sum, r) => sum + r[3], 0);
    // First result wins; resubmits are no-ops
    await env.DB.prepare("INSERT OR IGNORE INTO results (date, version, player, total, rounds) VALUES (?, ?, ?, ?, ?)")
      .bind(date, version, player, total, JSON.stringify(rounds)).run();
    return reply(204);
  },
};
