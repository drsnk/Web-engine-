export interface EngineLayer {
  id: string;
  name: string;
  zIndex: number;
  visible: boolean;
  locked: boolean;
  opacity: number;
  blendIsolation: boolean;
}

export const INITIAL_LAYERS: EngineLayer[] = [
  {
    id: 'layer-hud',
    name: '04. HUD & Navigation Overlay',
    zIndex: 40,
    visible: true,
    locked: false,
    opacity: 1,
    blendIsolation: true
  },
  {
    id: 'layer-tiles',
    name: '03. Interactive Action Tiles',
    zIndex: 30,
    visible: true,
    locked: false,
    opacity: 1,
    blendIsolation: false
  },
  {
    id: 'layer-surface',
    name: '02. Structural Surface & Data Grids',
    zIndex: 20,
    visible: true,
    locked: false,
    opacity: 1,
    blendIsolation: false
  },
  {
    id: 'layer-bg',
    name: '01. Base Canvas & Static Anchors',
    zIndex: 10,
    visible: true,
    locked: false,
    opacity: 1,
    blendIsolation: false
  }
];

export function reorderLayerStep(
  layers: EngineLayer[],
  layerId: string,
  direction: 'up' | 'down'
): EngineLayer[] {
  const sorted = [...layers].sort((a, b) => b.zIndex - a.zIndex);
  const idx = sorted.findIndex((l) => l.id === layerId);
  if (idx === -1) return layers;

  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= sorted.length) return sorted;

  const tempZ = sorted[idx].zIndex;
  sorted[idx] = { ...sorted[idx], zIndex: sorted[swapIdx].zIndex };
  sorted[swapIdx] = { ...sorted[swapIdx], zIndex: tempZ };

  return sorted.sort((a, b) => b.zIndex - a.zIndex);
}
