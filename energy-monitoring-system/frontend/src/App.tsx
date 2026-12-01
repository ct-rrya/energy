import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { ToastContainer } from '@/components/common/Toast';
import { AuthProvider } from '@/contexts/AuthContext';
import { VisitorProvider } from '@/contexts/VisitorContext';
import { SocketProvider } from '@/contexts/SocketContext';
import { MaintenanceProvider } from '@/contexts/MaintenanceContext';
import { HardwareStatusProvider } from '@/contexts/HardwareStatusContext';
import { BleProvider } from '@/contexts/BleContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { router } from '@/routes';

/**
 * TanStack Query Client Configuration
 * 
 * Task 9.4: Optimized cache settings for performance:
 * - staleTime: 30s (data considered fresh for 30 seconds, reduces refetches)
 * - gcTime: 5min (keep unused data in cache for 5 minutes)
 * - refetchOnWindowFocus: false (prevent duplicate requests on focus)
 * - retry: 2 attempts for queries, disabled for mutations (prevents reusing single-use Turnstile tokens and duplicate writes)
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000, // 30 seconds
      gcTime: 5 * 60 * 1000, // 5 minutes (formerly cacheTime)
      retry: 2,
      refetchOnWindowFocus: false, // Task 9.4: Prevent duplicate requests on focus
    },
    mutations: {
      retry: false,
    },
  },
});

/**
 * Root App Component
 * Wraps application with all providers
 * 
 * FloatingChatButton is rendered globally here to be accessible
 * on all routes (Home and Dashboard).
 * Requirements: 4.1
 */
function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <VisitorProvider>
              <SocketProvider>
                <MaintenanceProvider>
                  <HardwareStatusProvider>
                    <BleProvider>
                      <RouterProvider router={router} />
                      <ToastContainer />
                    </BleProvider>
                  </HardwareStatusProvider>
                </MaintenanceProvider>
              </SocketProvider>
            </VisitorProvider>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
