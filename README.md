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
- 성공 기록 비로그인 제출, 관리자 승인 및 난이도별 주간 Top 5 랭킹
- 모바일/데스크톱 반응형 화면과 다크 모드

## Supabase 공용 랭킹 설정

1. Supabase에서 무료 프로젝트를 생성합니다.
2. Dashboard의 **SQL Editor**에서 `supabase-setup.sql` 전체를 한 번 실행합니다.
3. **Project Settings → API**에서 Project URL과 공개용 Publishable key를 복사합니다.
4. `supabase-config.js`의 `url`, `publishableKey`를 실제 값으로 교체합니다.
5. 변경 사항을 GitHub에 push하면 GitHub Pages에서도 공용 랭킹이 동작합니다.

`secret` 또는 `service_role` 키는 브라우저 파일에 절대 넣지 마세요. 기록 승인은 Supabase의 **Table Editor → score_submissions**에서 정상 기록의 `approved` 값을 `true`로 변경하면 됩니다. 랭킹은 한국 시간 월요일 00:00부터 일요일 23:59까지 승인된 기록 중 난이도별 상위 5개를 표시합니다.
