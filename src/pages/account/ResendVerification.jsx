import { useMutation } from '@tanstack/react-query';
import { MailWarning } from 'lucide-react';
import { api } from '../../api/client.ts';
import { Button } from '../../components/ui/Button';

export function ResendVerification({ text = 'Your email address is not confirmed yet.' }) {
  const send = useMutation({ mutationFn: () => api.post('auth/resend-verification/') });
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-amber-900">
      <p className="flex items-center gap-2.5">
        <MailWarning className="h-4 w-4 shrink-0" aria-hidden="true" />
        {send.isSuccess ? 'We sent you a new link. Please check your email.' : text}
      </p>
      {!send.isSuccess && (
        <Button size="sm" variant="secondary" loading={send.isPending} onClick={() => send.mutate()}>Send the link again</Button>
      )}
    </div>
  );
}
