import { ElementCategory } from './themeEngine';

export type PhysicsBehavior = 'dynamic' | 'spring' | 'kinematic' | 'static';

export interface EngineElementNode {
  id: string;
  label: string;
  tag: string;
  category: ElementCategory;
  layerId: string;
  physics: PhysicsBehavior;
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  mass: number;
  restitution: number;
  boundTable?: string;
}

export interface PhysicsConfig {
  running: boolean;
  gravityX: number;
  gravityY: number;
  damping: number;
  springStiffness: number;
  wallBounce: number;
  enableCollisions: boolean;
}

export const INITIAL_PHYSICS_CONFIG: PhysicsConfig = {
  running: true,
  gravityX: 0,
  gravityY: 220,
  damping: 0.985,
  springStiffness: 6.5,
  wallBounce: 0.78,
  enableCollisions: true
};

export const INITIAL_ELEMENTS: EngineElementNode[] = [
  {
    id: 'el-nav-bar',
    label: 'Top Command Bar',
    tag: 'header',
    category: 'NavigationBar',
    layerId: 'layer-hud',
    physics: 'static',
    x: 24,
    y: 20,
    anchorX: 24,
    anchorY: 20,
    width: 340,
    height: 60,
    vx: 0,
    vy: 0,
    mass: 10,
    restitution: 0.7
  },
  {
    id: 'el-auth-tile',
    label: 'Auth Gateway Tile',
    tag: 'button',
    category: 'ActionTile',
    layerId: 'layer-tiles',
    physics: 'dynamic',
    x: 40,
    y: 110,
    anchorX: 40,
    anchorY: 110,
    width: 185,
    height: 110,
    vx: 65,
    vy: -20,
    mass: 1.5,
    restitution: 0.85,
    boundTable: 'app_components'
  },
  {
    id: 'el-deploy-tile',
    label: 'One-Click Deploy Trigger',
    tag: 'button',
    category: 'ActionTile',
    layerId: 'layer-tiles',
    physics: 'spring',
    x: 255,
    y: 110,
    anchorX: 255,
    anchorY: 110,
    width: 195,
    height: 110,
    vx: 0,
    vy: 0,
    mass: 1.2,
    restitution: 0.8,
    boundTable: 'team_environments'
  },
  {
    id: 'el-db-grid',
    label: 'Local SQLite / IDB Grid',
    tag: 'table',
    category: 'DataGridCell',
    layerId: 'layer-surface',
    physics: 'dynamic',
    x: 480,
    y: 95,
    anchorX: 480,
    anchorY: 95,
    width: 245,
    height: 125,
    vx: -45,
    vy: 15,
    mass: 2.2,
    restitution: 0.72,
    boundTable: 'app_components'
  },
  {
    id: 'el-worker-notice',
    label: 'Sync Queue Worker',
    tag: 'aside',
    category: 'SemanticNotice',
    layerId: 'layer-hud',
    physics: 'spring',
    x: 490,
    y: 260,
    anchorX: 490,
    anchorY: 260,
    width: 230,
    height: 92,
    vx: 0,
    vy: 0,
    mass: 1.0,
    restitution: 0.9
  },
  {
    id: 'el-surface-dock',
    label: 'Session Cache Platform',
    tag: 'section',
    category: 'SurfaceContainer',
    layerId: 'layer-surface',
    physics: 'static',
    x: 40,
    y: 355,
    anchorX: 40,
    anchorY: 355,
    width: 400,
    height: 76,
    vx: 0,
    vy: 0,
    mass: 20,
    restitution: 0.8
  }
];

export function stepPhysicsWorld(
  elements: EngineElementNode[],
  config: PhysicsConfig,
  bounds: { width: number; height: number },
  dt: number,
  lockedLayerIds: Set<string>,
  draggedId: string | null
): EngineElementNode[] {
  const next = elements.map((el) => ({ ...el }));

  for (let i = 0; i < next.length; i++) {
    const el = next[i];
    if (el.id === draggedId || lockedLayerIds.has(el.layerId)) {
      continue;
    }

    if (el.physics === 'static' || el.physics === 'kinematic') {
      el.vx = 0;
      el.vy = 0;
      continue;
    }

    if (el.physics === 'dynamic') {
      el.vx += config.gravityX * dt;
      el.vy += config.gravityY * dt;
    } else if (el.physics === 'spring') {
      const dx = el.anchorX - el.x;
      const dy = el.anchorY - el.y;
      el.vx += dx * config.springStiffness * dt;
      el.vy += dy * config.springStiffness * dt;
    }

    el.vx *= config.damping;
    el.vy *= config.damping;

    el.x += el.vx * dt;
    el.y += el.vy * dt;

    // Boundary constraints
    const maxX = Math.max(0, bounds.width - el.width);
    const maxY = Math.max(0, bounds.height - el.height);

    if (el.x < 0) {
      el.x = 0;
      el.vx = Math.abs(el.vx) * config.wallBounce;
    } else if (el.x > maxX) {
      el.x = maxX;
      el.vx = -Math.abs(el.vx) * config.wallBounce;
    }

    if (el.y < 0) {
      el.y = 0;
      el.vy = Math.abs(el.vy) * config.wallBounce;
    } else if (el.y > maxY) {
      el.y = maxY;
      el.vy = -Math.abs(el.vy) * config.wallBounce;
      if (Math.abs(el.vy) < 8) el.vy = 0;
    }
  }

  // Pairwise AABB collision resolution
  if (config.enableCollisions) {
    for (let i = 0; i < next.length; i++) {
      for (let j = i + 1; j < next.length; j++) {
        const a = next[i];
        const b = next[j];
        if (lockedLayerIds.has(a.layerId) || lockedLayerIds.has(b.layerId)) continue;
        if (a.physics === 'static' && b.physics === 'static') continue;

        const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
        const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);

        if (overlapX > 0 && overlapY > 0) {
          const restitution = Math.min(a.restitution, b.restitution);
          if (overlapX < overlapY) {
            const sign = a.x < b.x ? -1 : 1;
            if (a.physics === 'static') {
              b.x -= sign * overlapX;
              b.vx = -b.vx * restitution;
            } else if (b.physics === 'static') {
              a.x += sign * overlapX;
              a.vx = -a.vx * restitution;
            } else {
              a.x += (sign * overlapX) / 2;
              b.x -= (sign * overlapX) / 2;
              const vTemp = a.vx;
              a.vx = b.vx * restitution;
              b.vx = vTemp * restitution;
            }
          } else {
            const sign = a.y < b.y ? -1 : 1;
            if (a.physics === 'static') {
              b.y -= sign * overlapY;
              b.vy = -b.vy * restitution;
            } else if (b.physics === 'static') {
              a.y += sign * overlapY;
              a.vy = -a.vy * restitution;
            } else {
              a.y += (sign * overlapY) / 2;
              b.y -= (sign * overlapY) / 2;
              const vTemp = a.vy;
              a.vy = b.vy * restitution;
              b.vy = vTemp * restitution;
            }
          }
        }
      }
    }
  }

  return next;
}
