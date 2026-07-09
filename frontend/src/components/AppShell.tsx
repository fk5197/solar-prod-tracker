import {
  AppBar, Avatar, Box, BottomNavigation, BottomNavigationAction, Drawer, IconButton,
  List, ListItemButton, ListItemIcon, ListItemText, Menu, MenuItem, Toolbar, Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import DashboardIcon from '@mui/icons-material/SpaceDashboardRounded';
import MapIcon from '@mui/icons-material/MapRounded';
import ConstructionIcon from '@mui/icons-material/ConstructionRounded';
import AccessTimeIcon from '@mui/icons-material/AccessTimeRounded';
import BarChartIcon from '@mui/icons-material/BarChartRounded';
import FolderIcon from '@mui/icons-material/FolderRounded';
import LogoutIcon from '@mui/icons-material/LogoutRounded';
import SwitchIcon from '@mui/icons-material/SwapHorizRounded';
import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/state/auth-store';

const SIDEBAR_WIDTH = 240;

interface NavItem { label: string; to: string; icon: JSX.Element; requiresProject?: boolean }
const NAV: NavItem[] = [
  { label: 'Home',     to: '/dashboard',  requiresProject: true, icon: <DashboardIcon /> },
  { label: 'Map',      to: '/map',        requiresProject: true, icon: <MapIcon /> },
  { label: 'Log',      to: '/production', requiresProject: true, icon: <ConstructionIcon /> },
  { label: 'Time',     to: '/timesheets', requiresProject: true, icon: <AccessTimeIcon /> },
  { label: 'Reports',  to: '/reports',    requiresProject: true, icon: <BarChartIcon /> },
];

export function AppShell() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const navigate = useNavigate();
  const location = useLocation();
  const { user, memberships, currentProjectId, setCurrentProject, logout } = useAuth();
  const [userMenu, setUserMenu] = useState<HTMLElement | null>(null);
  const [projectMenu, setProjectMenu] = useState<HTMLElement | null>(null);

  const onLogout = async () => { await logout(); navigate('/login', { replace: true }); };

  const currentMembership = memberships.find((m) => m.projectId === currentProjectId);
  const currentNavIndex = Math.max(0, NAV.findIndex((n) => location.pathname.startsWith(n.to)));

  // ─── Top app bar ────────────────────────────────────────────────────────
  const topBar = (
    <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
      <Toolbar sx={{ gap: 1, minHeight: 56, pl: { xs: 2, md: 3 } }}>
        {/* Project pill — tap to switch */}
        <Box
          onClick={(e) => memberships.length > 1 && setProjectMenu(e.currentTarget)}
          sx={{
            flex: 1, minWidth: 0,
            display: 'flex', alignItems: 'center', gap: 1,
            cursor: memberships.length > 1 ? 'pointer' : 'default',
            py: 0.5,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="overline" sx={{ color: 'text.secondary', lineHeight: 1 }}>
              {currentMembership?.roleCode ?? 'Project'}
            </Typography>
            <Typography
              variant="h6"
              noWrap
              sx={{ lineHeight: 1.1, fontSize: { xs: 16, md: 18 }, mt: 0.25 }}
            >
              {currentMembership?.projectName ?? 'Pick a project'}
            </Typography>
          </Box>
          {memberships.length > 1 && (
            <SwitchIcon fontSize="small" sx={{ color: 'text.secondary', flexShrink: 0 }} />
          )}
        </Box>

        <IconButton
          onClick={(e) => setUserMenu(e.currentTarget)}
          sx={{ ml: 1, p: 0.5 }}
          aria-label="User menu"
        >
          <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.main', fontWeight: 800, fontSize: 14 }}>
            {(user?.firstName?.[0] ?? '?') + (user?.lastName?.[0] ?? '')}
          </Avatar>
        </IconButton>

        <Menu open={!!userMenu} anchorEl={userMenu} onClose={() => setUserMenu(null)}>
          <MenuItem disabled sx={{ opacity: 1, '&.Mui-disabled': { opacity: 1 } }}>
            <Box>
              <Typography variant="body2" fontWeight={700}>{user?.firstName} {user?.lastName}</Typography>
              <Typography variant="caption" color="text.secondary">{user?.email}</Typography>
            </Box>
          </MenuItem>
          <MenuItem onClick={() => { setUserMenu(null); navigate('/projects'); }}>
            <ListItemIcon><FolderIcon fontSize="small" /></ListItemIcon>
            All projects
          </MenuItem>
          <MenuItem onClick={onLogout}>
            <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
            Log out
          </MenuItem>
        </Menu>

        <Menu open={!!projectMenu} anchorEl={projectMenu} onClose={() => setProjectMenu(null)}>
          {memberships.map((m) => (
            <MenuItem
              key={m.projectId}
              selected={m.projectId === currentProjectId}
              onClick={() => { setCurrentProject(m.projectId); setProjectMenu(null); }}
            >
              <Box>
                <Typography variant="body2" fontWeight={700}>{m.projectName}</Typography>
                <Typography variant="caption" color="text.secondary">{m.roleCode}</Typography>
              </Box>
            </MenuItem>
          ))}
        </Menu>
      </Toolbar>
    </AppBar>
  );

  // ─── Mobile: bottom navigation ─────────────────────────────────────────
  const bottomNav = !isDesktop && (
    <Box
      sx={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        bgcolor: 'background.paper',
        borderTop: '1px solid', borderColor: 'divider',
        pb: 'env(safe-area-inset-bottom)',
        zIndex: (t) => t.zIndex.appBar,
      }}
    >
      <BottomNavigation
        showLabels
        value={currentNavIndex}
        onChange={(_, idx) => {
          const target = NAV[idx];
          if (target && (!target.requiresProject || currentProjectId)) navigate(target.to);
        }}
        sx={{ height: 64 }}
      >
        {NAV.map((n) => (
          <BottomNavigationAction
            key={n.to}
            label={n.label}
            icon={n.icon}
            disabled={n.requiresProject && !currentProjectId}
            sx={{ '& .MuiBottomNavigationAction-label': { fontWeight: 700, fontSize: 11 } }}
          />
        ))}
      </BottomNavigation>
    </Box>
  );

  // ─── Desktop: persistent sidebar ───────────────────────────────────────
  const sidebar = isDesktop && (
    <Drawer
      variant="permanent"
      sx={{
        width: SIDEBAR_WIDTH, flexShrink: 0,
        [`& .MuiDrawer-paper`]: {
          width: SIDEBAR_WIDTH,
          borderRight: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
        },
      }}
    >
      <Toolbar />
      <List sx={{ pt: 2 }}>
        {NAV.map((n) => {
          const disabled = n.requiresProject && !currentProjectId;
          const selected = location.pathname.startsWith(n.to);
          return (
            <ListItemButton
              key={n.to}
              disabled={disabled}
              selected={selected}
              onClick={() => navigate(n.to)}
              sx={{
                mx: 1.5, my: 0.5, borderRadius: 2, py: 1.25,
                '&.Mui-selected': { bgcolor: 'primary.main', color: 'primary.contrastText',
                  '& .MuiListItemIcon-root': { color: 'inherit' },
                  '&:hover': { bgcolor: 'primary.dark' } },
              }}
            >
              <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>{n.icon}</ListItemIcon>
              <ListItemText primary={n.label} primaryTypographyProps={{ fontWeight: 700 }} />
            </ListItemButton>
          );
        })}
      </List>
    </Drawer>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      {topBar}
      {sidebar}
      <Box
        component="main"
        sx={{
          flex: 1, minWidth: 0,
          mt: '56px',
          mb: { xs: '64px', md: 0 },
          p: { xs: 2, md: 4 },
          pb: { xs: 3, md: 4 },
        }}
      >
        <Outlet />
      </Box>
      {bottomNav}
    </Box>
  );
}
