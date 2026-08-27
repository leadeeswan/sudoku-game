# 하루 한 판 · 스도쿠

설치 없이 실행할 수 있는 반응형 스도쿠 웹 게임입니다.

## 실행

`index.html`을 브라우저에서 열거나 아래 명령으로 로컬 서버를 실행하세요.

```bash
python3 -m http.server 8080
```

그런 다음 `http://localhost:8080`으로 접속합니다.

## 기능

- 쉬움, 보통, 어려움, 전문가, 마스터, 극한의 6단계 난이도
- 매 게임 무작위 퍼즐 생성 및 단일 해답 검증
- 숫자 메모, 지우기, 되돌리기, 힌트
- 실수 제한, 타이머, 일시정지, 키보드 조작
- 성공 결과의 실수·힌트 사용 수 표시 및 공용 기록 제출
- 관리자 자동/수동 승인 및 난이도별 주간 Top 5 랭킹
- 난이도별 월간 명예의 전당 Top 3와 금·은·동 메달 배지
- 모바일/데스크톱 반응형 화면과 다크 모드

## Supabase 공용 랭킹 설정

1. Supabase에서 무료 프로젝트를 생성합니다.
2. Dashboard의 **SQL Editor**에서 `supabase-setup.sql` 전체를 한 번 실행합니다.
3. **Project Settings → API**에서 Project URL과 공개용 Publishable key를 복사합니다.
4. `supabase-config.js`의 `url`, `publishableKey`를 실제 값으로 교체합니다.
5. 변경 사항을 GitHub에 push하면 GitHub Pages에서도 공용 랭킹이 동작합니다.

`secret` 또는 `service_role` 키는 브라우저 파일에 절대 넣지 마세요. 정상 범위 기록은 자동 승인됩니다. Supabase의 **Table Editor → score_submissions**에서 `review_reason`이 `too_fast`, `frequent_submissions`, `new_first_place`인 기록만 검토하면 됩니다. 정상 기록이면 `approved`만 `true`로 변경하면 됩니다. 랭킹은 한국 시간 월요일 00:00부터 일요일 23:59까지 승인된 기록 중 난이도별 상위 5개를 표시합니다.

자동 승인 최소 시간은 쉬움 30초, 보통 60초, 어려움 90초, 전문가 120초, 마스터 180초, 극한 240초입니다. 같은 브라우저에서 10분 이내 네 번째로 제출한 기록과 새로운 주간 1위 후보도 수동 검토 대상으로 남습니다.

## Discord 검토 알림

검토 대기 기록만 Discord 비공개 채널로 알릴 수 있습니다. Edge Function 코드는 `supabase/functions/discord-score-alert/index.ts`에 있습니다.

1. Discord 비공개 채널의 **채널 설정 → 연동 → 웹후크 → 새 웹후크**에서 Webhook URL을 복사합니다.
2. Supabase **Edge Functions → Secrets**에 `DISCORD_WEBHOOK_URL`로 저장합니다.
3. 충분히 긴 임의 문자열을 만들고 같은 Secrets 화면에 `WEBHOOK_SECRET`로 저장합니다.
4. Supabase **Edge Functions → Deploy a new function → Via Editor**에서 `discord-score-alert` 함수를 만들고 위 `index.ts` 코드를 붙여 넣어 배포합니다. JWT 검증은 끕니다. 함수 내부에서 `WEBHOOK_SECRET`을 별도로 검증합니다.
5. Supabase **Database → Webhooks → Create webhook**에서 `score_submissions` 테이블의 `INSERT` 이벤트를 선택합니다.
6. 호출 대상은 Supabase Edge Function `discord-score-alert`, 메서드는 `POST`로 지정합니다.
7. HTTP Header에 `x-webhook-secret`을 추가하고 값은 3번에서 만든 `WEBHOOK_SECRET`과 동일하게 입력합니다.

Discord Webhook URL과 `WEBHOOK_SECRET`은 GitHub 파일이나 브라우저 코드에 넣지 마세요. 자동 승인 기록은 알림을 보내지 않으며 `too_fast`, `frequent_submissions`, `new_first_place` 기록만 알립니다.

### Database Webhook 생성 시 3F000 오류가 나는 경우

`supabase_functions` 스키마 누락 오류가 발생하면 스키마를 직접 만들지 마세요. **Database → Extensions**에서 `pg_net`을 활성화한 다음 Vault에 아래 Secret을 추가합니다.

- `discord_score_alert_url`: 배포한 `discord-score-alert` Edge Function 전체 URL
- `discord_webhook_call_secret`: Edge Function Secrets의 `WEBHOOK_SECRET`과 동일한 값

이후 SQL Editor에서 `supabase-discord-trigger.sql`을 실행합니다. 이 트리거는 Dashboard Database Webhook과 같은 일을 `pg_net`으로 직접 수행하며, 검토가 필요한 기록만 Edge Function에 전달합니다.
