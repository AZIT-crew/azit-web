import { vars } from '@azit/design-system';
import { Button } from '@azit/design-system/button';
import { Header } from '@azit/design-system/header';
import { AddImageIcon } from '@azit/design-system/icon';
import { Input } from '@azit/design-system/input';
import { AppScreen } from '@stackflow/plugin-basic-ui';
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { type ReactNode, useRef, useState } from 'react';

import { crewKeys } from '@/entities/Crew/api/keys';
import { scheduleKeys } from '@/entities/Schedule/api/keys';
import { userQueries } from '@/entities/User/api/queries';
import type { MyInfoResult } from '@/entities/User/model';
import {
  MAX_NICKNAME_LENGTH,
  nicknameSchema,
} from '@/entities/User/model/profile';
import { RoundProfileImage } from '@/entities/User/ui/RoundProfileImage';

import { BusinessError } from '@/shared/api/apiHandler';
import { postPresignedUrl, updateS3Upload } from '@/shared/api/handlers';
import { DEFAULT_PROFILE_IMAGE_BASE_URL } from '@/shared/constants/url';
import { bridge } from '@/shared/lib/bridge';
import { base64ToBlob } from '@/shared/lib/image';
import { useStack } from '@/shared/lib/stackflow/useStack';
import { useLimitedTextInput } from '@/shared/lib/useLimitedTextInput';
import { AsyncBoundary } from '@/shared/ui/async-boundary';
import { BackButton } from '@/shared/ui/button';
import { PageErrorFallback, QueryErrorFallback } from '@/shared/ui/error';
import { AppLayout } from '@/shared/ui/layout';
import { PageLoader } from '@/shared/ui/loading/PageLoader';
import { toastError, toastSuccess } from '@/shared/ui/toast';

import * as styles from './index.css';
import { ProfileImagePickerBottomSheet } from './ProfileImagePickerBottomSheet';

const DEFAULT_PROFILE_IMAGE_COUNT = 6;

const getRandomDefaultProfileImageUrl = () => {
  const index = Math.floor(Math.random() * DEFAULT_PROFILE_IMAGE_COUNT) + 1;
  return `${DEFAULT_PROFILE_IMAGE_BASE_URL}/default_${index}.svg`;
};
const MAX_FILE_SIZE = 3 * 1024 * 1024;

