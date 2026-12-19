import { setupWorker } from 'msw/browser';
import { handlers } from './handlers.ts';

/** Optional MSW browser Service Worker for Network-tab API mocking in development. */
export const mockWorker = setupWorker(...handlers);
