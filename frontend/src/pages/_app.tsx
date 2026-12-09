import { useRef } from 'react';
import type { AppProps } from 'next/app';
import { Provider } from 'react-redux';
import { ThemeProvider, CssBaseline, Box } from '@mui/material';
import { theme } from '../theme';
import { makeStore, type AppStore } from '../store';
import CartPersistence from '../store/CartPersistence';
import Navbar from '../components/Navbar';

export default function App({ Component, pageProps }: AppProps) {
  const storeRef = useRef<AppStore | null>(null);

  if (!storeRef.current) {
    storeRef.current = makeStore();
  }

  return (
    <Provider store={storeRef.current}>
      <CartPersistence />
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
          <Navbar />
          <Component {...pageProps} />
        </Box>
      </ThemeProvider>
    </Provider>
  );
}
