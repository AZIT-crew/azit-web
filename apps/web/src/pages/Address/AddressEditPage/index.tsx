import { vars } from '@azit/design-system';
import { Button } from '@azit/design-system/button';
import { Header } from '@azit/design-system/header';
import { AppScreen } from '@stackflow/plugin-basic-ui';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useRef } from 'react';

import {
  addressQueries,
  useUpdateAddress,
} from '@/features/Address/api/queries';
import { useAddressForm } from '@/features/Address/model/useAddressForm';
import { AddressForm } from '@/features/Address/ui';

import { normalizeAddress } from '@/entities/Address/model/validation';

import { useFlow } from '@/shared/lib/stackflow/useFlow';
import { useStack } from '@/shared/lib/stackflow/useStack';
import { AsyncBoundary } from '@/shared/ui/async-boundary';
import { BackButton } from '@/shared/ui/button';
import { PageErrorFallback, QueryErrorFallback } from '@/shared/ui/error';
import { AppLayout } from '@/shared/ui/layout';
import { PageLoader } from '@/shared/ui/loading/PageLoader';

import * as styles from './index.css';

export function AddressEditPage({
  params,
}: {
  params: { id: string | number };
}) {
  const addressId = Number(params.id);
  const validId = Number.isSafeInteger(addressId) && addressId > 0;
  const { pop } = useStack();
  const mutation = useUpdateAddress();
  const back = () => pop('AddressSettingPage');

  return (
    <AppScreen backgroundColor={vars.colors.background_sub}>
      <AppLayout>
        <div className={styles.headerWrapper}>
          <Header
            left={<BackButton onClick={back} disabled={mutation.isPending} />}
            center="배송지 수정"
          />
        </div>
        {validId ? (
          <AsyncBoundary
            suspenseFallback={<PageLoader />}
            errorFallback={({ reset }) => (
              <QueryErrorFallback
                message="배송지를 불러오지 못했어요"
                onRetry={reset}
              />
            )}
          >
            <AddressEditContent
              addressId={addressId}
              mutation={mutation}
              onBack={back}
            />
          </AsyncBoundary>
        ) : (
          <AddressNotFound onBack={back} />
        )}
      </AppLayout>
    </AppScreen>
  );
}

interface AddressEditContentProps {
  addressId: number;
  mutation: ReturnType<typeof useUpdateAddress>;
  onBack: () => void;
}

function AddressEditContent({
  addressId,
  mutation,
  onBack,
}: AddressEditContentProps) {
  const { data } = useSuspenseQuery(addressQueries.addressesQuery());
  const address = data.result.find((item) => item.id === addressId);

  if (!address) return <AddressNotFound onBack={onBack} />;

  return (
    <AddressEditForm
      address={address}
      addressId={addressId}
      mutation={mutation}
      onBack={onBack}
    />
  );
}

function AddressEditForm({
  address,
  addressId,
  mutation,
  onBack,
}: AddressEditContentProps & {
  address: Parameters<typeof normalizeAddress>[0];
}) {
  const { push } = useFlow();
  const submitting = useRef(false);
  const { formValues, setFormValues, isValidForm, formKey } = useAddressForm(
    normalizeAddress(address)
  );
  const formId = `address-edit-${formKey}`;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!isValidForm || submitting.current) return;
    submitting.current = true;
    mutation.mutate(
      { id: addressId, payload: normalizeAddress(formValues) },
      {
        onSuccess: onBack,
        onSettled: () => {
          submitting.current = false;
        },
      }
    );
  };

  return (
    <>
      <div className={styles.mainContainer}>
        <div className={styles.formWrapper}>
          <AddressForm
            formId={formId}
            values={formValues}
            onValuesChange={setFormValues}
            onAddressSearchClick={() => push('AddressSearchPage', { formKey })}
            onSubmit={handleSubmit}
            disabled={mutation.isPending}
          />
        </div>
      </div>
      <div className={styles.footerWrapper}>
        <Button
          type="submit"
          form={formId}
          size="large"
          disabled={!isValidForm}
          state={isValidForm ? 'active' : 'disabled'}
          isLoading={mutation.isPending}
        >
          수정하기
        </Button>
      </div>
    </>
  );
}

function AddressNotFound({ onBack }: { onBack: () => void }) {
  return (
    <>
      <PageErrorFallback message="배송지를 찾을 수 없어요" />
      <Button state="outline" onClick={onBack}>
        배송지 목록으로
      </Button>
    </>
  );
}
