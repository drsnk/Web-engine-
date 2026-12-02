import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'local-engine-db.json');

interface TableSchema {
  name: string;
  primaryKey: string;
  columns: { name: string; type: 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'JSON' }[];
  rows: Record<string, unknown>[];
}

interface DeploymentRelease {
  id: string;
  environment: 'local' | 'staging' | 'production';
  version: string;
  note: string;
  themeId: string;
  elementCount: number;
  tableCount: number;
  createdAt: string;
}

interface EngineStore {
  activeThemeId: string;
  customThemes: Record<string, unknown>[];
  tables: TableSchema[];
  releases: DeploymentRelease[];
}

const DEFAULT_STORE: EngineStore = {
  activeThemeId: 'metro-cobalt',
  customThemes: [],
  tables: [
    {
      name: 'app_components',
      primaryKey: 'id',
      columns: [
        { name: 'id', type: 'TEXT' },
        { name: 'label', type: 'TEXT' },
        { name: 'category', type: 'TEXT' },
        { name: 'layerIndex', type: 'NUMBER' },
        { name: 'physicsMode', type: 'TEXT' }
      ],
      rows: [
        { id: 'el-1', label: 'Auth Gateway Tile', category: 'ActionTile', layerIndex: 3, physicsMode: 'dynamic' },
        { id: 'el-2', label: 'Session Cache Layer', category: 'SurfaceContainer', layerIndex: 1, physicsMode: 'static' },
        { id: 'el-3', label: 'Sync Queue Worker', category: 'SemanticNotice', layerIndex: 2, physicsMode: 'spring' },
        { id: 'el-4', label: 'Header Command Bar', category: 'NavigationBar', layerIndex: 4, physicsMode: 'kinematic' }
      ]
    },
    {
      name: 'team_environments',
      primaryKey: 'env_key',
      columns: [
        { name: 'env_key', type: 'TEXT' },
        { name: 'target_url', type: 'TEXT' },
        { name: 'db_driver', type: 'TEXT' },
        { name: 'auto_migrate', type: 'BOOLEAN' }
      ],
      rows: [
        { env_key: 'local_dev', target_url: 'http://localhost:3000', db_driver: 'IndexedDB + JSON-FS', auto_migrate: true },
        { env_key: 'team_staging', target_url: 'https://staging.internal.team', db_driver: 'SQLite-WAL', auto_migrate: true },
        { env_key: 'edge_prod', target_url: 'https://app.production.team', db_driver: 'SQLite-Replica', auto_migrate: false }
      ]
    }
  ],
  releases: [
    {
      id: 'rel-101',
      environment: 'local',
      version: 'v1.0.0',
      note: 'Initial Windows 8 Metro engine template bootstrap',
      themeId: 'metro-cobalt',
      elementCount: 6,
      tableCount: 2,
      createdAt: new Date().toISOString()
    }
  ]
};

function readStore(): EngineStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_STORE, null, 2), 'utf-8');
      return DEFAULT_STORE;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as EngineStore;
    if (!Array.isArray(parsed.customThemes)) {
      parsed.customThemes = [];
    }
    return parsed;
  } catch {
    return DEFAULT_STORE;
  }
}

function writeStore(store: EngineStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/engine/state', (_req, res) => {
    const store = readStore();
    res.json(store);
  });

  app.post('/api/engine/themes', (req, res) => {
    const { themes, activeThemeId } = req.body;
    const store = readStore();
    if (Array.isArray(themes)) {
      for (const incoming of themes) {
        if (incoming && typeof incoming.id === 'string') {
          const existingIdx = store.customThemes.findIndex((t) => t.id === incoming.id);
          if (existingIdx >= 0) {
            store.customThemes[existingIdx] = incoming;
          } else {
            store.customThemes.push(incoming);
          }
        }
      }
    }
    if (typeof activeThemeId === 'string') {
      store.activeThemeId = activeThemeId;
    }
    writeStore(store);
    res.json(store);
  });

  app.delete('/api/engine/themes/:themeId', (req, res) => {
    const { themeId } = req.params;
    const store = readStore();
    store.customThemes = store.customThemes.filter((t) => t.id !== themeId);
    if (store.activeThemeId === themeId) {
      store.activeThemeId = 'metro-cobalt';
    }
    writeStore(store);
    res.json(store);
  });

  app.post('/api/engine/tables', (req, res) => {
    const { name, primaryKey, columns } = req.body;
    if (!name || typeof name !== 'string') {
      res.status(400).json({ error: 'Table name is required' });
      return;
    }
    const cleanName = name.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    const store = readStore();
    if (store.tables.some((t) => t.name === cleanName)) {
      res.status(409).json({ error: 'Table already exists' });
      return;
    }
    const newTable: TableSchema = {
      name: cleanName,
      primaryKey: primaryKey || 'id',
      columns: Array.isArray(columns) && columns.length > 0
        ? columns
        : [
            { name: 'id', type: 'TEXT' },
            { name: 'name', type: 'TEXT' },
            { name: 'value', type: 'TEXT' }
          ],
      rows: []
    };
    store.tables.push(newTable);
    writeStore(store);
    res.json(store);
  });

  app.post('/api/engine/tables/:tableName/rows', (req, res) => {
    const { tableName } = req.params;
    const row = req.body;
    const store = readStore();
    const table = store.tables.find((t) => t.name === tableName);
    if (!table) {
      res.status(404).json({ error: 'Table not found' });
      return;
    }
    table.rows.push(row);
    writeStore(store);
    res.json(store);
  });

  app.delete('/api/engine/tables/:tableName/rows/:rowIndex', (req, res) => {
    const { tableName, rowIndex } = req.params;
    const idx = Number(rowIndex);
    const store = readStore();
    const table = store.tables.find((t) => t.name === tableName);
    if (!table || Number.isNaN(idx) || idx < 0 || idx >= table.rows.length) {
      res.status(404).json({ error: 'Row not found' });
      return;
    }
    table.rows.splice(idx, 1);
    writeStore(store);
    res.json(store);
  });

  app.post('/api/engine/deploy', (req, res) => {
    const { environment, version, note, themeId, elementCount } = req.body;
    const store = readStore();
    const release: DeploymentRelease = {
      id: `rel-${Date.now().toString().slice(-4)}`,
      environment: environment || 'local',
      version: version || `v1.0.${store.releases.length}`,
      note: note || 'Automated engine snapshot release',
      themeId: themeId || store.activeThemeId,
      elementCount: Number(elementCount) || 0,
      tableCount: store.tables.length,
      createdAt: new Date().toISOString()
    };
    store.releases.unshift(release);
    store.activeThemeId = release.themeId;
    writeStore(store);
    res.json({ release, store });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MetroForge Engine running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
