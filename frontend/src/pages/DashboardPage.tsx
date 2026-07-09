import {
  Box, Card, CardActionArea, CardContent, Chip, LinearProgress, Stack, Typography,
} from '@mui/material';
import ConstructionIcon from '@mui/icons-material/ConstructionRounded';
import AccessTimeIcon from '@mui/icons-material/AccessTimeRounded';
import GroupsIcon from '@mui/icons-material/GroupsRounded';
import MapIcon from '@mui/icons-material/MapRounded';
import EventNoteIcon from '@mui/icons-material/EventNoteRounded';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useCurrentProjectId } from '@/hooks/useCurrentProject';
import { reportsApi } from '@/api/reports';
import { productionApi } from '@/api/production';

function StatTile({
  label, value, sub, icon, to, onClick, accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: JSX.Element;
  to?: string;
  onClick?: () => void;
  accent?: 'primary' | 'success' | 'warning' | 'secondary';
}) {
  const navigate = useNavigate();
  const handle = onClick ?? (to ? () => navigate(to) : undefined);
  const accentColor =
    accent === 'primary'   ? '#ea580c' :
    accent === 'success'   ? '#15803d' :
    accent === 'warning'   ? '#ca8a04' :
    accent === 'secondary' ? '#0369a1' : '#0a0a0a';

  return (
    <Card sx={{ height: '100%' }}>
      <CardActionArea
        onClick={handle}
        disabled={!handle}
        sx={{ height: '100%', '&.Mui-disabled': { opacity: 1 } }}
      >
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" alignItems="center" spacing={1.25} mb={1}>
            <Box
              sx={{
                width: 36, height: 36, borderRadius: 2,
                bgcolor: `${accentColor}14`, color: accentColor,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              {icon}
            </Box>
            <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1 }}>
              {label}
            </Typography>
          </Stack>
          <Typography
            className="num"
            sx={{ fontSize: { xs: 36, md: 42 }, fontWeight: 800, lineHeight: 1, mt: 1.5 }}
          >
            {value}
          </Typography>
          {sub && (
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
              {sub}
            </Typography>
          )}
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

function ProgressRow({ row }: { row: any }) {
  const pct = row.pctComplete;
  const status =
    pct == null              ? { label: 'No budget', color: 'default' as const, bar: '#9ca3af' } :
    pct >= 90                ? { label: 'On pace',  color: 'success' as const, bar: '#15803d' } :
    pct >= 50                ? { label: 'Tracking', color: 'secondary' as const, bar: '#0369a1' } :
    pct > 0                  ? { label: 'Started',  color: 'warning' as const, bar: '#ca8a04' } :
                               { label: 'Not started', color: 'default' as const, bar: '#9ca3af' };

  return (
    <Box sx={{ py: 2 }}>
      <Stack direction="row" alignItems="baseline" justifyContent="space-between" mb={0.5}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1 }}>
            {row.category.name}
          </Typography>
          <Typography variant="h6" sx={{ lineHeight: 1.2, mt: 0.25 }}>
            {row.attribute.name}
          </Typography>
        </Box>
        <Box sx={{ textAlign: 'right' }}>
          <Typography className="num" sx={{ fontSize: 22, fontWeight: 800, lineHeight: 1 }}>
            {pct != null ? `${pct.toFixed(0)}%` : '—'}
          </Typography>
          <Chip size="small" label={status.label} color={status.color} sx={{ mt: 0.5, height: 22 }} />
        </Box>
      </Stack>
      <LinearProgress
        variant="determinate"
        value={pct ?? 0}
        sx={{
          mt: 1, height: 10, borderRadius: 999,
          bgcolor: '#f1f5f9',
          '& .MuiLinearProgress-bar': { borderRadius: 999, bgcolor: status.bar },
        }}
      />
      <Stack direction="row" justifyContent="space-between" mt={0.5}>
        <Typography variant="caption" color="text.secondary" className="num">
          {Number(row.actualQty).toLocaleString()} {row.attribute.unit}
        </Typography>
        <Typography variant="caption" color="text.secondary" className="num">
          {row.budgetedQty != null
            ? `of ${Number(row.budgetedQty).toLocaleString()} ${row.attribute.unit}`
            : 'no budget'}
        </Typography>
      </Stack>
    </Box>
  );
}

export function DashboardPage() {
  const { projectId, gate } = useCurrentProjectId();
  if (gate) return gate;

  const summary = useQuery({
    queryKey: ['summary', projectId],
    queryFn: () => reportsApi.summary(projectId!),
  });
  const progress = useQuery({
    queryKey: ['progress-by-attr', projectId],
    queryFn: () => productionApi.progressByAttribute(projectId!),
  });

  const s = summary.data;

  return (
    <Box sx={{ maxWidth: 1100, mx: 'auto' }}>
      <Typography variant="overline" color="text.secondary">Today</Typography>
      <Typography variant="h4" sx={{ mb: 3 }}>
        {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
      </Typography>

      {/* Stat grid — 2 cols on phone, 3 on tablet, 4 on desktop */}
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(4, 1fr)' },
          mb: 3,
        }}
      >
        <StatTile
          label="To approve"
          value={s?.pendingTimesheetApprovals ?? 0}
          sub="timesheets waiting"
          icon={<AccessTimeIcon />}
          accent="warning"
          to="/timesheets"
        />
        <StatTile
          label="Last 7 days"
          value={s?.last7DaysProductionRecords ?? 0}
          sub="production logs"
          icon={<ConstructionIcon />}
          accent="primary"
          to="/production"
        />
        <StatTile
          label="Personnel"
          value={s?.counts.personnel ?? 0}
          sub={`${s?.counts.crews ?? 0} crews`}
          icon={<GroupsIcon />}
          accent="secondary"
        />
        <StatTile
          label="Site"
          value={s?.counts.features ?? 0}
          sub="map features"
          icon={<MapIcon />}
          accent="success"
          to="/map"
        />
        <StatTile
          label="Schedule"
          value={s?.counts.activities ?? 0}
          sub="activities"
          icon={<EventNoteIcon />}
        />
      </Box>

      {/* Progress card */}
      <Card>
        <CardContent sx={{ p: { xs: 2, md: 3 } }}>
          <Typography variant="overline" color="text.secondary">Production progress</Typography>
          <Typography variant="h5" sx={{ mb: 1 }}>Where the project stands</Typography>
          <Box sx={{ divide: 1, '& > div + div': { borderTop: '1px solid', borderColor: 'divider' } }}>
            {progress.data?.map((row) => <ProgressRow key={row.attribute.id} row={row} />)}
            {progress.data?.length === 0 && (
              <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
                No attributes configured yet.
              </Typography>
            )}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
