// worker/kugou-fallback.ts
// Same-origin fallback for KuGou's legacy playInfo endpoint.
export const handleKugouFallback = async (request: Request): Promise<Response> => {
  const hash = new URL(request.url).searchParams.get('hash') ?? '';
  if (!/^[0-9a-fA-F]{16,64}$/.test(hash)) {
    return Response.json({ status: 0, error: 'invalid hash' }, { status: 400 });
  }
  const headers = {
    'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    Referer: 'https://m.kugou.com/',
    Accept: 'application/json',
  };
  const urls = [
    `https://m.kugou.com/app/i/getSongInfo.php?cmd=playInfo&hash=${hash}`,
    `https://www.kugou.com/yy/index.php?r=play/getdata&hash=${hash}`,
  ];
  let last: unknown;
  for (const url of urls) {
    try {
      const response = await fetch(url, { headers });
      if (!response.ok) continue;
      const data = await response.json() as { url?: unknown; data?: { play_url?: unknown } };
      const playUrl = typeof data?.url === 'string' && data.url ? data.url
        : typeof data?.data?.play_url === 'string' ? data.data.play_url : '';
      if (playUrl) return Response.json({ status: 1, url: playUrl });
      last = data;
    } catch { /* try next endpoint */ }
  }
  return Response.json(
    { status: 0, error: '该歌曲为付费/VIP 或被酷狗风控拦截', upstream: last ?? null },
    { status: 502 },
  );
};
