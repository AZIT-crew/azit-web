# AZIT Web — Claude Code Guide

## 프로젝트 개요

AZIT는 크루(팀) 기반 일정 관리 플랫폼이다.  
주요 도메인: 스케줄, 크루, 주소, 마이페이지, 알림, 설정

**모노레포 위치:** `apps/web` (루트: `AZIT_Front`)

---

## 기술 스택

| 분류              | 라이브러리                                                |
| ----------------- | --------------------------------------------------------- |
| UI                | React 19, TypeScript (strict)                             |
| 빌드              | Vite 7                                                    |
| 라우팅/네비게이션 | Stackflow (앱 스택 기반)                                  |
| 서버 상태         | TanStack React Query v5                                   |
| 클라이언트 상태   | Zustand v5                                                |
| HTTP              | ky (Bearer 토큰 자동 주입, 401 시 토큰 갱신)              |
| API 타입          | openapi-typescript (자동 생성 → `shared/api/apiTypes.ts`) |
| 스타일            | Vanilla Extract (CSS-in-TS, 제로 런타임)                  |
| 폼 검증           | Zod v4                                                    |
| 에러 추적         | Sentry                                                    |
| 지도              | Naver Maps API                                            |
| 테스트            | Vitest + jsdom                                            |

---

## 아키텍처: Feature Sliced Design (FSD)

```
src/
├── app/          # 부트스트랩, 라우터, 프로바이더, 글로벌 스타일
├── entities/     # 도메인 모델 (api, model, ui, styles)
├── features/     # 사용자 인터랙션 단위
├── pages/        # 라우트 단위 화면 (features + widgets 조합)
├── shared/       # 공통 인프라 (API 클라이언트, 쿼리, 스토어, UI, 유틸)
└── widgets/      # 재사용 가능한 복합 UI 블록
```

각 슬라이스 내부 구조: `api/`, `model/`, `ui/`, `styles/`, `lib/`

---

## 디렉토리 구조

> `pages`·`widgets`·`features`·`entities`의 슬라이스 디렉토리는 모두 **PascalCase**다. (`azit-convention/filename-convention`이 검사)

### entities/

| 디렉토리        | 도메인        |
| --------------- | ------------- |
| `Address/`      | 주소록        |
| `Crew/`         | 크루(팀) 관리 |
| `Location/`     | 지오로케이션  |
| `Notification/` | 알림          |
| `Schedule/`     | 일정/이벤트   |
| `User/`         | 유저 프로필   |

### features/

`Address`, `Crew`, `Onboarding`, `Schedule`

도메인 단위로 하나의 슬라이스를 두고, 세부 기능은 슬라이스 안의 `api/`, `model/`, `ui/` 파일로 나눈다. (예전 `schedule-create`, `crew-join` 같은 kebab-case 슬라이스는 없다.)

### widgets/

`Notification`, `ScheduleAttendance`, `ScheduleForm`, `ScheduleSectionLayout`, `Skeleton`, `User`

### pages/ (도메인별 그룹)

```
pages/
├── Address/      # AddressSettingPage, AddressRegisterPage, AddressSearchPage, AddressEditPage
├── Crew/         # CrewPage, CrewInfoEditPage, CrewMemberManagePage, CrewMemberViewPage, CrewAttendancePage, CrewBannedStatusPage
├── Home/         # HomePage, HomeNotificationPage, NoticeListPage, NoticeDetailPage
├── Login/        # LoginPage, LoginRedirectPage(Kakao OAuth 콜백), AppleLinkRedirectPage
├── Onboarding/   # OnboardingPage, OnboardingTermAgreePage, OnboardingCompletePage
├── Schedule/     # SchedulePage, ScheduleDetailPage, ScheduleCreatePage, ScheduleEditPage, ScheduleMembersPage, ScheduleLocationPage
├── Settings/     # SettingsPage, SettingsLoginInfoPage, SettingsCrewNotificationPage, SettingsTermDetailPage
├── User/         # UserPage, UserProfileEditPage
└── NotFoundPage/
```

### shared/ui/

`shared/ui` 하위 디렉토리는 **kebab-case**다. (`async-boundary`, `bottom-sheet`, `naver-map` 등)

---

## FSD import 규칙

상위 레이어만 하위 레이어를 import할 수 있다: `app → pages → widgets → features → entities → shared`

- **`app`은 어떤 레이어도 import할 수 없다.** 화면 이동은 `@/shared/lib/stackflow/useFlow`, 화면 이름 타입은 `@/shared/lib/stackflow/activityPaths`의 `ActivityName`을 쓴다. (`@/app/routes/stackflow`를 import하면 shared → app → pages 순환이 생긴다)
- `@/features/{Slice}`는 `pages/{Slice}`, `features/{Slice}`, `widgets/`에서만 import한다.
- `@/widgets/{Slice}`, `@/entities/{Slice}`는 다른 슬라이스에서 import하지 않는다.

---

## 라우팅

