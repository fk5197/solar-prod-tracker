import {
  Box, Card, CardActionArea, CardContent, Chip, Stack, Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForwardRounded';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { projectsApi } from '@/api/projects';
import { useAuth } from '@/state/auth-store';

export function ProjectsPage() {
  const navigate = useNavigate();
  const { memberships, setCurrentProject } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ['projects'], queryFn: projectsApi.list });

  const roleFor = (projectId: string) =>
    memberships.find((m) => m.projectId === projectId)?.roleCode ?? '—';

  return (
    <Box sx={{ maxWidth: 720, mx: 'auto' }}>
      <Typography variant="overline" color="text.secondary">Choose a site</Typography>
      <Typography variant="h4" sx={{ mb: 3 }}>Your projects</Typography>

      <Stack spacing={1.5}>
        {isLoading && <Typography color="text.secondary">Loading…</Typography>}
        {!isLoading && data?.length === 0 && (
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 5 }}>
              <Typography variant="h6" gutterBottom>No projects yet</Typography>
              <Typography color="text.secondary">
                Ask your admin to add you to a project.
              </Typography>
            </CardContent>
          </Card>
        )}
        {data?.map((p) => {
          const role = roleFor(p.id);
          return (
            <Card key={p.id}>
              <CardActionArea
                onClick={() => { setCurrentProject(p.id); navigate('/dashboard'); }}
              >
                <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2.5 }}>
                  <Box
                    sx={{
                      width: 48, height: 48, borderRadius: 2,
                      bgcolor: 'primary.main', color: 'primary.contrastText',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 800, fontSize: 18,
                    }}
                    className="num"
                  >
                    {p.code.slice(0, 2)}
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1 }}>
                      {p.code}
                    </Typography>
                    <Typography variant="h6" noWrap sx={{ lineHeight: 1.2, mt: 0.25 }}>
                      {p.name}
                    </Typography>
                    <Stack direction="row" spacing={1} mt={0.5} alignItems="center">
                      <Chip size="small" label={role} sx={{ height: 22 }} />
                      <Typography variant="caption" color="text.secondary">{p.timezone}</Typography>
                    </Stack>
                  </Box>
                  <ArrowForwardIcon sx={{ color: 'text.secondary' }} />
                </CardContent>
              </CardActionArea>
            </Card>
          );
        })}
      </Stack>
    </Box>
  );
}
