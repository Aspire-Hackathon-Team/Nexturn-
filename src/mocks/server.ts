import { setupServer } from 'msw/node';
import { handlers } from './handlers.ts';

/** MSW Node server for unit and integration testing. */
export const mockServer = setupServer(...handlers);
