import type { RouteConfig } from '@/app/routes/types';
import { lazyImport } from '@/app/routes/utils';

/**
 * 네비게이션 1탭 페이지는 Eager 로딩을 적용해요.
 */
import { HomePage } from '@/pages/Home/HomePage';
import { LoginPage } from '@/pages/Login/LoginPage';
import { LoginRedirectPage } from '@/pages/Login/LoginRedirectPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { SchedulePage } from '@/pages/Schedule/SchedulePage';

import type { ActivityName } from '@/shared/lib/stackflow/activityPaths';

const AppleLinkRedirectPage = lazyImport(
  () => import('@/pages/Login/AppleLinkRedirectPage'),
  'AppleLinkRedirectPage'
);
const OnboardingTermAgreePage = lazyImport(
  () => import('@/pages/Onboarding/OnboardingTermAgreePage'),
  'OnboardingTermAgreePage'
);
const OnboardingPage = lazyImport(
  () => import('@/pages/Onboarding/OnboardingPage'),
  'OnboardingPage'
);
const OnboardingCompletePage = lazyImport(
  () => import('@/pages/Onboarding/OnboardingCompletePage'),
  'OnboardingCompletePage'
);
const UserPage = lazyImport(() => import('@/pages/User/UserPage'), 'UserPage');
const CrewBannedStatusPage = lazyImport(
  () => import('@/pages/Crew/CrewBannedStatusPage'),
  'CrewBannedStatusPage'
);
const ScheduleDetailPage = lazyImport(
  () => import('@/pages/Schedule/ScheduleDetailPage'),
  'ScheduleDetailPage'
);
const ScheduleEditPage = lazyImport(
  () => import('@/pages/Schedule/ScheduleEditPage'),
  'ScheduleEditPage'
);
const ScheduleMembersPage = lazyImport(
  () => import('@/pages/Schedule/ScheduleMembersPage'),
  'ScheduleMembersPage'
);
const ScheduleCreatePage = lazyImport(
  () => import('@/pages/Schedule/ScheduleCreatePage'),
  'ScheduleCreatePage'
);
const HomeNotificationPage = lazyImport(
  () => import('@/pages/Home/HomeNotificationPage'),
  'HomeNotificationPage'
);
const NoticeDetailPage = lazyImport(
  () => import('@/pages/Home/NoticeDetailPage'),
  'NoticeDetailPage'
);
const NoticeListPage = lazyImport(
  () => import('@/pages/Home/NoticeListPage'),
  'NoticeListPage'
);

const AttendancePage = lazyImport(
  () => import('@/pages/Crew/CrewAttendancePage'),
  'CrewAttendancePage'
);
const AddressSettingPage = lazyImport(
  () => import('@/pages/Address/AddressSettingPage'),
  'AddressSettingPage'
);
const AddressRegisterPage = lazyImport(
  () => import('@/pages/Address/AddressRegisterPage'),
  'AddressRegisterPage'
);
const AddressSearchPage = lazyImport(
  () => import('@/pages/Address/AddressSearchPage'),
  'AddressSearchPage'
);
const AddressEditPage = lazyImport(
  () => import('@/pages/Address/AddressEditPage'),
  'AddressEditPage'
);
const SettingsTermDetailPage = lazyImport(
  () => import('@/pages/Settings/SettingsTermDetailPage'),
  'SettingsTermDetailPage'
);
const CrewMemberManagePage = lazyImport(
  () => import('@/pages/Crew/CrewMemberManagePage'),
  'CrewMemberManagePage'
);
const CrewMemberViewPage = lazyImport(
  () => import('@/pages/Crew/CrewMemberViewPage'),
  'CrewMemberViewPage'
);
const UserProfileEditPage = lazyImport(
  () => import('@/pages/User/UserProfileEditPage'),
  'UserProfileEditPage'
);
const CrewInfoEditPage = lazyImport(
  () => import('@/pages/Crew/CrewInfoEditPage'),
  'CrewInfoEditPage'
);
const ScheduleLocationPage = lazyImport(
  () => import('@/pages/Schedule/ScheduleLocationPage'),
  'ScheduleLocationPage'
);
const CrewPage = lazyImport(() => import('@/pages/Crew/CrewPage'), 'CrewPage');
const SettingsPage = lazyImport(
  () => import('@/pages/Settings/SettingsPage'),
  'SettingsPage'
);
const SettingsLoginInfoPage = lazyImport(
  () => import('@/pages/Settings/SettingsLoginInfoPage'),
  'SettingsLoginInfoPage'
);
const SettingsCrewNotificationPage = lazyImport(
  () => import('@/pages/Settings/SettingsCrewNotificationPage'),
  'SettingsCrewNotificationPage'
);

