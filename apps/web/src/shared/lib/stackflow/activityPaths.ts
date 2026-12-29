/**
 * 화면(activity) 이름과 URL 경로 목록이에요.
 *
 * 하위 레이어(shared~pages)가 app 레이어를 import하지 않고도 타입이 붙은 이동을 할 수 있도록
 * 이름·경로는 여기 두고, 화면 컴포넌트 연결은 app/routes/config.ts가 맡아요.
 * 화면을 추가할 때는 여기와 config.ts 양쪽에 등록해요. (누락 시 config.ts에서 타입 에러)
 */
export const ACTIVITY_PATHS = {
  LoginPage: '/auth',
  OnboardingTermAgreePage: '/term-agree',
  OnboardingPage: '/onboarding',
  OnboardingCompletePage: '/onboarding/complete',
  LoginRedirectPage: '/auth/kakao/callback',
  AppleLinkRedirectPage: '/auth/apple/link-callback',
  HomePage: '/',
  HomeNotificationPage: '/notification',
  NoticeDetailPage: '/notice/:noticeId',
  NoticeListPage: '/notice',
  SchedulePage: '/schedule',
  ScheduleCreatePage: '/schedule/create',
  NotFoundPage: '/404',
  Mypage: '/mypage',
  CrewBannedStatusPage: '/crew-join/status/banned',
  ScheduleDetailPage: '/schedule/:id',
  ScheduleEditPage: '/schedule/:id/edit',
  ScheduleMembersPage: '/schedule/:id/members',
  AttendancePage: '/crew/:id/attendance',
  AddressSettingPage: '/address',
  AddressRegisterPage: '/address/register',
  AddressSearchPage: '/address/search',
  AddressEditPage: '/address/:id/edit',
  SettingsTermDetailPage: '/term-detail/:termType',
  CrewMemberManagePage: '/crew/:id/manage',
  CrewMemberViewPage: '/crew/:id/members',
  ScheduleLocationPage: '/schedule/location/search',
  UserProfileEditPage: '/mypage/profile/edit',
  CrewInfoEditPage: '/crew/:id/edit',
  CrewPage: '/crew/:id',
  SettingsPage: '/settings',
  SettingsLoginInfoPage: '/settings/login-info',
  SettingsCrewNotificationPage: '/settings/crew-notification',
} as const;

export type ActivityName = keyof typeof ACTIVITY_PATHS;
