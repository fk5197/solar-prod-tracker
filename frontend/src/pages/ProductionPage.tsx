import {
  Box, Button, Card, CardContent, Chip, FormControl, IconButton, InputLabel, MenuItem,
  Select, Snackbar, Alert, Stack, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/AddRounded';
import ConstructionIcon from '@mui/icons-material/ConstructionRounded';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCurrentProjectId } from '@/hooks/useCurrentProject';
import { projectsApi } from '@/api/projects';
import { personnelApi } from '@/api/personnel';
import { productionApi, CreateProductionInput } from '@/api/production';

interface FormData {
  date: string;
  categoryId: string;
  attributeId: string;
  qty: number;
  unit: string;
  crewId: string;
  personnelId: string;
  notes: string;
}

export function ProductionPage() {
  const { projectId, gate } = useCurrentProjectId();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; sev: 'success' | 'error' } | null>(null);

  if (gate) return gate;

  const categories = useQuery({
    queryKey: ['categories', projectId],
    queryFn: () => projectsApi.categories(projectId!),
  });
  const crews = useQuery({
    queryKey: ['crews', projectId],
    queryFn: () => personnelApi.listCrews(projectId!),
  });
  const personnel = useQuery({
    queryKey: ['personnel', projectId],
    queryFn: () => personnelApi.listPersonnel(projectId!),
  });
  const records = useQuery({
    queryKey: ['production', projectId],
    queryFn: () => productionApi.list(projectId!),
  });

  const { register, handleSubmit, watch, setValue, reset, formState: { isSubmitting } } =
    useForm<FormData>({
      defaultValues: {
        date: new Date().toISOString().slice(0, 10),
        categoryId: '', attributeId: '', qty: 0, unit: '',
        crewId: '', personnelId: '', notes: '',
      },
    });

  const categoryId = watch('categoryId');
  const attributeId = watch('attributeId');
  const selectedCategory = categories.data?.find((c) => c.id === categoryId);
  const selectedAttribute = selectedCategory?.attributes.find((a) => a.id === attributeId);

  useEffect(() => {
    if (selectedAttribute) setValue('unit', selectedAttribute.defaultUnit);
  }, [selectedAttribute, setValue]);

  const create = useMutation({
    mutationFn: (body: CreateProductionInput) => productionApi.create(projectId!, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['production', projectId] });
      qc.invalidateQueries({ queryKey: ['progress-by-attr', projectId] });
      qc.invalidateQueries({ queryKey: ['summary', projectId] });
      reset({
        date: new Date().toISOString().slice(0, 10),
        categoryId: '', attributeId: '', qty: 0, unit: '',
        crewId: '', personnelId: '', notes: '',
      });
      setOpen(false);
      setToast({ msg: 'Production logged', sev: 'success' });
    },
    onError: (e: any) => setToast({ msg: e?.response?.data?.message ?? 'Save failed', sev: 'error' }),
  });

  const onSubmit = (f: FormData) => create.mutate({
    date: f.date,
    categoryId: f.categoryId,
    attributeId: f.attributeId,
    qty: Number(f.qty),
    unit: f.unit,
    crewId: f.crewId || undefined,
    personnelId: f.personnelId || undefined,
    notes: f.notes || undefined,
  });

  return (
    <Box sx={{ maxWidth: 720, mx: 'auto' }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={3}>
        <Box>
          <Typography variant="overline" color="text.secondary">Field log</Typography>
          <Typography variant="h4" sx={{ lineHeight: 1.1 }}>Production</Typography>
        </Box>
        <Button
          variant="contained" size="large"
          startIcon={<AddIcon />}
          onClick={() => setOpen((v) => !v)}
          sx={{ display: { xs: 'none', md: 'inline-flex' } }}
        >
          {open ? 'Close' : 'Log work'}
        </Button>
      </Stack>

      {/* Form drops in/out — single column on phone */}
      {open && (
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: { xs: 2, md: 3 } }}>
            <form onSubmit={handleSubmit(onSubmit)}>
              <Stack spacing={2}>
                <TextField
                  type="date" label="Date" InputLabelProps={{ shrink: true }}
                  fullWidth required size="medium"
                  {...register('date', { required: true })}
                />
                <FormControl fullWidth required>
                  <InputLabel>Category</InputLabel>
                  <Select label="Category" value={categoryId} {...register('categoryId', { required: true })}>
                    {categories.data?.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                  </Select>
                </FormControl>
                <FormControl fullWidth required disabled={!selectedCategory}>
                  <InputLabel>Attribute</InputLabel>
                  <Select label="Attribute" value={attributeId} {...register('attributeId', { required: true })}>
                    {selectedCategory?.attributes.map((a) => <MenuItem key={a.id} value={a.id}>{a.name}</MenuItem>)}
                  </Select>
                </FormControl>
                <Stack direction="row" spacing={2}>
                  <TextField
                    type="number" inputMode="decimal" label="Quantity" fullWidth required
                    inputProps={{ step: 'any' }}
                    {...register('qty', { required: true, valueAsNumber: true })}
                  />
                  <TextField label="Unit" sx={{ width: 120 }} required {...register('unit', { required: true })} />
                </Stack>
                <FormControl fullWidth>
                  <InputLabel>Crew (optional)</InputLabel>
                  <Select label="Crew (optional)" value={watch('crewId')} {...register('crewId')}>
                    <MenuItem value=""><em>None</em></MenuItem>
                    {crews.data?.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                  </Select>
                </FormControl>
                <FormControl fullWidth>
                  <InputLabel>Personnel (optional)</InputLabel>
                  <Select label="Personnel (optional)" value={watch('personnelId')} {...register('personnelId')}>
                    <MenuItem value=""><em>None</em></MenuItem>
                    {personnel.data?.map((p) => (
                      <MenuItem key={p.id} value={p.id}>{p.lastName}, {p.firstName}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField label="Notes" fullWidth multiline minRows={2} {...register('notes')} />
                <Button type="submit" variant="contained" size="large" fullWidth disabled={isSubmitting}>
                  {isSubmitting ? 'Saving…' : 'Save record'}
                </Button>
              </Stack>
            </form>
          </CardContent>
        </Card>
      )}

      <Typography variant="overline" color="text.secondary">Recent</Typography>
      <Typography variant="h6" sx={{ mb: 1.5 }}>Last logged entries</Typography>

      <Stack spacing={1.5}>
        {records.data?.length === 0 && (
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 5 }}>
              <ConstructionIcon sx={{ fontSize: 40, color: 'text.secondary', mb: 1 }} />
              <Typography color="text.secondary">No production logged yet.</Typography>
            </CardContent>
          </Card>
        )}
        {records.data?.map((r) => (
          <Card key={r.id}>
            <CardContent sx={{ p: 2, display: 'flex', gap: 2, alignItems: 'center' }}>
              <Box>
                <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1 }}>
                  {r.date.slice(5, 10).replace('-', '/')}
                </Typography>
                <Typography className="num" sx={{ fontSize: 22, fontWeight: 800, lineHeight: 1.1 }}>
                  {Number(r.qty).toLocaleString()}
                </Typography>
                <Typography variant="caption" color="text.secondary">{r.unit}</Typography>
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" fontWeight={700} noWrap>{r.attribute.name}</Typography>
                <Typography variant="caption" color="text.secondary" noWrap>
                  {r.category.name}{r.crew ? ` · ${r.crew.name}` : ''}
                </Typography>
                {r.notes && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }} noWrap>
                    {r.notes}
                  </Typography>
                )}
              </Box>
            </CardContent>
          </Card>
        ))}
      </Stack>

      {/* Mobile FAB — anchored above bottom nav */}
      <IconButton
        onClick={() => setOpen((v) => !v)}
        sx={{
          position: 'fixed',
          right: 16,
          bottom: { xs: 'calc(64px + 16px + env(safe-area-inset-bottom))', md: 24 },
          width: 60, height: 60,
          bgcolor: 'primary.main', color: 'primary.contrastText',
          boxShadow: '0 8px 24px rgba(234,88,12,0.35)',
          '&:hover': { bgcolor: 'primary.dark' },
          display: { xs: 'flex', md: 'none' },
          zIndex: 1100,
        }}
      >
        <AddIcon sx={{ fontSize: 30 }} />
      </IconButton>

      <Snackbar
        open={!!toast}
        autoHideDuration={3000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{ bottom: { xs: 90, md: 24 } }}
      >
        {toast ? (
          <Alert onClose={() => setToast(null)} severity={toast.sev} sx={{ borderRadius: 2 }}>{toast.msg}</Alert>
        ) : undefined}
      </Snackbar>
    </Box>
  );
}