export const routes = [
  {
    name: 'LoginPage',
    element: LoginPage,
    withAuth: false,
  },
  {
    name: 'OnboardingTermAgreePage',
    element: OnboardingTermAgreePage,
    withAuth: true,
  },
  {
    name: 'OnboardingPage',
    element: OnboardingPage,
    withAuth: true,
  },
  {
    name: 'OnboardingCompletePage',
    element: OnboardingCompletePage,
    withAuth: true,
  },
  {
    name: 'LoginRedirectPage',
    element: LoginRedirectPage,
    withAuth: false,
  },
  {
    name: 'AppleLinkRedirectPage',
    element: AppleLinkRedirectPage,
    withAuth: true,
  },
  {
    name: 'HomePage',
    element: HomePage,
    withAuth: true,
  },
  {
    name: 'HomeNotificationPage',
    element: HomeNotificationPage,
    withAuth: true,
  },
  {
    name: 'NoticeDetailPage',
    element: NoticeDetailPage,
    withAuth: true,
  },
  {
    name: 'NoticeListPage',
    element: NoticeListPage,
    withAuth: true,
  },
  {
    name: 'SchedulePage',
    element: SchedulePage,
    withAuth: true,
  },
  {
    name: 'ScheduleCreatePage',
    element: ScheduleCreatePage,
    withAuth: true,
  },
  {
    name: 'NotFoundPage',
    element: NotFoundPage,
    withAuth: false,
  },
  {
    name: 'Mypage',
    element: UserPage,
    withAuth: true,
  },
  {
    name: 'CrewBannedStatusPage',
    element: CrewBannedStatusPage,
    withAuth: true,
  },
  {
    name: 'ScheduleDetailPage',
    element: ScheduleDetailPage,
    withAuth: true,
  },
  {
    name: 'ScheduleEditPage',
    element: ScheduleEditPage,
    withAuth: true,
  },
  {
    name: 'ScheduleMembersPage',
    element: ScheduleMembersPage,
    withAuth: true,
  },
  {
    name: 'AttendancePage',
    element: AttendancePage,
    withAuth: true,
  },
  {
    name: 'AddressSettingPage',
    element: AddressSettingPage,
    withAuth: true,
  },
  {
    name: 'AddressRegisterPage',
    element: AddressRegisterPage,
    withAuth: true,
  },
  {
    name: 'AddressSearchPage',
    element: AddressSearchPage,
    withAuth: true,
  },
  {
    name: 'AddressEditPage',
    element: AddressEditPage,
    withAuth: true,
  },
  {
    name: 'SettingsTermDetailPage',
    element: SettingsTermDetailPage,
    withAuth: false,
  },
  {
    name: 'CrewMemberManagePage',
    element: CrewMemberManagePage,
    withAuth: true,
  },
  {
    name: 'CrewMemberViewPage',
    element: CrewMemberViewPage,
    withAuth: true,
  },
  {
    name: 'ScheduleLocationPage',
    element: ScheduleLocationPage,
    withAuth: true,
  },
  {
    name: 'UserProfileEditPage',
    element: UserProfileEditPage,
    withAuth: true,
  },
  {
    name: 'CrewInfoEditPage',
    element: CrewInfoEditPage,
    withAuth: true,
  },
  {
    name: 'CrewPage',
    element: CrewPage,
    withAuth: true,
  },
  {
    name: 'SettingsPage',
    element: SettingsPage,
    withAuth: true,
  },
  {
    name: 'SettingsLoginInfoPage',
    element: SettingsLoginInfoPage,
    withAuth: true,
  },
  {
    name: 'SettingsCrewNotificationPage',
    element: SettingsCrewNotificationPage,
    withAuth: true,
  },
] as const satisfies readonly RouteConfig[];

// ACTIVITY_PATHS에 있는 화면이 모두 routes에 등록됐는지 컴파일 타임에 확인해요.
type UnregisteredActivity = Exclude<
  ActivityName,
  (typeof routes)[number]['name']
>;
export const _isEveryActivityRegistered: [UnregisteredActivity] extends [never]
  ? true
  : UnregisteredActivity = true;
