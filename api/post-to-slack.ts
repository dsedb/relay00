// /api/post-to-slack.ts
export const runtime = 'nodejs'; // 明示（任意）

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    // 簡易ベアラー認証
    const auth = request.headers.get('authorization');
    const expected = `Bearer ${process.env.ACTION_SECRET}`;
    if (!auth) {
      return new Response('Unauthorized with !auth.', { status: 401 });
    }
    if (auth !== expected) {
      return new Response('Unauthorized:[' + auth + ']!=[' + expected + ']', { status: 401 });
    }

    let payload: any;
    try {
      payload = await request.json();
    } catch {
      return new Response('Invalid JSON', { status: 400 });
    }

    // 必須: text もしくは blocks のどちらか
    if (!payload?.text && !payload?.blocks) {
      return new Response('Missing "text" or "blocks"', { status: 400 });
    }

    // Slackへ中継
    const r = await fetch(process.env.SLACK_WEBHOOK_URL as string, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        text: payload.text,
        blocks: payload.blocks,
        // 任意: スレッド返信にしたい場合
        thread_ts: payload.thread_ts, // Webhookでもthread_tsが使えます
      }),
    });

    if (!r.ok) {
      const e = await r.text();
      return new Response(`Slack error: ${e}`, { status: 502 });
    }
    return Response.json({ ok: true });
  },
};
