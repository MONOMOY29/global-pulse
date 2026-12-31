const ONLINE_WINDOW_MS = 65_000;

function getRedisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ''), token };
}

async function redisPipeline(cfg, commands) {
  const res = await fetch(`${cfg.url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error(`Redis HTTP ${res.status}`);
  return res.json();
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const cfg = getRedisConfig();

  if (!cfg) {
    return res.status(200).json({
      configured: false,
      online: 1,
      totalVisitors: 1,
      peakOnline: 1,
      feedbackCount: 0,
      feedbacks: [],
    });
  }

  try {
    const now = Date.now();
    const cutoff = now - ONLINE_WINDOW_MS;

    // Portfolio report endpoint: GET /api/pulse?report=1
    if (req.method === 'GET' && req.query?.report === '1') {
      const results = await redisPipeline(cfg, [
        ['ZREMRANGEBYSCORE', 'gp:online', 0, cutoff],
        ['ZCARD', 'gp:online'],
        ['PFCOUNT', 'gp:visitors'],
        ['GET', 'gp:peak'],
        ['LLEN', 'gp:feedback'],
        ['LRANGE', 'gp:feedback', 0, 99],
      ]);

      const online = Number(results[1]?.result || 0);
      const totalVisitors = Number(results[2]?.result || 0);
      const peakOnline = Math.max(online, Number(results[3]?.result || 0));
      const feedbackCount = Number(results[4]?.result || 0);
      const rawFeedbacks = Array.isArray(results[5]?.result) ? results[5].result : [];
      const feedbacks = rawFeedbacks
        .map((item) => {
          try {
            return JSON.parse(item);
          } catch {
            return null;
          }
        })
        .filter(Boolean);

      return res.status(200).json({
        configured: true,
        online,
        totalVisitors,
        peakOnline,
        feedbackCount,
        feedbacks,
      });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

    // Feedback submission: POST /api/pulse { action: 'feedback', rating, message, city }
    if (req.method === 'POST' && body.action === 'feedback') {
      const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));
      const message = String(body.message || '').trim().slice(0, 240);
      const city = String(body.city || 'Global').trim().slice(0, 40);

      const entry = JSON.stringify({
        rating,
        message,
        city,
        at: new Date(now).toISOString(),
      });

      await redisPipeline(cfg, [
        ['LPUSH', 'gp:feedback', entry],
        ['LTRIM', 'gp:feedback', 0, 199],
      ]);

      return res.status(200).json({ ok: true });
    }

    // Live viewer heartbeat: POST /api/pulse { sid }
    const sid = String(body.sid || req.query?.sid || '')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 48);

    const commands = [['ZREMRANGEBYSCORE', 'gp:online', 0, cutoff]];
    if (sid) {
      commands.push(['ZADD', 'gp:online', now, sid]);
      commands.push(['PFADD', 'gp:visitors', sid]);
    }
    commands.push(['ZCARD', 'gp:online']);
    commands.push(['PFCOUNT', 'gp:visitors']);
    commands.push(['GET', 'gp:peak']);

    const results = await redisPipeline(cfg, commands);
    const offset = sid ? 3 : 1;
    const online = Math.max(1, Number(results[offset]?.result || 1));
    const totalVisitors = Math.max(online, Number(results[offset + 1]?.result || online));
    const prevPeak = Number(results[offset + 2]?.result || 0);
    const peakOnline = Math.max(online, prevPeak);

    if (online > prevPeak) {
      await redisPipeline(cfg, [['SET', 'gp:peak', String(peakOnline)]]);
    }

    return res.status(200).json({
      configured: true,
      online,
      totalVisitors,
      peakOnline,
    });
  } catch {
    return res.status(200).json({
      configured: false,
      online: 1,
      totalVisitors: 1,
      peakOnline: 1,
    });
  }
}