- **화면 이름·경로:** `src/shared/lib/stackflow/activityPaths.ts` (`ACTIVITY_PATHS`, `ActivityName`)
- **화면 컴포넌트 연결:** `src/app/routes/config.ts` (`{ name, element, withAuth }`)
- **방식:** Stackflow 기반 스택 네비게이션 (앱처럼 동작)
- **이동:** `useFlow()` (`@/shared/lib/stackflow/useFlow`), 뒤로 가기 대체 경로가 필요하면 `useStack().pop(fallback)`
- **코드 스플리팅:** 1탭 페이지 외에는 `lazyImport()`로 lazy load
- **인증 가드:** `withAuth: true` 라우트는 `withAuth.tsx` HOC가 처리

라우트 추가 시 `activityPaths.ts`에 이름·경로를, `config.ts`에 컴포넌트를 함께 등록한다. 한쪽만 등록하면 `config.ts`에서 타입 에러가 난다.

---

## API 레이어

```
shared/api/apiClient.ts       # ky 기반 HTTP 클라이언트
shared/api/apiTypes.ts        # openapi-typescript 자동 생성 (수동 수정 금지)
shared/api/models/            # 도메인별 요청/응답 모델
{entities|features}/{Slice}/api/
  ├── get|post|put|patch|delete|update{Name}.ts   # 요청 함수 (HTTP 동사 prefix, 파일명 = export 이름)
  ├── keys.ts                 # 쿼리 키
  └── queries.ts              # TanStack Query 훅/옵션
```

- 조회는 `useSuspenseQuery` 계열 + `AsyncBoundary`로 처리한다. (`useQuery` 등은 lint:strict에서 막힘)

- 토큰: Bearer 자동 주입 → 401 시 네이티브 브릿지로 갱신 → 재시도
- 403 `INVALID_MEMBER_STATUS` → 크루 강퇴 상태 페이지로 리다이렉트
- API 타입 재생성: `pnpm run generate:api-types`

---

## 스타일링

- **Vanilla Extract** — 모든 스타일 파일은 `[ComponentName].css.ts`
- 컴포넌트와 같은 디렉토리에 위치 (`Button.tsx` + `Button.css.ts`)
- 글로벌 스타일: `src/app/styles/`
- CSS 변수: `src/shared/styles/`
- 런타임 className 조합: `clsx` 사용

---

## 네이밍 규칙

| 대상                 | 규칙                   | 예시                                 |
| -------------------- | ---------------------- | ------------------------------------ |
| 컴포넌트 파일        | PascalCase             | `ScheduleListItem.tsx`               |
| 스타일 파일          | PascalCase + `.css.ts` | `ScheduleListItem.css.ts`            |
| 유틸/훅 파일         | camelCase              | `useStack.ts`, `hangul.ts`           |
| 슬라이스 디렉토리    | PascalCase             | `Address/`, `Crew/`, `ScheduleForm/` |
| `shared/ui` 디렉토리 | kebab-case             | `async-boundary/`, `bottom-sheet/`   |
| API 파일             | HTTP 동사 prefix       | `getScheduleDetail.ts`               |
| 페이지 컴포넌트      | 도메인 + `Page` suffix | `ScheduleDetailPage`                 |
| 쿼리 훅              | `use` + 도메인 + 동작  | `useScheduleDetail`                  |

---

## 주요 커맨드

```bash
pnpm dev              # API 타입 생성 후 개발 서버 시작
pnpm build            # tsc 검사 + Vite 빌드
pnpm typecheck        # tsc --noEmit
pnpm lint             # ESLint (모든 규칙 warning, 에디터 안내용)
pnpm lint:strict      # CI 차단 규칙만 error로 검사 (FSD import, 네이밍 컨벤션, 에러 처리 구조)
pnpm test             # Vitest
pnpm generate:api-types  # OpenAPI → apiTypes.ts 재생성
```

---

## 공통 유틸 (shared/)

| 파일/훅                              | 용도                       |
| ------------------------------------ | -------------------------- |
| `lib/stackflow/useFlow.ts`           | Stackflow 화면 이동        |
| `lib/stackflow/useStack.ts`          | 대체 경로가 있는 뒤로 가기 |
| `lib/stackflow/activityPaths.ts`     | 화면 이름·경로 목록        |
| `lib/useFunnel.tsx`                  | 멀티스텝 폼                |
| `lib/usePullToRefresh.ts`            | 모바일 당겨서 새로고침     |
| `lib/hangul.ts`                      | 한글 처리 (es-hangul)      |
| `lib/image.ts`                       | 이미지 S3 업로드           |
| `store/auth.ts`                      | 인증 토큰/유저 전역 상태   |
| `store/addressSelection.ts`          | 주소 선택 전역 상태        |
| `ui/async-boundary/`                 | 에러 바운더리 + Suspense   |
| `ui/navigation/BottomNavigation.tsx` | 하단 네비게이션 바         |

---

## 주의사항

- `shared/api/apiTypes.ts`는 자동 생성 파일 — 직접 수정 금지
- 슬라이스 import 경로는 PascalCase 디렉토리명 정확히 사용 (`@/entities/Crew/...`, `@/features/Schedule/...`)
- Claude Code로 `apps/web/src` 파일을 수정하면 `.claude/hooks/lint-web-on-edit.sh`가 그 파일에 eslint를 돌려 결과를 돌려준다. 이번 작업과 관련된 경고는 바로 고친다.
- 페이지 import 경로는 도메인 그룹 포함 (`@/pages/Schedule/ScheduleDetailPage`)
- `tsconfig.app.json` 경로 별칭: `@/*` → `src/*`
