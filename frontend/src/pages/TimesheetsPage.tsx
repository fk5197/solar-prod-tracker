import {
  Alert, Box, Button, Card, CardActionArea, CardContent, Chip, Dialog, DialogActions,
  DialogContent, DialogTitle, FormControl, IconButton, InputLabel, MenuItem,
  OutlinedInput, Select, Snackbar, Stack, Tab, Tabs, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/AddRounded';
import AccessTimeIcon from '@mui/icons-material/AccessTimeRounded';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useCurrentProjectId } from '@/hooks/useCurrentProject';
import { timesheetsApi } from '@/api/timesheets';
import { personnelApi } from '@/api/personnel';
import { TimesheetStatus } from '@/api/types';

const STATUS_COLOR: Record<TimesheetStatus, 'default' | 'info' | 'success' | 'error'> = {
  DRAFT: 'default', SUBMITTED: 'info', APPROVED: 'success', REJECTED: 'error',
};
const STATUS_LABEL: Record<TimesheetStatus, string> = {
  DRAFT: 'Draft', SUBMITTED: 'Pending', APPROVED: 'Approved', REJECTED: 'Rejected',
};

const TABS: { key: TimesheetStatus | 'ALL'; label: string }[] = [
  { key: 'SUBMITTED', label: 'To approve' },
  { key: 'DRAFT',     label: 'Drafts' },
  { key: 'APPROVED',  label: 'Approved' },
  { key: 'ALL',       label: 'All' },
];

export function TimesheetsPage() {
  const { projectId, gate } = useCurrentProjectId();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<typeof TABS[number]['key']>('SUBMITTED');
  const [open, setOpen] = useState(false);

  if (gate) return gate;

  const ts = useQuery({
    queryKey: ['timesheets', projectId, tab],
    queryFn: () => timesheetsApi.list(projectId!, tab === 'ALL' ? {} : { status: tab as TimesheetStatus }),
  });

  return (
    <Box sx={{ maxWidth: 900, mx: 'auto' }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
        <Box>
          <Typography variant="overline" color="text.secondary">Hours</Typography>
          <Typography variant="h4" sx={{ lineHeight: 1.1 }}>Timesheets</Typography>
        </Box>
        <Button
          variant="contained" size="large" startIcon={<AddIcon />}
          onClick={() => setOpen(true)}
          sx={{ display: { xs: 'none', md: 'inline-flex' } }}
        >
          New
        </Button>
      </Stack>

      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{
          mb: 2,
          '& .MuiTab-root': { fontWeight: 700, minWidth: 0, px: 2 },
          '& .Mui-selected': { color: 'primary.main' },
          '& .MuiTabs-indicator': { backgroundColor: 'primary.main', height: 3, borderRadius: 999 },
        }}
      >
        {TABS.map((t) => <Tab key={t.key} value={t.key} label={t.label} />)}
      </Tabs>

      <Stack spacing={1.5}>
        {ts.data?.length === 0 && (
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 5 }}>
              <AccessTimeIcon sx={{ fontSize: 40, color: 'text.secondary', mb: 1 }} />
              <Typography color="text.secondary">Nothing here in this filter.</Typography>
            </CardContent>
          </Card>
        )}
        {ts.data?.map((t) => {
          const totalHrs = t.entries.reduce(
            (sum, e) => sum + e.lines.reduce(
              (s, l) => s + Number(l.regularHrs) + Number(l.overtimeHrs) + Number(l.doubleHrs), 0,
            ), 0,
          );
          return (
            <Card key={t.id}>
              <CardActionArea onClick={() => navigate(`/timesheets/${t.id}`)}>
                <CardContent sx={{ p: 2, display: 'flex', gap: 2, alignItems: 'center' }}>
                  <Box sx={{ minWidth: 56, textAlign: 'center' }}>
                    <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1 }}>
                      {new Date(t.date).toLocaleDateString(undefined, { month: 'short' })}
                    </Typography>
                    <Typography className="num" sx={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1 }}>
                      {new Date(t.date).getDate()}
                    </Typography>
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" alignItems="center" spacing={1} mb={0.5}>
                      <Chip
                        size="small"
                        label={STATUS_LABEL[t.status]}
                        color={STATUS_COLOR[t.status]}
                        sx={{ height: 22 }}
                      />
                      <Typography variant="caption" color="text.secondary" className="num">
                        {totalHrs.toFixed(1)}h · {t.entries.length} {t.entries.length === 1 ? 'person' : 'people'}
                      </Typography>
                    </Stack>
                    <Typography variant="body2" fontWeight={700} noWrap>
                      {t.entries.map((e) => e.personnel?.lastName).filter(Boolean).join(', ') || 'No entries'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap>
                      Submitted by {t.submittedBy.email}
                    </Typography>
                  </Box>
                </CardContent>
              </CardActionArea>
            </Card>
          );
        })}
      </Stack>

      {/* Mobile FAB */}
      <IconButton
        onClick={() => setOpen(true)}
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

      {open && projectId && (
        <NewTimesheetDialog
          projectId={projectId}
          onClose={() => setOpen(false)}
          onSaved={(id) => {
            setOpen(false);
            qc.invalidateQueries({ queryKey: ['timesheets'] });
            navigate(`/timesheets/${id}`);
          }}
        />
      )}
    </Box>
  );
}

function NewTimesheetDialog({
  projectId, onClose, onSaved,
}: { projectId: string; onClose: () => void; onSaved: (id: string) => void }) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [personnelIds, setPersonnelIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const personnel = useQuery({
    queryKey: ['personnel', projectId],
    queryFn: () => personnelApi.listPersonnel(projectId),
  });

  const create = useMutation({
    mutationFn: () =>
      timesheetsApi.create(projectId, {
        date, notes: notes || undefined,
        entries: personnelIds.map((id) => ({ personnelId: id, lines: [{ regularHrs: 8 }] })),
      }),
    onSuccess: (t) => onSaved(t.id),
    onError: (e: any) => setError(e?.response?.data?.message ?? 'Save failed'),
  });

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ fontWeight: 800 }}>New timesheet</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField
            type="date" label="Date" InputLabelProps={{ shrink: true }}
            value={date} onChange={(e) => setDate(e.target.value)} fullWidth
          />
          <FormControl fullWidth>
            <InputLabel>Personnel</InputLabel>
            <Select
              multiple
              value={personnelIds}
              onChange={(e) => setPersonnelIds(typeof e.target.value === 'string' ? [e.target.value] : e.target.value)}
              input={<OutlinedInput label="Personnel" />}
              renderValue={(ids) =>
                (ids as string[])
                  .map((id) => personnel.data?.find((p) => p.id === id))
                  .map((p) => p ? `${p.lastName}, ${p.firstName}` : '?')
                  .join('; ')
              }
            >
              {personnel.data?.map((p) => (
                <MenuItem key={p.id} value={p.id}>{p.lastName}, {p.firstName}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} multiline minRows={2} fullWidth />
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} size="large">Cancel</Button>
        <Button
          variant="contained" size="large"
          disabled={personnelIds.length === 0 || create.isPending}
          onClick={() => create.mutate()}
        >
          {create.isPending ? 'Creating…' : 'Create draft'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