function ProfileEditForm({ myInfo }: { myInfo: MyInfoResult }) {
  const queryClient = useQueryClient();
  const { pop } = useStack();

  const { reset: resetNickname, ...nicknameInput } = useLimitedTextInput({
    maxLength: MAX_NICKNAME_LENGTH,
    initialValue: myInfo.nickname,
  });
  const [nicknameError, setNicknameError] = useState<string | null>(null);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const [isPickerLoading, setIsPickerLoading] = useState(false);
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(false);
  const submittingRef = useRef(false);

  const { mutate: updateProfile, isPending } = useMutation({
    ...userQueries.updateMyProfile,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: userQueries.myInfoKey(),
        }),
        queryClient.invalidateQueries({ queryKey: crewKeys.membersAll() }),
        queryClient.invalidateQueries({ queryKey: scheduleKeys.all }),
      ]);
      toastSuccess('프로필이 수정되었습니다.');
      pop('Mypage');
    },
    onError: (error) => {
      if (error instanceof BusinessError && error.code.includes('NICKNAME')) {
        setNicknameError(error.message);
        return;
      }
      toastError(
        error instanceof BusinessError
          ? error.message
          : '프로필 수정에 실패했습니다. 다시 시도해주세요.'
      );
    },
    onSettled: () => {
      submittingRef.current = false;
    },
  });

  const currentNickname = nicknameInput.value;
  const isBusy = isPending || isPickerLoading;

  const handleNicknameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    nicknameInput.onChange(e);
    if (nicknameError) setNicknameError(null);
  };

  const handleNicknameRemove = () => {
    resetNickname();
    setNicknameError(null);
  };

  const handleProfileImageBadgeClick = () => {
    if (isBusy || submittingRef.current) return;
    setIsBottomSheetOpen(true);
  };

  const handlePickImage = async (source: 'library' | 'camera') => {
    setIsBottomSheetOpen(false);
    setIsPickerLoading(true);
    try {
      const result = await bridge.pickProfileImage(source);
      if (result.success) {
        const {
          result: { presignedUrl, imageUrl },
        } = await postPresignedUrl('MEMBER_PROFILE', result.fileName);

        const blob = base64ToBlob(result.base64, result.mimeType);

        if (blob.size > MAX_FILE_SIZE) {
          throw new Error('파일 크기는 3MB 이하여야 합니다.');
        }

        await updateS3Upload(presignedUrl, blob, result.mimeType);
        setProfileImageUrl(imageUrl);
      }
    } catch (error) {
      if (error instanceof Error) {
        toastError(error.message);
      }
    } finally {
      setIsPickerLoading(false);
    }
  };

  const handleSelectDefault = () => {
    setIsBottomSheetOpen(false);
    setProfileImageUrl(getRandomDefaultProfileImageUrl());
  };

  const handleSubmit = () => {
    if (isBusy || submittingRef.current) return;

    const validation = nicknameSchema.safeParse(currentNickname);
    if (!validation.success) {
      setNicknameError(validation.error.issues[0].message);
      return;
    }

    submittingRef.current = true;
    updateProfile({
      nickname: currentNickname,
      imageUrl: profileImageUrl ?? myInfo?.profileImageUrl ?? '',
    });
  };

  return (
    <AppScreen backgroundColor={vars.colors.white}>
      <AppLayout>
        <div className={styles.headerWrapper}>
          <Header
            left={<BackButton disabled={isBusy} />}
            center="프로필 수정"
          />
        </div>
        <div className={styles.mainContainer}>
          <div className={styles.profileImageWrapper}>
            <RoundProfileImage
              src={profileImageUrl ?? myInfo?.profileImageUrl}
              size={96}
              className={styles.profileImage}
            />
            <button
              type="button"
              aria-label="프로필 이미지 변경"
              disabled={isBusy}
              className={
                styles.editBadgeWrapper[isPickerLoading ? 'loading' : 'idle']
              }
              onClick={handleProfileImageBadgeClick}
            >
              <div className={styles.editBadgeOuter} />
              <div className={styles.editBadgeInner}>
                <AddImageIcon size={16} color="inherit" />
              </div>
            </button>
          </div>
          <div className={styles.nicknameSection}>
            <span className={styles.nicknameLabel}>닉네임</span>
            <Input
              {...nicknameInput}
              readOnly={isBusy}
              placeholder="닉네임을 입력해주세요"
              onChange={handleNicknameChange}
              onRemove={
                !isBusy && currentNickname.length > 0
                  ? handleNicknameRemove
                  : undefined
              }
              state={nicknameError ? 'error' : undefined}
            >
              <Input.Description
                left={nicknameError}
                right={`${currentNickname.length}/${MAX_NICKNAME_LENGTH}`}
              />
            </Input>
          </div>
        </div>
        <div className={styles.footerWrapper}>
          <Button
            state="active"
            onClick={handleSubmit}
            disabled={!currentNickname || isPickerLoading}
            isLoading={isPending}
          >
            수정하기
          </Button>
        </div>
      </AppLayout>
      <ProfileImagePickerBottomSheet
        isOpen={isBottomSheetOpen}
        onClose={() => setIsBottomSheetOpen(false)}
        onSelectLibrary={() => handlePickImage('library')}
        onSelectCamera={() => handlePickImage('camera')}
        onSelectDefault={handleSelectDefault}
      />
    </AppScreen>
  );
}

function ProfileEditShell({ children }: { children: ReactNode }) {
  return (
    <AppScreen backgroundColor={vars.colors.white}>
      <AppLayout>
        <Header left={<BackButton />} center="프로필 수정" />
        {children}
      </AppLayout>
    </AppScreen>
  );
}

function ProfileEditContent() {
  const { data } = useSuspenseQuery(userQueries.myInfoQuery());
  if (!data.result) {
    return (
      <ProfileEditShell>
        <PageErrorFallback message="프로필 정보를 찾을 수 없어요" />
      </ProfileEditShell>
    );
  }
  return <ProfileEditForm myInfo={data.result} />;
}

export function UserProfileEditPage() {
  return (
    <AsyncBoundary
      suspenseFallback={
        <ProfileEditShell>
          <PageLoader />
        </ProfileEditShell>
      }
      errorFallback={({ reset }) => (
        <ProfileEditShell>
          <QueryErrorFallback
            message="프로필을 불러오지 못했어요"
            onRetry={reset}
          />
        </ProfileEditShell>
      )}
    >
      <ProfileEditContent />
    </AsyncBoundary>
  );
}
