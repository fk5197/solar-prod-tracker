import {
  Box, Card, CardContent, Grid, Paper, Stack, Table, TableBody, TableCell,
  TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useCurrentProjectId } from '@/hooks/useCurrentProject';
import { reportsApi } from '@/api/reports';

export function ReportsPage() {
  const { projectId, gate } = useCurrentProjectId();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  if (gate) return gate;

  const hours = useQuery({
    queryKey: ['hours', projectId, from, to],
    queryFn: () => reportsApi.hoursByActivity(projectId!, from || undefined, to || undefined),
  });
  const productivity = useQuery({
    queryKey: ['productivity', projectId],
    queryFn: () => reportsApi.productivity(projectId!),
  });

  return (
    <Box>
      <Typography variant="h5" gutterBottom>Reports</Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} lg={7}>
          <Card>
            <CardContent>
              <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
                <Typography variant="h6">Approved hours by activity</Typography>
                <Stack direction="row" spacing={1}>
                  <TextField size="small" type="date" label="From" InputLabelProps={{ shrink: true }}
                    value={from} onChange={(e) => setFrom(e.target.value)} />
                  <TextField size="small" type="date" label="To" InputLabelProps={{ shrink: true }}
                    value={to} onChange={(e) => setTo(e.target.value)} />
                </Stack>
              </Stack>
              <Paper variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Activity ID</TableCell>
                      <TableCell>Name</TableCell>
                      <TableCell align="right">Regular</TableCell>
                      <TableCell align="right">OT</TableCell>
                      <TableCell align="right">Double</TableCell>
                      <TableCell align="right">Total</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {hours.data?.map((r) => (
                      <TableRow key={`${r.activityId ?? 'none'}-${r.externalId ?? ''}`}>
                        <TableCell>{r.externalId ?? '(unassigned)'}</TableCell>
                        <TableCell>{r.name ?? '—'}</TableCell>
                        <TableCell align="right">{Number(r.regularHrs).toLocaleString()}</TableCell>
                        <TableCell align="right">{Number(r.overtimeHrs).toLocaleString()}</TableCell>
                        <TableCell align="right">{Number(r.doubleHrs).toLocaleString()}</TableCell>
                        <TableCell align="right"><strong>{Number(r.totalHrs).toLocaleString()}</strong></TableCell>
                      </TableRow>
                    ))}
                    {hours.data?.length === 0 && (
                      <TableRow><TableCell colSpan={6}>No approved hours in this range.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </Paper>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} lg={5}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Productivity (qty per hour)</Typography>
              <Paper variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Attribute</TableCell>
                      <TableCell align="right">Qty</TableCell>
                      <TableCell align="right">Hours</TableCell>
                      <TableCell align="right">Qty / hr</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {productivity.data?.map((r) => (
                      <TableRow key={r.attributeId}>
                        <TableCell>{r.attributeName}</TableCell>
                        <TableCell align="right">{Number(r.actualQty).toLocaleString()} {r.unit}</TableCell>
                        <TableCell align="right">{Number(r.totalHrs).toLocaleString()}</TableCell>
                        <TableCell align="right">
                          {r.qtyPerHour != null ? Number(r.qtyPerHour).toFixed(2) : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Paper>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
