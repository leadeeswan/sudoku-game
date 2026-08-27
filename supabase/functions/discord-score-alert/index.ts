type ScoreRecord = {
  id: number;
  nickname: string;
  difficulty: string;
  seconds: number;
  mistakes: number;
  hints_used: number;
  approved: boolean;
  review_reason: string | null;
  submitted_at: string;
};

type DatabaseWebhookPayload = {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  schema: string;
  record: ScoreRecord | null;
  old_record: ScoreRecord | null;
};

const LEVEL_NAMES: Record<string, string> = {
  easy: '쉬움',
  normal: '보통',
  hard: '어려움',
  expert: '전문가',
  master: '마스터',
  extreme: '극한',
};

const REASON_NAMES: Record<string, string> = {
  too_fast: '난이도 기준보다 너무 빠른 기록',
  frequent_submissions: '10분 이내 반복 제출',
  new_first_place: '새로운 주간 1위 후보',
};

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const remain = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remain}`;
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const expectedSecret = Deno.env.get('WEBHOOK_SECRET');
  const suppliedSecret = request.headers.get('x-webhook-secret');
  if (!expectedSecret || suppliedSecret !== expectedSecret) {
    return new Response('Unauthorized', { status: 401 });
  }

  const payload = await request.json() as DatabaseWebhookPayload;
  const score = payload.record;

  // 자동 승인 기록은 알리지 않고, 검토가 필요한 신규 기록만 알립니다.
  if (payload.type !== 'INSERT' || !score?.review_reason) {
    return Response.json({ skipped: true });
  }

  const discordWebhookUrl = Deno.env.get('DISCORD_WEBHOOK_URL');
  if (!discordWebhookUrl) {
    return new Response('Discord webhook is not configured', { status: 500 });
  }

  const submittedAt = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(score.submitted_at));

  const discordResponse = await fetch(discordWebhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: '스도쿠 랭킹 알림',
      allowed_mentions: { parse: [] },
      embeds: [{
        title: '🔎 검토가 필요한 새 기록',
        color: 0xb56043,
        fields: [
          { name: '닉네임', value: score.nickname, inline: true },
          { name: '난이도', value: LEVEL_NAMES[score.difficulty] ?? score.difficulty, inline: true },
          { name: '완료 시간', value: formatTime(score.seconds), inline: true },
          { name: '실수', value: String(score.mistakes), inline: true },
          { name: '힌트 사용', value: `${score.hints_used ?? 0}개`, inline: true },
          { name: '검토 사유', value: REASON_NAMES[score.review_reason] ?? score.review_reason, inline: false },
          { name: '제출 시각', value: `${submittedAt} KST`, inline: false },
        ],
        footer: { text: `score_submissions #${score.id}` },
      }],
    }),
  });

  if (!discordResponse.ok) {
    const detail = await discordResponse.text();
    console.error('Discord error:', discordResponse.status, detail);
    return new Response('Discord delivery failed', { status: 502 });
  }

  return Response.json({ delivered: true });
});
