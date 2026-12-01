import { MonitorActualizaciones } from './src/components/ActualizacionCard';
import AppNavigator from './src/navigation/AppNavigator';
import AppProviders from './src/hooks/AppProviders';
import AppErrorBoundary from './src/components/AppErrorBoundary';

export default function App() {
  return (
    <AppErrorBoundary>
      <AppProviders>
        <MonitorActualizaciones />
        <AppNavigator />
      </AppProviders>
    </AppErrorBoundary>
  );
}
