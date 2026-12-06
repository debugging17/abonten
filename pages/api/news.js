const UPSTREAM_TIMEOUT_MS = 8000;

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const apiKey = process.env.NEWSDATA_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: 'News service is not configured.' });
    return;
  }

  // Free tier doesn't support from_date/to_date, use latest news
  const params = new URLSearchParams({
    apikey: apiKey,
    language: 'en',
    category: 'top',
    country: 'us,gb,ca,au',
    size: '10'
  });

  try {
    const response = await fetch(`https://newsdata.io/api/1/news?${params.toString()}`, {
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    if (!response.ok) {
      // Don't leak upstream error bodies to clients
      res.status(502).json({ error: 'News service is temporarily unavailable.' });
      return;
    }

    const payload = await response.json();
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.status(200).json({ articles: Array.isArray(payload?.results) ? payload.results : [] });
  } catch {
    res.status(502).json({ error: 'News service is temporarily unavailable.' });
  }
}
