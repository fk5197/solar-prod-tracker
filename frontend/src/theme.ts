import { createTheme } from '@mui/material/styles';

// Mobile-first, high-contrast palette tuned for sunlight readability.
// Construction orange as the action color — superintendents associate orange with
// the actionable layer (safety vests, traffic cones, jobsite signage).
export const theme = createTheme({
  palette: {
    mode: 'light',
    primary:   { main: '#ea580c', dark: '#9a3412', light: '#fb923c', contrastText: '#fff' },
    secondary: { main: '#0369a1', dark: '#075985', light: '#0284c7' },
    success:   { main: '#15803d' },
    warning:   { main: '#ca8a04' },
    error:     { main: '#b91c1c' },
    background: { default: '#fafafa', paper: '#ffffff' },
    text:      { primary: '#0a0a0a', secondary: '#525252' },
    divider: '#e5e7eb',
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Manrope", system-ui, -apple-system, "Segoe UI", sans-serif',
    htmlFontSize: 16,
    fontWeightRegular: 500,
    fontWeightMedium: 600,
    fontWeightBold: 700,
    h1: { fontWeight: 800, letterSpacing: '-0.025em' },
    h2: { fontWeight: 800, letterSpacing: '-0.025em' },
    h3: { fontWeight: 800, letterSpacing: '-0.02em' },
    h4: { fontWeight: 800, letterSpacing: '-0.02em' },
    h5: { fontWeight: 700, letterSpacing: '-0.01em' },
    h6: { fontWeight: 700, letterSpacing: '-0.01em' },
    button: { fontWeight: 700, textTransform: 'none', letterSpacing: 0 },
    overline: { fontWeight: 700, letterSpacing: '0.12em', fontSize: 11 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: '#fafafa' },
        '*': { WebkitTapHighlightColor: 'transparent' },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { minHeight: 48, borderRadius: 12, paddingInline: 18 },
        sizeLarge: { minHeight: 56, fontSize: 16 },
      },
    },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 12 } } },
    MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { border: '1px solid #e5e7eb', borderRadius: 16 },
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 700, letterSpacing: '0.02em' } } },
    MuiAppBar: {
      defaultProps: { elevation: 0, color: 'inherit' },
      styleOverrides: { root: { backgroundColor: '#ffffff', borderBottom: '1px solid #e5e7eb' } },
    },
    MuiBottomNavigationAction: {
      styleOverrides: { root: { minWidth: 56, paddingTop: 8 } },
    },
  },
});
