import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#6750A4', // modern mor
      light: '#8D79C6',
      dark: '#4A2E8A',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#6827e0ff', // teal vurgu
      light: '#bdb9c2ff',
      dark: '#7f7de4ff',
      contrastText: '#082D2B',
    },
    background: {
      default: '#FAFAFD',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#121212',
      secondary: '#5C5F6A',
    },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundImage: 'linear-gradient(90deg, #6750A4, #6E8DFF)',
          boxShadow: '0 4px 16px rgba(0,0,0,0.08)'
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 10,
          fontWeight: 600,
        },
        containedPrimary: {
          boxShadow: '0 8px 24px rgba(103,80,164,0.35)'
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          boxShadow: '0 2px 10px rgba(0,0,0,0.06)'
        }
      }
    }
  }
});

export default theme;


