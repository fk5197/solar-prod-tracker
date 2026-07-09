import {
  Alert, Box, Button, Stack, TextField, Typography,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { setupApi } from '@/api/setup';
import { useAuth } from '@/state/auth-store';

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export function SetupPage() {
  const navigate = useNavigate();
  const login = useAuth((s) => s.login);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<FormData>();

  const onSubmit = async (f: FormData) => {
    setError(null);
    try {
      await setupApi.create(f);
      // Immediately sign in with the credentials we just set.
      await login(f.email, f.password);
      navigate('/', { replace: true });
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Setup failed');
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100dvh', bgcolor: 'background.default',
        display: 'flex', flexDirection: 'column',
        px: 3, pt: 'max(env(safe-area-inset-top), 24px)', pb: 4,
      }}
    >
      <Box sx={{ flex: '0 0 auto', pt: 6, pb: 3 }}>
        <Box
          sx={{
            display: 'inline-flex', alignItems: 'center', gap: 1,
            px: 1.5, py: 0.75, borderRadius: 999,
            bgcolor: 'primary.main', color: 'primary.contrastText', mb: 3,
          }}
        >
          <Box sx={{ width: 8, height: 8, borderRadius: 999, bgcolor: '#fff' }} />
          <Typography variant="overline" sx={{ lineHeight: 1 }}>First-time setup</Typography>
        </Box>
        <Typography variant="h3" sx={{ lineHeight: 1.05, mb: 1.5 }}>
          Welcome. Let's create your admin account.
        </Typography>
        <Typography variant="body1" color="text.secondary">
          This is the master account for your company. You'll add other users from inside the app.
        </Typography>
      </Box>

      <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column' }}>
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="First name" required fullWidth {...register('firstName', { required: true })} />
            <TextField label="Last name"  required fullWidth {...register('lastName',  { required: true })} />
          </Stack>
          <TextField
            label="Email" type="email" autoComplete="email" inputMode="email" required fullWidth
            {...register('email', { required: true })}
          />
          <TextField
            label="Password" type="password" autoComplete="new-password" required fullWidth
            helperText="At least 8 characters"
            {...register('password', { required: true, minLength: 8 })}
          />
          {error && <Alert severity="error" sx={{ borderRadius: 2 }}>{error}</Alert>}
        </Stack>

        <Box sx={{ flex: 1 }} />

        <Button
          type="submit" variant="contained" size="large" fullWidth
          disabled={isSubmitting}
          sx={{ mt: 4, py: 1.75, fontSize: 16 }}
        >
          {isSubmitting ? 'Creating…' : 'Create admin account'}
        </Button>
      </Box>
    </Box>
  );
}
