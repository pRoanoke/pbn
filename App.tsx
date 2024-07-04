import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { lazy, Suspense } from 'react';
import { Platform, Text } from 'react-native';

const LazyMain = lazy(() => import('./src/Main'));

// todo: loading spinner
export default function App() {
  return (
    <Suspense fallback={<Text>Loading...</Text>}>
      {Platform.OS === 'web' ? (
        <WithSkiaWeb
          getComponent={() => import('./src/Main')}
          fallback={<Text>Loading Skia...</Text>}
        />
      ) : (
        <LazyMain />
      )}
    </Suspense>
  );
}
