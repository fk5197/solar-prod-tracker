import {
  Alert, Box, Button, FormControl, IconButton, InputLabel, MenuItem, Paper, Select, Stack,
  Snackbar, Typography,
} from '@mui/material';
import UploadIcon from '@mui/icons-material/CloudUploadRounded';
import LayersIcon from '@mui/icons-material/LayersRounded';
import { useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet';
import L, { LatLngBoundsExpression } from 'leaflet';
import { useCurrentProjectId } from '@/hooks/useCurrentProject';
import { kmzApi } from '@/api/kmz';
import { projectsApi } from '@/api/projects';
import { productionApi } from '@/api/production';
import { GeoJsonFeatureCollection } from '@/api/types';

// Map qty → green→amber→red bands. Higher % = greener.
function colorFor(pct: number): string {
  const x = Math.max(0, Math.min(100, pct));
  if (x >= 75) return '#15803d';
  if (x >= 40) return '#ca8a04';
  if (x > 0)   return '#ea580c';
  return '#94a3b8';
}

function FitBounds({ data }: { data: GeoJsonFeatureCollection | undefined }) {
  const map = useMap();
  const bounds = useMemo<LatLngBoundsExpression | null>(() => {
    if (!data?.features.length) return null;
    try {
      const layer = L.geoJSON(data as any);
      const b = layer.getBounds();
      return b.isValid() ? b : null;
    } catch { return null; }
  }, [data]);
  if (bounds) map.fitBounds(bounds, { padding: [40, 40] });
  return null;
}

export function MapPage() {
  const { projectId, gate } = useCurrentProjectId();
  const fileRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const [attributeId, setAttributeId] = useState<string>('');
  const [layerPanel, setLayerPanel] = useState(false);
  const [toast, setToast] = useState<{ msg: string; sev: 'success' | 'error' } | null>(null);

  if (gate) return gate;

  const features = useQuery({
    queryKey: ['features', projectId],
    queryFn: () => kmzApi.features(projectId!),
  });
  const categories = useQuery({
    queryKey: ['categories', projectId],
    queryFn: () => projectsApi.categories(projectId!),
  });
  const byFeature = useQuery({
    queryKey: ['progress-by-feature', projectId, attributeId],
    queryFn: () => productionApi.progressByFeature(projectId!, attributeId),
    enabled: !!attributeId,
  });

  const upload = useMutation({
    mutationFn: (file: File) => kmzApi.upload(projectId!, file),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ['features', projectId] });
      setToast({ msg: `Uploaded — ${d.featureCount} features added`, sev: 'success' });
    },
    onError: () => setToast({ msg: 'Upload failed. Is it a valid .kmz?', sev: 'error' }),
  });

  const qtyById = useMemo(() => {
    const m: Record<string, number> = {};
    byFeature.data?.forEach((r) => { m[r.featureId] = Number(r.qty); });
    return m;
  }, [byFeature.data]);
  const maxQty = Math.max(1, ...Object.values(qtyById));

  const style = (f: any) => {
    const id = f?.properties?.id as string | undefined;
    const qty = id ? qtyById[id] ?? 0 : 0;
    return {
      color: '#0a0a0a', weight: 1,
      fillColor: attributeId ? colorFor((qty / maxQty) * 100) : '#ea580c',
      fillOpacity: attributeId ? 0.7 : 0.3,
    };
  };
  const onEachFeature = (feature: any, layer: L.Layer) => {
    const id = feature?.properties?.id as string | undefined;
    const name = feature?.properties?.name as string | undefined;
    const qty = id ? qtyById[id] ?? 0 : 0;
    layer.bindPopup(
      `<strong style="font-family:Manrope,sans-serif">${name ?? 'Feature'}</strong><br/>` +
      (attributeId ? `<span style="font-family:JetBrains Mono,monospace">Qty ${qty.toLocaleString()}</span>` : ''),
    );
  };

  return (
    <Box
      sx={{
        // Fill viewport minus top app bar (56px) and bottom nav on mobile (64px).
        position: 'relative',
        height: { xs: 'calc(100dvh - 56px - 64px)', md: 'calc(100dvh - 56px - 64px)' },
        mt: -2, mx: { xs: -2, md: -4 }, mb: { xs: -3, md: -4 },
      }}
    >
      <MapContainer
        center={[39.5, -98.35]} zoom={4}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {features.data && features.data.features.length > 0 && (
          <>
            <FitBounds data={features.data} />
            <GeoJSON
              key={attributeId + features.data.features.length}
              data={features.data as any}
              style={style}
              onEachFeature={onEachFeature}
            />
          </>
        )}
      </MapContainer>

      {/* Empty-state overlay */}
      {features.data && features.data.features.length === 0 && (
        <Paper
          sx={{
            position: 'absolute', top: 16, left: 16, right: 16,
            p: 2, border: '1px solid', borderColor: 'divider',
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Box sx={{ flex: 1 }}>
              <Typography variant="h6">No site map yet</Typography>
              <Typography variant="body2" color="text.secondary">
                Upload a .kmz from your survey to see arrays here.
              </Typography>
            </Box>
            <Button variant="contained" onClick={() => fileRef.current?.click()}>
              Upload
            </Button>
          </Stack>
        </Paper>
      )}

      {/* Floating control cluster (top-right) */}
      <Stack
        spacing={1}
        sx={{ position: 'absolute', top: 16, right: 16, alignItems: 'flex-end' }}
      >
        <Paper sx={{ p: 0.5, display: 'flex', flexDirection: 'column' }}>
          <IconButton onClick={() => setLayerPanel((v) => !v)} aria-label="Layers">
            <LayersIcon />
          </IconButton>
          <IconButton
            onClick={() => fileRef.current?.click()}
            aria-label="Upload KMZ"
            disabled={upload.isPending}
          >
            <UploadIcon />
          </IconButton>
        </Paper>

        {layerPanel && (
          <Paper sx={{ p: 2, minWidth: 240 }}>
            <Typography variant="overline" color="text.secondary">Color by</Typography>
            <FormControl fullWidth size="small" sx={{ mt: 1 }}>
              <InputLabel>Attribute</InputLabel>
              <Select
                label="Attribute"
                value={attributeId}
                onChange={(e) => setAttributeId(e.target.value)}
              >
                <MenuItem value=""><em>None — show outlines</em></MenuItem>
                {categories.data?.flatMap((c) =>
                  c.attributes.map((a) => (
                    <MenuItem key={a.id} value={a.id}>{c.name} · {a.name}</MenuItem>
                  )),
                )}
              </Select>
            </FormControl>
            {attributeId && (
              <Box sx={{ mt: 1.5 }}>
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <LegendDot color="#94a3b8" /><Typography variant="caption">No data</Typography>
                  <LegendDot color="#ea580c" /><Typography variant="caption">Started</Typography>
                  <LegendDot color="#ca8a04" /><Typography variant="caption">Mid</Typography>
                  <LegendDot color="#15803d" /><Typography variant="caption">High</Typography>
                </Stack>
              </Box>
            )}
          </Paper>
        )}
      </Stack>

      <input
        ref={fileRef}
        type="file"
        accept=".kmz"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload.mutate(f);
          e.target.value = '';
        }}
      />

      <Snackbar
        open={!!toast}
        autoHideDuration={4000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{ bottom: { xs: 80, md: 24 } }}
      >
        {toast ? (
          <Alert onClose={() => setToast(null)} severity={toast.sev} sx={{ borderRadius: 2 }}>
            {toast.msg}
          </Alert>
        ) : undefined}
      </Snackbar>
    </Box>
  );
}

function LegendDot({ color }: { color: string }) {
  return (
    <Box sx={{ width: 12, height: 12, borderRadius: 999, bgcolor: color, mr: 0.5 }} />
  );
}
