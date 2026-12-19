/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { QueryProvider } from './lib/query/QueryProvider.tsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { NexTurnProvider } from './context/NexTurnContext.jsx';
import { OfflineBanner } from './components/feedback/OfflineBanner.tsx';
import { AppRouter } from './routes/AppRouter.jsx';

export default function App() {
  return (
    <QueryProvider>
      <ToastProvider>
        <OfflineBanner />
        <AuthProvider>
          <NexTurnProvider>
            <AppRouter />
          </NexTurnProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryProvider>
  );
}
