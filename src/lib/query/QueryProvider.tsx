import { type ReactNode, lazy, Suspense } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { env } from '../../config/env.ts';
import { queryClient } from './queryClient.ts';

const ReactQueryDevtoolsLazy = env.isDev && env.enableQueryDevtools
  ? lazy(() =>
      import('@tanstack/react-query-devtools').then((mod) => ({
        default: mod.ReactQueryDevtools,
      }))
    )
  : null;

interface QueryProviderProps {
  children: ReactNode;
}

export function QueryProvider({ children }: QueryProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {ReactQueryDevtoolsLazy && (
        <Suspense fallback={null}>
          <ReactQueryDevtoolsLazy initialIsOpen={false} buttonPosition="bottom-left" />
        </Suspense>
      )}
    </QueryClientProvider>
  );
}
