import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './api/queryClient.ts';
import { OfflineBanner } from './components/feedback/OfflineBanner.tsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { AppRouter } from './routes/AppRouter.jsx';

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <OfflineBanner />
        <AppRouter />
      </ToastProvider>
    </QueryClientProvider>
  );
}
