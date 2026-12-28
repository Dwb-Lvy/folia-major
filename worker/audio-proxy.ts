// worker/audio-proxy.ts
// Same-origin audio proxy so iOS Safari (crossOrigin='anonymous' + WebAudio)
// can play KuGou/QQ audio whose CDN sends no CORS headers.
const ALLOWED_SUFFIXES = ['.kugou.com', '.qq.com', '.qpic.cn', '.gtimg.cn', '.music.tc.qq.com'];
const ALLOWED_HOSTS = new Set(['sharefs.kugou.com', 'fsandroidservice.kugou.com', 'trackercdn.kugou.com']);

export const handleAudioProxy = async (request: Request): Promise<Response> => {
  const target = new URL(request.url).searchParams.get('url') ?? '';
  let upstream: URL;
  try { upstream = new URL(target); } catch { return new Response('invalid url', { status: 400 }); }
  const host = upstream.hostname.toLowerCase();
  if (upstream.protocol !== 'https:' || !(ALLOWED_HOSTS.has(host) || ALLOWED_SUFFIXES.some((s) => host.endsWith(s)))) {
    return new Response('host not allowed', { status: 403 });
  }
  const headers = new Headers();
  const range = request.headers.get('Range');
  if (range) headers.set('Range', range);
  headers.set('User-Agent', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');
  headers.set('Referer', 'https://m.kugou.com/');
  const response = await fetch(upstream.toString(), { headers, redirect: 'follow' });
  const out = new Headers();
  for (const name of ['Content-Type', 'Content-Length', 'Content-Range', 'Accept-Ranges', 'ETag', 'Last-Modified']) {
    const value = response.headers.get(name);
    if (value) out.set(name, value);
  }
  if (!out.has('Content-Type')) out.set('Content-Type', 'audio/mpeg');
  if (!out.has('Accept-Ranges')) out.set('Accept-Ranges', 'bytes');
  out.set('Access-Control-Allow-Origin', '*');
  out.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges');
  out.set('Cache-Control', 'public, max-age=3600');
  return new Response(response.body, { status: response.status, headers: out });
};
