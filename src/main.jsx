import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './i18n';
import App from './App.jsx';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext.jsx';
import { wakeServer } from './api/serverWake';
import { installImageFallback } from './utils/imageUrl';

// Start waking the free Render backend right away, before any page asks for data
wakeServer();
installImageFallback();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime:  1000 * 60 * 5, // 5 minutes before refetch
      retry:      1,              // retry failed requests once
      refetchOnWindowFocus: false, // don't refetch when tab is focused
    },
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>
);