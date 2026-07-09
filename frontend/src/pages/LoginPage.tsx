import {
  Alert, Box, Button, Stack, TextField, Typography, InputAdornment, IconButton,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/VisibilityRounded';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOffRounded';
import { useForm } from 'react-hook-form';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '@/state/auth-store';

interface FormData { email: string; password: string; }

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<FormData>();

  if (user) return <Navigate to="/" replace />;
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const onSubmit = async ({ email, password }: FormData) => {
    setError(null);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Wrong email or password');
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        bgcolor: 'background.default',
        display: 'flex', flexDirection: 'column',
        px: 3, pt: 'max(env(safe-area-inset-top), 24px)', pb: 4,
      }}
    >
      {/* Top hero — orange band so the brand reads instantly on a phone */}
      <Box sx={{ flex: '0 0 auto', pt: 6, pb: 4 }}>
        <Box
          sx={{
            display: 'inline-flex', alignItems: 'center', gap: 1,
            px: 1.5, py: 0.75, borderRadius: 999,
            bgcolor: 'primary.main', color: 'primary.contrastText',
            mb: 3,
          }}
        >
          <Box sx={{ width: 8, height: 8, borderRadius: 999, bgcolor: '#fff' }} />
          <Typography variant="overline" sx={{ lineHeight: 1 }}>Solar Tracker</Typography>
        </Box>
        <Typography variant="h3" sx={{ lineHeight: 1.05, mb: 1.5 }}>
          Sign in to your jobsite.
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Track production, log hours, and approve timesheets — from the field.
        </Typography>
      </Box>

      {/* Form */}
      <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column' }}>
        <Stack spacing={2}>
          <TextField
            label="Email"
            type="email"
            autoComplete="username"
            inputMode="email"
            required
            size="medium"
            {...register('email')}
          />
          <TextField
            label="Password"
            type={showPw ? 'text' : 'password'}
            autoComplete="current-password"
            required
            size="medium"
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPw((v) => !v)} edge="end" aria-label="Toggle password">
                    {showPw ? <VisibilityOffIcon /> : <VisibilityIcon />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
            {...register('password')}
          />
          {error && <Alert severity="error" sx={{ borderRadius: 2 }}>{error}</Alert>}
        </Stack>

        <Box sx={{ flex: 1 }} />

        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          disabled={isSubmitting}
          sx={{ mt: 4, py: 1.75, fontSize: 16 }}
        >
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>
        <Typography variant="caption" color="text.secondary" align="center" sx={{ mt: 2 }}>
          Don't have an account? Ask your admin to add you.
        </Typography>
      </Box>
    </Box>
  );
}
