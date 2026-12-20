import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import { ApiError } from './api/client';
import { watchSession } from './api/session';
import './styles.css';

// A 4xx answer is a final answer (not found, not allowed, bad input): retrying it only delays the
// error message. A network failure (the client reports it as status 0) and a 5xx answer are
// retried once.
const isClientError = (error: Error) => error instanceof ApiError && error.status >= 400 && error.status < 500;
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: (failures, error) => failures < 1 && !isClientError(error) } },
});
watchSession(queryClient);
const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
