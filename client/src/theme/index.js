import { createTheme } from '@mui/material/styles';

// InciTool design tokens — calm, trustworthy, privacy-focused palette
export const tokens = {
  navy: '#0F2942',
  teal: '#1E6B7B',
  canvas: '#F4F7FA',
  card: '#FFFFFF',
  border: '#DCE4EC',
  text: '#16202A',
  muted: '#5A6B7C',
  confidentialBg: '#2B3A67',
  confidentialText: '#E8EEFF',
  indigo: '#312E81',
  success: '#1B6B4A',
  warning: '#9A5B13',
  danger: '#B42318',
  info: '#1D4ED8',
};

const theme = createTheme({
  palette: {
    primary: {
      main: tokens.navy,
      light: '#274a6b',
      dark: '#0a1e33',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: tokens.teal,
      light: '#2a8294',
      dark: '#154e5b',
      contrastText: '#FFFFFF',
    },
    error: {
      main: tokens.danger,
    },
    warning: {
      main: tokens.warning,
    },
    info: {
      main: tokens.info,
    },
    success: {
      main: tokens.success,
    },
    background: {
      default: tokens.canvas,
      paper: tokens.card,
    },
    text: {
      primary: tokens.text,
      secondary: tokens.muted,
    },
    divider: tokens.border,
    confidential: {
      main: tokens.confidentialBg,
      contrastText: tokens.confidentialText,
    },
  },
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
    h4: { fontWeight: 600 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 500,
          borderRadius: 8,
        },
        containedPrimary: {
          '&:hover': { backgroundColor: tokens.teal },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 1px 3px rgba(15, 41, 66, 0.08)',
          border: `1px solid ${tokens.border}`,
          borderRadius: 12,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 500 },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: tokens.navy,
          color: '#FFFFFF',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: tokens.navy,
          color: '#FFFFFF',
        },
      },
    },
  },
});

export default theme;
