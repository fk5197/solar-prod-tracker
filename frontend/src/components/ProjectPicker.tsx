import { FormControl, InputLabel, MenuItem, Select } from '@mui/material';
import { useAuth } from '@/state/auth-store';

export function ProjectPicker() {
  const { memberships, currentProjectId, setCurrentProject } = useAuth();
  if (memberships.length === 0) return null;
  return (
    <FormControl size="small" sx={{ minWidth: 220, mr: 2 }}>
      <InputLabel id="project-picker-label" sx={{ color: 'white' }}>Project</InputLabel>
      <Select
        labelId="project-picker-label"
        label="Project"
        value={currentProjectId ?? ''}
        onChange={(e) => setCurrentProject(e.target.value || null)}
        sx={{
          color: 'white',
          '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.5)' },
          '.MuiSvgIcon-root': { color: 'white' },
        }}
      >
        {memberships.map((m) => (
          <MenuItem key={m.projectId} value={m.projectId}>
            {m.projectName} <small style={{ marginLeft: 8, opacity: 0.6 }}>({m.roleCode})</small>
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
