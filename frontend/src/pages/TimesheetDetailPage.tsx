import {
  Alert, Box, Button, Card, CardContent, Chip, Divider, FormControl, Grid, InputLabel,
  MenuItem, Select, Stack, TextField, Typography, Dialog, DialogActions, DialogContent,
  DialogTitle,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { useCurrentProjectId } from '@/hooks/useCurrentProject';
import { timesheetsApi } from '@/api/timesheets';
import { projectsApi } from '@/api/projects';
import { schedulesApi } from '@/api/schedules';
import { useAuth } from '@/state/auth-store';

export function TimesheetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { projectId, gate } = useCurrentProjectId();
  const { user, memberships } = useAuth();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  if (gate) return gate;

  const ts = useQuery({
    queryKey: ['timesheet', id],
    queryFn: () => timesheetsApi.get(projectId!, id!),
    enabled: !!id,
  });
  const categories = useQuery({
    queryKey: ['categories', projectId],
    queryFn: () => projectsApi.categories(projectId!),
  });
  const activities = useQuery({
    queryKey: ['activities', projectId],
    queryFn: () => schedulesApi.listActivities(projectId!),
  });

  const roleCode = memberships.find((m) => m.projectId === projectId)?.roleCode;
  const canApprove =
    user?.isGlobalAdmin || roleCode === 'ADMIN' || roleCode === 'PM' || roleCode === 'SUPERVISOR';

  const submit  = useMutation({
    mutationFn: () => timesheetsApi.submit(projectId!, id!),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['timesheet', id] }),
  });
  const approve = useMutation({
    mutationFn: () => timesheetsApi.approve(projectId!, id!),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['timesheet', id] }),
  });
  const reject  = useMutation({
    mutationFn: (reason: string) => timesheetsApi.reject(projectId!, id!, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['timesheet', id] });
      setRejectOpen(false); setRejectReason('');
    },
  });

  if (ts.isLoading || !ts.data) return <Typography>Loading…</Typography>;
  const t = ts.data;

  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Button onClick={() => navigate(-1)}>← Back</Button>
          <Typography variant="h5">Timesheet — {t.date.slice(0, 10)}</Typography>
          <Chip label={t.status} color={
            t.status === 'APPROVED' ? 'success' :
            t.status === 'REJECTED' ? 'error' :
            t.status === 'SUBMITTED' ? 'info' : 'default'
          } />
        </Stack>
        <Stack direction="row" spacing={1}>
          {t.status === 'DRAFT' && (
            <Button variant="contained" startIcon={<SendIcon />} onClick={() => submit.mutate()}>
              Submit
            </Button>
          )}
          {t.status === 'SUBMITTED' && canApprove && (
            <>
              <Button variant="contained" color="success" startIcon={<CheckIcon />} onClick={() => approve.mutate()}>
                Approve
              </Button>
              <Button variant="outlined" color="error" startIcon={<CloseIcon />} onClick={() => setRejectOpen(true)}>
                Reject
              </Button>
            </>
          )}
        </Stack>
      </Stack>

      {t.status === 'REJECTED' && t.rejectionReason && (
        <Alert severity="error" sx={{ mb: 2 }}>Rejected: {t.rejectionReason}</Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="body2" color="text.secondary">
            Submitted by {t.submittedBy.email}
            {t.submittedAt && ` on ${t.submittedAt.slice(0, 16).replace('T', ' ')}`}
            {t.approvedBy && ` · Approved by ${t.approvedBy.email}`}
          </Typography>
          {t.notes && <Typography sx={{ mt: 1 }}>{t.notes}</Typography>}
        </CardContent>
      </Card>

      {t.entries.map((entry) => (
        <Card key={entry.id} sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6">
              {entry.personnel?.lastName}, {entry.personnel?.firstName}
              {entry.personnel?.trade && <small style={{ marginLeft: 8, opacity: 0.6 }}>({entry.personnel.trade})</small>}
            </Typography>
            <Divider sx={{ my: 1 }} />
            {entry.lines.length === 0 && <Typography variant="body2" color="text.secondary">No lines.</Typography>}
            {entry.lines.map((l) => {
              const cat = categories.data?.find((c) => c.id === l.categoryId);
              const act = activities.data?.find((a) => a.id === l.activityId);
              return (
                <Grid container spacing={2} key={l.id} sx={{ alignItems: 'center', mb: 1 }}>
                  <Grid item xs={6} md={2}><strong>{Number(l.regularHrs)}</strong> reg</Grid>
                  <Grid item xs={6} md={2}>{Number(l.overtimeHrs)} OT</Grid>
                  <Grid item xs={6} md={2}>{Number(l.doubleHrs)} dbl</Grid>
                  <Grid item xs={6} md={3}>{cat?.name ?? '—'}</Grid>
                  <Grid item xs={12} md={3}>{act ? `${act.externalId} ${act.name}` : '—'}</Grid>
                </Grid>
              );
            })}
          </CardContent>
        </Card>
      ))}

      <Dialog open={rejectOpen} onClose={() => setRejectOpen(false)} fullWidth>
        <DialogTitle>Reject timesheet</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus fullWidth multiline rows={3} label="Reason"
            value={rejectReason} onChange={(e) => setRejectReason(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectOpen(false)}>Cancel</Button>
          <Button
            variant="contained" color="error"
            disabled={!rejectReason.trim() || reject.isPending}
            onClick={() => reject.mutate(rejectReason.trim())}
          >
            Reject
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
