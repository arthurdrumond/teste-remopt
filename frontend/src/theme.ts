import { alpha, createTheme } from '@mui/material/styles';

const primaryMain = '#2e7d32';

export const primarySoft = alpha(primaryMain, 0.1);

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: primaryMain, dark: '#1b5e20', light: '#4caf50', contrastText: '#ffffff' },
    secondary: { main: '#f59e0b', contrastText: '#ffffff' },
    success: { main: '#16a34a' },
    error: { main: '#dc2626' },
    warning: { main: '#d97706' },
    background: { default: '#f4f7f5', paper: '#ffffff' },
    text: { primary: '#17241e', secondary: '#5b6b63' },
    divider: 'rgba(16, 40, 30, 0.10)',
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: [
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
    h4: { fontWeight: 800, letterSpacing: '-0.02em' },
    h5: { fontWeight: 800, letterSpacing: '-0.01em' },
    h6: { fontWeight: 700 },
    subtitle1: { fontWeight: 600 },
    button: { fontWeight: 600, textTransform: 'none' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: '#f4f7f5' },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(255,255,255,0.85)',
          backdropFilter: 'blur(10px)',
          color: '#17241e',
          borderBottom: '1px solid rgba(16,40,30,0.08)',
          boxShadow: 'none',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 18,
          border: '1px solid rgba(16,40,30,0.08)',
          boxShadow: '0 1px 2px rgba(16,40,30,0.04)',
          transition: 'transform .18s ease, box-shadow .18s ease, border-color .18s ease',
          '&:hover': {
            transform: 'translateY(-3px)',
            boxShadow: '0 14px 30px rgba(16,40,30,0.12)',
            borderColor: alpha(primaryMain, 0.35),
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        rounded: { borderRadius: 18 },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 10 },
        containedPrimary: {
          boxShadow: `0 4px 12px ${alpha(primaryMain, 0.28)}`,
          '&:hover': { boxShadow: `0 6px 18px ${alpha(primaryMain, 0.38)}` },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600, borderRadius: 8 },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { borderRadius: 10 },
      },
    },
    MuiToolbar: {
      styleOverrides: { root: { minHeight: 68 } },
    },
  },
});

export { theme };
export default theme;
