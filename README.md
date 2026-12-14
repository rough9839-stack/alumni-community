# 동창회 커뮤니티 (Next.js 16 + Supabase)

대학교 동창회를 위한 회원제 커뮤니티 앱입니다. 가입 후 **관리자 승인**을 받은 정회원만 이용할 수 있습니다.

## 기능

| 회원 | 관리자 (`/admin`) |
|---|---|
| 게시판 (공지·자유·동문소식·경조사), 댓글, 신고 | 대시보드 (회원·활동·회비 통계, 입학년도별 분포) |
| 동문 명부 검색 (이름·회사·입학년도·학과·지역) | 회원 승인/거절/정지/활성화, 일괄 승인, 관리자 지정, 학적 정보 수정 |
| 연락처·이메일 공개 여부 설정 | 신고 처리 (숨기고 처리 / 기각), 게시글 고정·숨김·삭제, 댓글 숨김 |
| 행사 참석/불참 응답 (정원 자동 마감) | 행사 등록·수정·삭제, 참석자 명단 |
| 내 회비 납부 현황 | 연도별 회비 납부 기록, 납부/미납 필터 |

권한은 화면뿐 아니라 **DB의 RLS 정책과 트리거로 강제**됩니다. (예: 일반 회원은 API로 직접 호출해도 자기 권한·상태를 바꾸거나 공지를 쓸 수 없고, 비공개 연락처는 `member_directory` 뷰에서 가려집니다.)

## 시작하기

### 1. Supabase 프로젝트 준비
1. [supabase.com](https://supabase.com)에서 새 프로젝트를 만듭니다.
2. **SQL Editor**에서 `supabase/migrations/` 의 파일 3개를 이름 순서대로 실행합니다.
   - `..._init.sql` 스키마·RLS·트리거
   - `..._harden_functions.sql` 보안 Advisor 대응
   - `..._grants.sql` 테이블 권한 (최근 프로젝트는 자동 부여되지 않아 **필수**)
3. **Authentication → URL Configuration**
   - Site URL: `http://localhost:3000`
   - Redirect URLs: `http://localhost:3000/auth/callback` 추가 (배포 시 실제 도메인도 추가)

### 2. 환경 변수
`.env.local.example`을 `.env.local`로 복사하고 **Project Settings → API**의 값을 채웁니다.

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...   # publishable key 또는 anon key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 3. 실행
```
npm install
npm run dev
```
http://localhost:3000 접속

### 4. 첫 관리자 지정
앱에서 회원가입(메일 인증)을 한 뒤, Supabase **SQL Editor**에서 실행합니다.

```sql
update public.profiles
set role = 'admin', status = 'active'
where email = '본인이메일@example.com';
```

이후 다른 관리자 지정과 회원 승인은 `/admin` 화면에서 할 수 있습니다.

## Railway 배포

1. [railway.com](https://railway.com) → **New Project → Deploy from GitHub repo** → 이 저장소 선택
2. 서비스의 **Variables**에 `.env.local`과 같은 3개 변수 등록
   (`NEXT_PUBLIC_SITE_URL`은 발급받은 Railway 도메인, 예: `https://xxx.up.railway.app`)
3. **Settings → Networking → Generate Domain**
4. Supabase **Authentication → URL Configuration**
   - Site URL: Railway 도메인
   - Redirect URLs: `https://<Railway 도메인>/auth/callback` 추가

`NEXT_PUBLIC_*` 변수는 빌드 시점에 코드에 들어가므로, 변수를 바꾸면 **Redeploy**해야 반영됩니다.
`main` 브랜치에 푸시하면 자동으로 다시 배포됩니다.

## 구조

```
app/
  (auth)/        로그인·회원가입·로그아웃 액션
  auth/callback  메일 인증 링크 처리
  pending/       승인 대기·정지·거절 안내
  (member)/      정회원 영역 (board, directory, members, events, dues, profile)
  admin/         관리자 영역 (dashboard, members, posts, events, dues)
components/      공용 UI
lib/             Supabase 클라이언트, 인증 헬퍼, 타입, 유틸
proxy.ts         세션 갱신 + 비로그인 접근 차단 (Next.js 16의 middleware)
supabase/migrations/  DB 스키마·RLS·트리거·통계 함수
```

## 참고
- 회비는 납부 **기록**만 관리하며 결제 연동은 없습니다. 기본 금액은 `app/admin/dues/page.tsx`의 `DEFAULT_AMOUNT`에서 바꿀 수 있습니다.
- `member_directory` 뷰는 소유자 권한으로 실행되므로 Supabase 보안 Advisor에 "Security Definer View" 경고가 표시됩니다. 뷰 내부에서 `is_active_member()`로 접근을 제한하고 연락처를 가리도록 의도한 설계입니다.
