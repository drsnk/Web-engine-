import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Moon,
  Palette,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  Shuffle,
  Square,
  Sun,
  Trash2,
  Unlock,
  Zap
} from 'lucide-react';
import {
  CURATED_METRO_SEEDS,
  ELEMENT_CATEGORIES,
  ElementCategory,
  MATERIAL_CONTRAST_LEVELS,
  MATERIAL_SCHEME_VARIANTS,
  METRO_THEMES,
  MaterialContrastLevel,
  MaterialSchemeVariant,
  MetroTheme,
  applyMetroThemeToRoot,
  autoCategorizeElement,
  formatPairedCssVariables,
  generateMaterialYouThemes
} from './engine/themeEngine';
import {
  EngineLayer,
  INITIAL_LAYERS,
  reorderLayerStep
} from './engine/layerEngine';
import {
  EngineElementNode,
  INITIAL_ELEMENTS,
  INITIAL_PHYSICS_CONFIG,
  PhysicsBehavior,
  PhysicsConfig,
  stepPhysicsWorld
} from './engine/physicsEngine';
import {
  DeploymentRelease,
  LocalTable,
  executeLocalQuery,
  loadTablesFromIndexedDB,
  saveTablesToIndexedDB
} from './engine/localDbEngine';

type WorkspaceSection = 'studio' | 'themes' | 'database' | 'deploy';

const CUSTOM_THEMES_STORAGE_KEY = 'metroforge_m3_themes_v2';

export default function App() {
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('studio');
  const [customThemes, setCustomThemes] = useState<MetroTheme[]>([]);
  const [activeTheme, setActiveTheme] = useState<MetroTheme>(METRO_THEMES[0]);
  const [layers, setLayers] = useState<EngineLayer[]>(INITIAL_LAYERS);
  const [soloLayerId, setSoloLayerId] = useState<string | null>(null);
  const [elements, setElements] = useState<EngineElementNode[]>(INITIAL_ELEMENTS);
  const [selectedElementId, setSelectedElementId] = useState<string>('el-auth-tile');
  const [physicsConfig, setPhysicsConfig] = useState<PhysicsConfig>(INITIAL_PHYSICS_CONFIG);

  // Material You HCT Tonal Theme Generator State
  const [genBaseName, setGenBaseName] = useState<string>('Material Metro');
  const [genSeedHex, setGenSeedHex] = useState<string>('#0078D7');
  const [genSchemeVariant, setGenSchemeVariant] =
    useState<MaterialSchemeVariant>('tonal-spot');
  const [genContrastLevel, setGenContrastLevel] =
    useState<MaterialContrastLevel>('standard');
  const [generatorStatus, setGeneratorStatus] = useState<string>(
    'Material You HCT (Hue · Chroma · Tone) dynamic tonal engine active'
  );
  const [copiedCss, setCopiedCss] = useState<boolean>(false);

  // New Element Builder form state
  const [newElLabel, setNewElLabel] = useState<string>('');
  const [newElTag, setNewElTag] = useState<string>('button');
  const [newElPhysics, setNewElPhysics] = useState<PhysicsBehavior>('dynamic');

  // Local Database & Deployment state
  const [tables, setTables] = useState<LocalTable[]>([]);
  const [activeTableName, setActiveTableName] = useState<string>('app_components');
  const [sqlInput, setSqlInput] = useState<string>('SELECT * FROM app_components');
  const [queryOutput, setQueryOutput] = useState<{
    table: string;
    rows: Record<string, unknown>[];
    error?: string;
  } | null>(null);
  const [newTableName, setNewTableName] = useState<string>('');
  const [newTableCols, setNewTableCols] = useState<string>('id,title,status');
  const [newRowDraft, setNewRowDraft] = useState<Record<string, string>>({});
  const [dbSyncNotice, setDbSyncNotice] = useState<string>(
    'IndexedDB + Local Node Store Synchronized'
  );

  // Deployment state
  const [releases, setReleases] = useState<DeploymentRelease[]>([]);
  const [deployEnv, setDeployEnv] = useState<'local' | 'staging' | 'production'>('staging');
  const [deployVersion, setDeployVersion] = useState<string>('v1.2.0');
  const [deployNote, setDeployNote] = useState<string>(
    'Material You HCT tonal palettes + physics layer bundle'
  );
  const [isDeploying, setIsDeploying] = useState<boolean>(false);

  // Canvas & Drag pointers
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const draggedIdRef = useRef<string | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number; lastX: number; lastY: number }>({
    dx: 0,
    dy: 0,
    lastX: 0,
    lastY: 0
  });

  const allThemes = useMemo(() => [...METRO_THEMES, ...customThemes], [customThemes]);

  // Live simultaneous Material You HCT Tonal Theme Pair Computation
  const generatedPair = useMemo(
    () =>
      generateMaterialYouThemes({
        baseName: genBaseName || 'Material Metro',
        seedHex: /^#[0-9A-Fa-f]{6}$/.test(genSeedHex) ? genSeedHex : '#0078D7',
        schemeVariant: genSchemeVariant,
        contrastLevel: genContrastLevel
      }),
    [genBaseName, genSeedHex, genSchemeVariant, genContrastLevel]
  );

  // Apply Metro Theme variables whenever theme switches
  useEffect(() => {
    applyMetroThemeToRoot(activeTheme);
  }, [activeTheme]);

  // Initial Hydrate from Local Backend + IndexedDB / localStorage fallback
  useEffect(() => {
    let mounted = true;
    async function hydrateEngine() {
      let loadedCustomThemes: MetroTheme[] = [];
      try {
        const localRaw = localStorage.getItem(CUSTOM_THEMES_STORAGE_KEY);
        if (localRaw) {
          loadedCustomThemes = JSON.parse(localRaw) as MetroTheme[];
        }
      } catch {
        // Ignore storage error
      }

      try {
        const res = await fetch('/api/engine/state');
        if (res.ok) {
          const data = await res.json();
          if (!mounted) return;
          if (Array.isArray(data.customThemes) && data.customThemes.length > 0) {
            loadedCustomThemes = data.customThemes as MetroTheme[];
            localStorage.setItem(
              CUSTOM_THEMES_STORAGE_KEY,
              JSON.stringify(loadedCustomThemes)
            );
          }
          setCustomThemes(loadedCustomThemes);

          if (Array.isArray(data.tables)) {
            setTables(data.tables);
            saveTablesToIndexedDB(data.tables);
          }
          if (Array.isArray(data.releases)) {
            setReleases(data.releases);
          }
          if (data.activeThemeId) {
            const combined = [...METRO_THEMES, ...loadedCustomThemes];
            const matched = combined.find((t) => t.id === data.activeThemeId);
            if (matched) setActiveTheme(matched);
          }
          return;
        }
      } catch {
        // Fallback to browser IndexedDB if offline
      }

      if (mounted && loadedCustomThemes.length > 0) {
        setCustomThemes(loadedCustomThemes);
      }

      const cached = await loadTablesFromIndexedDB();
      if (mounted && cached) {
        setTables(cached);
        setDbSyncNotice('Offline Mode: Running on Browser IndexedDB');
      }
    }
    hydrateEngine();
    return () => {
      mounted = false;
    };
  }, []);

  // 60FPS 2D Physics Simulation Loop
  useEffect(() => {
    if (!physicsConfig.running) return;

    let frameId: number;
    let lastTime = performance.now();

    const lockedIds = new Set(layers.filter((l) => l.locked).map((l) => l.id));

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.032);
      lastTime = now;

      const rect = canvasRef.current?.getBoundingClientRect();
      const width = rect ? rect.width : 780;
      const height = rect ? rect.height : 460;

      setElements((prev) =>
        stepPhysicsWorld(
          prev,
          physicsConfig,
          { width, height },
          dt,
          lockedIds,
          draggedIdRef.current
        )
      );

      frameId = requestAnimationFrame(loop);
    };

    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId);
  }, [physicsConfig, layers]);

  const selectedElement =
    elements.find((el) => el.id === selectedElementId) || elements[0];
  const activeTable = tables.find((t) => t.name === activeTableName) || tables[0];

  // Pointer dragging for interactive physics elements
  const handleElementPointerDown = (e: React.PointerEvent, el: EngineElementNode) => {
    e.stopPropagation();
    setSelectedElementId(el.id);

    const layer = layers.find((l) => l.id === el.layerId);
    if (layer?.locked) return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const pointerX = e.clientX - rect.left;
    const pointerY = e.clientY - rect.top;

    draggedIdRef.current = el.id;
    dragOffsetRef.current = {
      dx: pointerX - el.x,
      dy: pointerY - el.y,
      lastX: pointerX,
      lastY: pointerY
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent) => {
    const draggingId = draggedIdRef.current;
    if (!draggingId || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const pointerX = e.clientX - rect.left;
    const pointerY = e.clientY - rect.top;

    const vx = (pointerX - dragOffsetRef.current.lastX) * 18;
    const vy = (pointerY - dragOffsetRef.current.lastY) * 18;

    dragOffsetRef.current.lastX = pointerX;
    dragOffsetRef.current.lastY = pointerY;

    setElements((prev) =>
      prev.map((item) => {
        if (item.id !== draggingId) return item;
        const nextX = Math.max(
          0,
          Math.min(rect.width - item.width, pointerX - dragOffsetRef.current.dx)
        );
        const nextY = Math.max(
          0,
          Math.min(rect.height - item.height, pointerY - dragOffsetRef.current.dy)
        );
        return {
          ...item,
          x: nextX,
          y: nextY,
          vx,
          vy
        };
      })
    );
  };

  const handleCanvasPointerUp = () => {
    draggedIdRef.current = null;
  };

  // Physics Quick Actions
  const triggerImpulseBurst = () => {
    setElements((prev) =>
      prev.map((el) => {
        if (el.physics === 'static') return el;
        return {
          ...el,
          vx: (Math.random() - 0.5) * 420,
          vy: -180 - Math.random() * 220
        };
      })
    );
  };

  const resetElementsToAnchors = () => {
    setElements((prev) =>
      prev.map((el) => ({
        ...el,
        x: el.anchorX,
        y: el.anchorY,
        vx: 0,
        vy: 0
      }))
    );
  };

  // Add a new element with automatic theme categorization
  const handleCreateElement = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = newElLabel.trim() || `Metro Module ${elements.length + 1}`;
    const detectedCategory = autoCategorizeElement({
      tag: newElTag,
      label: cleanLabel
    });
    const rule =
      ELEMENT_CATEGORIES.find((c) => c.category === detectedCategory) ||
      ELEMENT_CATEGORIES[1];

    const newNode: EngineElementNode = {
      id: `el-${Date.now().toString().slice(-4)}`,
      label: cleanLabel,
      tag: newElTag,
      category: detectedCategory,
      layerId: rule.defaultLayerId,
      physics: newElPhysics,
      x: 60 + ((elements.length * 45) % 360),
      y: 70 + ((elements.length * 35) % 180),
      anchorX: 60 + ((elements.length * 45) % 360),
      anchorY: 70 + ((elements.length * 35) % 180),
      width: 190,
      height: 100,
      vx: 40,
      vy: 0,
      mass: 1.4,
      restitution: 0.82,
      boundTable: tables[0]?.name
    };

    setElements((prev) => [...prev, newNode]);
    setSelectedElementId(newNode.id);
    setNewElLabel('');
  };

  const handleAutoCategorizeAll = () => {
    setElements((prev) =>
      prev.map((el) => {
        const cat = autoCategorizeElement({ tag: el.tag, label: el.label });
        return { ...el, category: cat };
      })
    );
  };

  // Material You Theme Generator Actions
  const handleRandomizeMaterialSeed = () => {
    const randomHex =
      '#' +
      Math.floor(Math.random() * 0xffffff)
        .toString(16)
        .padStart(6, '0')
        .toUpperCase();
    const variants: MaterialSchemeVariant[] = [
      'tonal-spot',
      'vibrant',
      'expressive',
      'fidelity',
      'neutral'
    ];
    const nextVariant = variants[Math.floor(Math.random() * variants.length)];
    setGenSeedHex(randomHex);
    setGenSchemeVariant(nextVariant);
    setGeneratorStatus(
      `Derived Material You "${nextVariant}" HCT tonal palettes from seed ${randomHex}`
    );
  };

  const handleSavePairedThemes = async (activateMode?: 'light' | 'dark') => {
    const pairToSave = [generatedPair.light, generatedPair.dark];
    const nextCustom = [...customThemes];
    for (const incoming of pairToSave) {
      const idx = nextCustom.findIndex((t) => t.id === incoming.id);
      if (idx >= 0) {
        nextCustom[idx] = incoming;
      } else {
        nextCustom.push(incoming);
      }
    }
    setCustomThemes(nextCustom);
    try {
      localStorage.setItem(CUSTOM_THEMES_STORAGE_KEY, JSON.stringify(nextCustom));
    } catch {
      // Ignore storage error
    }

    const chosenTheme =
      activateMode === 'dark'
        ? generatedPair.dark
        : activateMode === 'light'
          ? generatedPair.light
          : activeTheme.mode === 'dark'
            ? generatedPair.dark
            : generatedPair.light;

    setActiveTheme(chosenTheme);
    setGeneratorStatus(
      `Saved Material You pair "${generatedPair.light.name}" & "${generatedPair.dark.name}" and activated ${chosenTheme.name}`
    );

    try {
      await fetch('/api/engine/themes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          themes: pairToSave,
          activeThemeId: chosenTheme.id
        })
      });
    } catch {
      // Offline local persistence already succeeded
    }
  };

  const handleDeleteCustomTheme = async (themeId: string) => {
    const nextCustom = customThemes.filter((t) => t.id !== themeId);
    setCustomThemes(nextCustom);
    try {
      localStorage.setItem(CUSTOM_THEMES_STORAGE_KEY, JSON.stringify(nextCustom));
    } catch {
      // Ignore storage error
    }
    if (activeTheme.id === themeId) {
      setActiveTheme(METRO_THEMES[0]);
    }
    try {
      await fetch(`/api/engine/themes/${themeId}`, { method: 'DELETE' });
    } catch {
      // Ignore offline error
    }
  };

  const handleCopyPairedCss = async () => {
    const cssText = formatPairedCssVariables(generatedPair);
    try {
      await navigator.clipboard.writeText(cssText);
      setCopiedCss(true);
      setTimeout(() => setCopiedCss(false), 2000);
    } catch {
      // Fallback if clipboard API is restricted
    }
  };

  // Toggle between paired Light & Dark variant if available
  const handleQuickToggleLightDark = () => {
    if (activeTheme.id === generatedPair.light.id) {
      setActiveTheme(generatedPair.dark);
      return;
    }
    if (activeTheme.id === generatedPair.dark.id) {
      setActiveTheme(generatedPair.light);
      return;
    }
    if (activeTheme.id.endsWith('-light')) {
      const darkPartnerId = activeTheme.id.replace(/-light$/, '-dark');
      const partner = allThemes.find((t) => t.id === darkPartnerId);
      if (partner) {
        setActiveTheme(partner);
        return;
      }
    }
    if (activeTheme.id.endsWith('-dark')) {
      const lightPartnerId = activeTheme.id.replace(/-dark$/, '-light');
      const partner = allThemes.find((t) => t.id === lightPartnerId);
      if (partner) {
        setActiveTheme(partner);
        return;
      }
    }
    const fallback =
      activeTheme.mode === 'light'
        ? allThemes.find((t) => t.mode === 'dark') || METRO_THEMES[1]
        : allThemes.find((t) => t.mode === 'light') || METRO_THEMES[0];
    setActiveTheme(fallback);
  };

  // Local Database Operations
  const handleRunSql = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const res = executeLocalQuery(tables, sqlInput);
    setQueryOutput(res);
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableName.trim()) return;
    const cols = newTableCols
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
      .map((name) => ({ name, type: 'TEXT' as const }));

    try {
      const res = await fetch('/api/engine/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newTableName,
          primaryKey: cols[0]?.name || 'id',
          columns: cols
        })
      });
      if (res.ok) {
        const store = await res.json();
        setTables(store.tables);
        saveTablesToIndexedDB(store.tables);
        const createdName = store.tables[store.tables.length - 1]?.name;
        if (createdName) {
          setActiveTableName(createdName);
          setSqlInput(`SELECT * FROM ${createdName}`);
        }
        setNewTableName('');
        setDbSyncNotice(`Created local table "${createdName}"`);
      }
    } catch {
      const clean = newTableName.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
      const fallbackTable: LocalTable = {
        name: clean,
        primaryKey: cols[0]?.name || 'id',
        columns: cols.length ? cols : [{ name: 'id', type: 'TEXT' }],
        rows: []
      };
      const updated = [...tables, fallbackTable];
      setTables(updated);
      saveTablesToIndexedDB(updated);
      setActiveTableName(clean);
      setNewTableName('');
    }
  };

  const handleInsertRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTable) return;

    const rowPayload: Record<string, unknown> = {};
    activeTable.columns.forEach((col, index) => {
      const val = newRowDraft[col.name]?.trim();
      rowPayload[col.name] =
        val !== undefined && val !== ''
          ? val
          : index === 0
            ? `row-${activeTable.rows.length + 1}`
            : 'nominal';
    });

    try {
      const res = await fetch(`/api/engine/tables/${activeTable.name}/rows`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rowPayload)
      });
      if (res.ok) {
        const store = await res.json();
        setTables(store.tables);
        saveTablesToIndexedDB(store.tables);
        setNewRowDraft({});
        setDbSyncNotice(`Inserted record into "${activeTable.name}"`);
        return;
      }
    } catch {
      // Offline fallback
    }

    const updated = tables.map((t) =>
      t.name === activeTable.name ? { ...t, rows: [...t.rows, rowPayload] } : t
    );
    setTables(updated);
    saveTablesToIndexedDB(updated);
    setNewRowDraft({});
  };

  const handleDeleteRow = async (rowIndex: number) => {
    if (!activeTable) return;
    try {
      const res = await fetch(
        `/api/engine/tables/${activeTable.name}/rows/${rowIndex}`,
        {
          method: 'DELETE'
        }
      );
      if (res.ok) {
        const store = await res.json();
        setTables(store.tables);
        saveTablesToIndexedDB(store.tables);
        return;
      }
    } catch {
      // Offline fallback
    }
    const updated = tables.map((t) =>
      t.name === activeTable.name
        ? { ...t, rows: t.rows.filter((_, idx) => idx !== rowIndex) }
        : t
    );
    setTables(updated);
    saveTablesToIndexedDB(updated);
  };

  // Team Deployment & Bundle Export
  const handleTriggerDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsDeploying(true);
    try {
      const res = await fetch('/api/engine/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environment: deployEnv,
          version: deployVersion,
          note: deployNote,
          themeId: activeTheme.id,
          elementCount: elements.length
        })
      });
      if (res.ok) {
        const data = await res.json();
        setReleases(data.store.releases);
      }
    } finally {
      setIsDeploying(false);
    }
  };

  const handleExportEngineBundle = () => {
    const bundle = {
      engine: 'MetroForge Web App Engine',
      exportedAt: new Date().toISOString(),
      theme: activeTheme,
      customThemes,
      generatedMaterialThemePair: {
        sourceHct: generatedPair.sourceHct,
        schemeVariant: generatedPair.schemeVariant,
        light: generatedPair.light,
        dark: generatedPair.dark
      },
      layers,
      physicsConfig,
      elements,
      localDatabase: tables
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `metroforge-bundle-${activeTheme.id}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const sortedLayers = [...layers].sort((a, b) => b.zIndex - a.zIndex);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: activeTheme.tokens.canvas,
        color: activeTheme.tokens.text
      }}
    >
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header
        className="flex items-center justify-between gap-8 px-6 py-4 border-b"
        style={{
          backgroundColor: activeTheme.categoryMap.NavigationBar.bg,
          color: activeTheme.categoryMap.NavigationBar.fg,
          borderColor: activeTheme.categoryMap.NavigationBar.border
        }}
      >
        {/* Zone 1: Single text element Brand wordmark */}
        <a
          href="#studio"
          onClick={(e) => {
            e.preventDefault();
            setActiveSection('studio');
          }}
          className="text-xl font-bold tracking-tight whitespace-nowrap shrink-0"
        >
          MetroForge Engine
        </a>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav className="flex items-center gap-6 text-sm font-medium overflow-x-auto">
          <a
            href="#studio"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('studio');
            }}
            className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              activeSection === 'studio'
                ? 'border-current font-semibold'
                : 'border-transparent opacity-75 hover:opacity-100'
            }`}
          >
            Workspace Studio
          </a>
          <a
            href="#themes"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('themes');
            }}
            className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              activeSection === 'themes'
                ? 'border-current font-semibold'
                : 'border-transparent opacity-75 hover:opacity-100'
            }`}
          >
            Material You Generator
          </a>
          <a
            href="#database"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('database');
            }}
            className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              activeSection === 'database'
                ? 'border-current font-semibold'
                : 'border-transparent opacity-75 hover:opacity-100'
            }`}
          >
            Local Database
          </a>
          <a
            href="#deploy"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('deploy');
            }}
            className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              activeSection === 'deploy'
                ? 'border-current font-semibold'
                : 'border-transparent opacity-75 hover:opacity-100'
            }`}
          >
            Team Deployment
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleExportEngineBundle}
            className="px-4 py-2 text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              backgroundColor: activeTheme.tokens.accent,
              color: activeTheme.tokens.accentFg
            }}
          >
            <Download className="w-3.5 h-3.5" />
            Export Engine Bundle
          </button>
        </div>
      </header>

      {/* Secondary Metro Theme & Engine Sub-Toolbar */}
      <div
        className="px-6 py-3 border-b flex flex-wrap items-center justify-between gap-4"
        style={{
          backgroundColor: activeTheme.tokens.surface,
          borderColor: activeTheme.tokens.border
        }}
      >
        <div
          className="flex items-center gap-3 text-xs flex-wrap"
          style={{ color: activeTheme.tokens.muted }}
        >
          <span className="font-semibold" style={{ color: activeTheme.tokens.text }}>
            Active Theme: {activeTheme.name} ({activeTheme.mode.toUpperCase()})
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{elements.length} Categorized Elements</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{layers.length} Compositing Layers</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{tables.length} Local Tables</span>
        </div>

        {/* Instant Metro Theme Switcher + Light/Dark Pair Toggle */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleQuickToggleLightDark}
            className="px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
            style={{
              backgroundColor: activeTheme.tokens.surface,
              color: activeTheme.tokens.text,
              borderColor: activeTheme.tokens.accent
            }}
          >
            {activeTheme.mode === 'light' ? (
              <>
                <Moon className="w-3.5 h-3.5" /> Switch to Dark Mode
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5" /> Switch to Light Mode
              </>
            )}
          </button>

          {allThemes.map((theme) => {
            const isSelected = theme.id === activeTheme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => setActiveTheme(theme)}
                className="px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
                style={{
                  backgroundColor: isSelected
                    ? theme.tokens.accent
                    : activeTheme.tokens.tile,
                  color: isSelected ? theme.tokens.accentFg : activeTheme.tokens.text,
                  borderColor: isSelected
                    ? theme.tokens.accent
                    : activeTheme.tokens.border
                }}
              >
                <span
                  className="w-2.5 h-2.5 inline-block border"
                  style={{
                    backgroundColor: theme.tokens.accent,
                    borderColor: theme.tokens.surface
                  }}
                />
                {theme.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-6">
        {activeSection === 'studio' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Layer Management Engine + Physics Engine Controls (3 cols) */}
            <div className="lg:col-span-3 flex flex-col gap-6">
              {/* Layer Stack Panel */}
              <section
                className="p-4 border"
                style={{
                  backgroundColor: activeTheme.tokens.surface,
                  borderColor: activeTheme.tokens.border
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold flex items-center gap-2">
                    <Layers className="w-4 h-4" />
                    Layer Management Engine
                  </h2>
                  {soloLayerId && (
                    <button
                      type="button"
                      onClick={() => setSoloLayerId(null)}
                      className="text-xs underline cursor-pointer"
                      style={{ color: activeTheme.tokens.accent }}
                    >
                      Clear Solo
                    </button>
                  )}
                </div>

                <p className="text-xs mb-4" style={{ color: activeTheme.tokens.muted }}>
                  Control z-index elevation planes, visibility, hit-lock, and layer opacity.
                </p>

                <div className="flex flex-col gap-2">
                  {sortedLayers.map((layer, index) => {
                    const count = elements.filter((el) => el.layerId === layer.id).length;
                    const isSolo = soloLayerId === layer.id;
                    return (
                      <div
                        key={layer.id}
                        className="p-2.5 border flex flex-col gap-2"
                        style={{
                          backgroundColor: activeTheme.tokens.tile,
                          borderColor: isSolo
                            ? activeTheme.tokens.accent
                            : activeTheme.tokens.border
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold truncate">
                            {layer.name}
                          </span>
                          <span
                            className="text-xs font-mono-tabular shrink-0"
                            style={{ color: activeTheme.tokens.muted }}
                          >
                            z:{layer.zIndex} · {count} el
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-1 pt-1">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              title={layer.visible ? 'Hide Layer' : 'Show Layer'}
                              onClick={() =>
                                setLayers((prev) =>
                                  prev.map((l) =>
                                    l.id === layer.id
                                      ? { ...l, visible: !l.visible }
                                      : l
                                  )
                                )
                              }
                              className="p-1.5 border cursor-pointer"
                              style={{
                                backgroundColor: layer.visible
                                  ? activeTheme.tokens.surface
                                  : activeTheme.tokens.canvas,
                                borderColor: activeTheme.tokens.border
                              }}
                            >
                              {layer.visible ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5 opacity-50" />
                              )}
                            </button>

                            <button
                              type="button"
                              title={
                                layer.locked
                                  ? 'Unlock Layer'
                                  : 'Lock Layer Physics & Drag'
                              }
                              onClick={() =>
                                setLayers((prev) =>
                                  prev.map((l) =>
                                    l.id === layer.id ? { ...l, locked: !l.locked } : l
                                  )
                                )
                              }
                              className="p-1.5 border cursor-pointer"
                              style={{
                                backgroundColor: layer.locked
                                  ? activeTheme.tokens.warning
                                  : activeTheme.tokens.surface,
                                color: layer.locked
                                  ? '#ffffff'
                                  : activeTheme.tokens.text,
                                borderColor: activeTheme.tokens.border
                              }}
                            >
                              {layer.locked ? (
                                <Lock className="w-3.5 h-3.5" />
                              ) : (
                                <Unlock className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => setSoloLayerId(isSolo ? null : layer.id)}
                              className="px-2 py-1 text-xs font-semibold border cursor-pointer"
                              style={{
                                backgroundColor: isSolo
                                  ? activeTheme.tokens.accent
                                  : activeTheme.tokens.surface,
                                color: isSolo
                                  ? activeTheme.tokens.accentFg
                                  : activeTheme.tokens.text,
                                borderColor: activeTheme.tokens.border
                              }}
                            >
                              Solo
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={index === 0}
                              title="Move Layer Up"
                              onClick={() =>
                                setLayers((prev) =>
                                  reorderLayerStep(prev, layer.id, 'up')
                                )
                              }
                              className="p-1.5 border disabled:opacity-30 cursor-pointer"
                              style={{
                                backgroundColor: activeTheme.tokens.surface,
                                borderColor: activeTheme.tokens.border
                              }}
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={index === sortedLayers.length - 1}
                              title="Move Layer Down"
                              onClick={() =>
                                setLayers((prev) =>
                                  reorderLayerStep(prev, layer.id, 'down')
                                )
                              }
                              className="p-1.5 border disabled:opacity-30 cursor-pointer"
                              style={{
                                backgroundColor: activeTheme.tokens.surface,
                                borderColor: activeTheme.tokens.border
                              }}
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Layer Opacity Slider */}
                        <div className="flex items-center gap-2 text-xs">
                          <span style={{ color: activeTheme.tokens.muted }}>Opacity</span>
                          <input
                            type="range"
                            min={0.15}
                            max={1}
                            step={0.05}
                            value={layer.opacity}
                            onChange={(e) =>
                              setLayers((prev) =>
                                prev.map((l) =>
                                  l.id === layer.id
                                    ? { ...l, opacity: Number(e.target.value) }
                                    : l
                                )
                              )
                            }
                            className="flex-1 accent-current"
                          />
                          <span className="font-mono-tabular w-9 text-right">
                            {Math.round(layer.opacity * 100)}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 2D Physics Engine Panel */}
              <section
                className="p-4 border"
                style={{
                  backgroundColor: activeTheme.tokens.surface,
                  borderColor: activeTheme.tokens.border
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    2D Physics Engine
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setPhysicsConfig((prev) => ({ ...prev, running: !prev.running }))
                    }
                    className="px-2.5 py-1 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    style={{
                      backgroundColor: physicsConfig.running
                        ? activeTheme.tokens.warning
                        : activeTheme.tokens.success,
                      color: '#ffffff'
                    }}
                  >
                    {physicsConfig.running ? (
                      <>
                        <Square className="w-3 h-3" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" /> Resume
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-col gap-3 text-xs">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Vertical Gravity (gY)</span>
                      <span className="font-mono-tabular">
                        {physicsConfig.gravityY} px/s²
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-300}
                      max={600}
                      step={10}
                      value={physicsConfig.gravityY}
                      onChange={(e) =>
                        setPhysicsConfig((prev) => ({
                          ...prev,
                          gravityY: Number(e.target.value)
                        }))
                      }
                      className="w-full"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Horizontal Wind/Gravity (gX)</span>
                      <span className="font-mono-tabular">
                        {physicsConfig.gravityX} px/s²
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-300}
                      max={300}
                      step={10}
                      value={physicsConfig.gravityX}
                      onChange={(e) =>
                        setPhysicsConfig((prev) => ({
                          ...prev,
                          gravityX: Number(e.target.value)
                        }))
                      }
                      className="w-full"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Spring Anchor Stiffness</span>
                      <span className="font-mono-tabular">
                        {physicsConfig.springStiffness.toFixed(1)} k
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={20}
                      step={0.5}
                      value={physicsConfig.springStiffness}
                      onChange={(e) =>
                        setPhysicsConfig((prev) => ({
                          ...prev,
                          springStiffness: Number(e.target.value)
                        }))
                      }
                      className="w-full"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Wall Bounce Restitution</span>
                      <span className="font-mono-tabular">
                        {Math.round(physicsConfig.wallBounce * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={physicsConfig.wallBounce}
                      onChange={(e) =>
                        setPhysicsConfig((prev) => ({
                          ...prev,
                          wallBounce: Number(e.target.value)
                        }))
                      }
                      className="w-full"
                    />
                  </div>

                  <label className="flex items-center justify-between pt-1 cursor-pointer">
                    <span>AABB Tile-to-Tile Collisions</span>
                    <input
                      type="checkbox"
                      checked={physicsConfig.enableCollisions}
                      onChange={(e) =>
                        setPhysicsConfig((prev) => ({
                          ...prev,
                          enableCollisions: e.target.checked
                        }))
                      }
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={triggerImpulseBurst}
                      className="px-3 py-2 text-xs font-semibold border cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: activeTheme.tokens.accent,
                        color: activeTheme.tokens.accentFg,
                        borderColor: activeTheme.tokens.accent
                      }}
                    >
                      Impulse Burst
                    </button>
                    <button
                      type="button"
                      onClick={resetElementsToAnchors}
                      className="px-3 py-2 text-xs font-semibold border cursor-pointer whitespace-nowrap flex items-center justify-center gap-1"
                      style={{
                        backgroundColor: activeTheme.tokens.tile,
                        color: activeTheme.tokens.text,
                        borderColor: activeTheme.tokens.border
                      }}
                    >
                      <RefreshCw className="w-3 h-3" /> Reset Layout
                    </button>
                  </div>
                </div>
              </section>
            </div>

            {/* Center Column: Interactive Multi-Layer Physics Viewport (6 cols) */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              <section
                className="border flex flex-col"
                style={{
                  backgroundColor: activeTheme.tokens.surface,
                  borderColor: activeTheme.tokens.border
                }}
              >
                <div
                  className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2"
                  style={{ borderColor: activeTheme.tokens.border }}
                >
                  <div>
                    <h2 className="text-sm font-bold">
                      Interactive Layer &amp; Physics Stage
                    </h2>
                    <p className="text-xs" style={{ color: activeTheme.tokens.muted }}>
                      Drag and throw tiles directly. Every element inherits Material You tonal tokens from its Category and elevation from its Layer.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSection('themes')}
                      className="px-3 py-1.5 text-xs font-semibold border cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: activeTheme.tokens.accent,
                        color: activeTheme.tokens.accentFg,
                        borderColor: activeTheme.tokens.accent
                      }}
                    >
                      Material You Generator
                    </button>
                    <button
                      type="button"
                      onClick={handleAutoCategorizeAll}
                      className="px-3 py-1.5 text-xs font-semibold border cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: activeTheme.tokens.tile,
                        borderColor: activeTheme.tokens.border
                      }}
                    >
                      Re-Categorize
                    </button>
                  </div>
                </div>

                {/* Live Physics & Layer Stage */}
                <div
                  ref={canvasRef}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerLeave={handleCanvasPointerUp}
                  className="relative w-full h-[460px] overflow-hidden select-none touch-none"
                  style={{
                    backgroundColor: activeTheme.categoryMap.CanvasShell.bg,
                    borderBottom: `1px solid ${activeTheme.tokens.border}`
                  }}
                >
                  {elements.map((el) => {
                    const layer = layers.find((l) => l.id === el.layerId);
                    if (!layer || !layer.visible) return null;
                    if (soloLayerId && soloLayerId !== layer.id) return null;

                    const catColors = activeTheme.categoryMap[el.category];
                    const isSelected = el.id === selectedElementId;
                    const boundTableObj = tables.find((t) => t.name === el.boundTable);

                    return (
                      <div
                        key={el.id}
                        onPointerDown={(e) => handleElementPointerDown(e, el)}
                        className="absolute p-3 border flex flex-col justify-between transition-shadow"
                        style={{
                          transform: `translate3d(${Math.round(el.x)}px, ${Math.round(
                            el.y
                          )}px, 0)`,
                          width: `${el.width}px`,
                          height: `${el.height}px`,
                          zIndex: layer.zIndex,
                          opacity: layer.opacity,
                          backgroundColor: catColors.bg,
                          color: catColors.fg,
                          borderColor: isSelected
                            ? activeTheme.tokens.text
                            : catColors.border,
                          borderWidth: isSelected ? '2px' : '1px',
                          cursor: layer.locked ? 'not-allowed' : 'grab'
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold leading-tight truncate">
                            {el.label}
                          </span>
                          <span className="text-[11px] font-mono-tabular opacity-85 shrink-0">
                            &lt;{el.tag}&gt;
                          </span>
                        </div>

                        <div className="text-[11px] opacity-90 flex flex-col gap-0.5">
                          <div className="truncate">
                            {el.category} · {el.physics}
                          </div>
                          <div className="font-mono-tabular flex items-center justify-between">
                            <span>z:{layer.zIndex}</span>
                            <span>
                              ({Math.round(el.x)}, {Math.round(el.y)})
                            </span>
                          </div>
                          {boundTableObj && (
                            <div className="font-mono-tabular truncate opacity-95">
                              DB: {boundTableObj.name} ({boundTableObj.rows.length} rows)
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Spawn New Categorized Element Bar */}
                <form
                  onSubmit={handleCreateElement}
                  className="p-4 flex flex-wrap items-end gap-3"
                  style={{ backgroundColor: activeTheme.tokens.surface }}
                >
                  <div className="flex-1 min-w-[160px]">
                    <label className="block text-xs font-semibold mb-1">
                      New Element Label
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Billing Alert Tile"
                      value={newElLabel}
                      onChange={(e) => setNewElLabel(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border"
                      style={{
                        backgroundColor: activeTheme.tokens.canvas,
                        color: activeTheme.tokens.text,
                        borderColor: activeTheme.tokens.border
                      }}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">HTML Tag</label>
                    <select
                      value={newElTag}
                      onChange={(e) => setNewElTag(e.target.value)}
                      className="px-3 py-1.5 text-xs border"
                      style={{
                        backgroundColor: activeTheme.tokens.canvas,
                        color: activeTheme.tokens.text,
                        borderColor: activeTheme.tokens.border
                      }}
                    >
                      <option value="button">&lt;button&gt; (ActionTile)</option>
                      <option value="section">&lt;section&gt; (SurfaceContainer)</option>
                      <option value="header">&lt;header&gt; (NavigationBar)</option>
                      <option value="table">&lt;table&gt; (DataGridCell)</option>
                      <option value="aside">&lt;aside&gt; (SemanticNotice)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Physics Mode
                    </label>
                    <select
                      value={newElPhysics}
                      onChange={(e) =>
                        setNewElPhysics(e.target.value as PhysicsBehavior)
                      }
                      className="px-3 py-1.5 text-xs border"
                      style={{
                        backgroundColor: activeTheme.tokens.canvas,
                        color: activeTheme.tokens.text,
                        borderColor: activeTheme.tokens.border
                      }}
                    >
                      <option value="dynamic">Dynamic Rigid-Body</option>
                      <option value="spring">Spring Tethered</option>
                      <option value="static">Static Collider</option>
                      <option value="kinematic">Kinematic Free</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: activeTheme.tokens.accent,
                      color: activeTheme.tokens.accentFg
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add &amp; Categorize
                  </button>
                </form>
              </section>
            </div>

            {/* Right Column: Selected Element Inspector & Theme Category Binding (3 cols) */}
            <div className="lg:col-span-3 flex flex-col gap-6">
              {selectedElement && (
                <section
                  className="p-4 border flex flex-col gap-4"
                  style={{
                    backgroundColor: activeTheme.tokens.surface,
                    borderColor: activeTheme.tokens.border
                  }}
                >
                  <div
                    className="flex items-center justify-between border-b pb-2"
                    style={{ borderColor: activeTheme.tokens.border }}
                  >
                    <h2 className="text-sm font-bold">Element Inspector</h2>
                    <span
                      className="text-xs font-mono-tabular"
                      style={{ color: activeTheme.tokens.muted }}
                    >
                      {selectedElement.id}
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 text-xs">
                    <div>
                      <label className="block font-semibold mb-1">Element Label</label>
                      <input
                        type="text"
                        value={selectedElement.label}
                        onChange={(e) =>
                          setElements((prev) =>
                            prev.map((el) =>
                              el.id === selectedElement.id
                                ? { ...el, label: e.target.value }
                                : el
                            )
                          )
                        }
                        className="w-full px-3 py-1.5 border"
                        style={{
                          backgroundColor: activeTheme.tokens.canvas,
                          color: activeTheme.tokens.text,
                          borderColor: activeTheme.tokens.border
                        }}
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-semibold">Theme Engine Category</label>
                        <button
                          type="button"
                          onClick={() => {
                            const autoCat = autoCategorizeElement({
                              tag: selectedElement.tag,
                              label: selectedElement.label
                            });
                            setElements((prev) =>
                              prev.map((el) =>
                                el.id === selectedElement.id
                                  ? { ...el, category: autoCat }
                                  : el
                              )
                            );
                          }}
                          className="underline cursor-pointer"
                          style={{ color: activeTheme.tokens.accent }}
                        >
                          Auto-Detect
                        </button>
                      </div>
                      <select
                        value={selectedElement.category}
                        onChange={(e) =>
                          setElements((prev) =>
                            prev.map((el) =>
                              el.id === selectedElement.id
                                ? {
                                    ...el,
                                    category: e.target.value as ElementCategory
                                  }
                                : el
                            )
                          )
                        }
                        className="w-full px-3 py-1.5 border"
                        style={{
                          backgroundColor: activeTheme.tokens.canvas,
                          color: activeTheme.tokens.text,
                          borderColor: activeTheme.tokens.border
                        }}
                      >
                        {ELEMENT_CATEGORIES.map((c) => (
                          <option key={c.category} value={c.category}>
                            {c.label} ({c.category})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">
                        Assigned Layer Plane
                      </label>
                      <select
                        value={selectedElement.layerId}
                        onChange={(e) =>
                          setElements((prev) =>
                            prev.map((el) =>
                              el.id === selectedElement.id
                                ? { ...el, layerId: e.target.value }
                                : el
                            )
                          )
                        }
                        className="w-full px-3 py-1.5 border"
                        style={{
                          backgroundColor: activeTheme.tokens.canvas,
                          color: activeTheme.tokens.text,
                          borderColor: activeTheme.tokens.border
                        }}
                      >
                        {sortedLayers.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name} (z:{l.zIndex})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">
                        Physics Behavior
                      </label>
                      <select
                        value={selectedElement.physics}
                        onChange={(e) =>
                          setElements((prev) =>
                            prev.map((el) =>
                              el.id === selectedElement.id
                                ? {
                                    ...el,
                                    physics: e.target.value as PhysicsBehavior
                                  }
                                : el
                            )
                          )
                        }
                        className="w-full px-3 py-1.5 border"
                        style={{
                          backgroundColor: activeTheme.tokens.canvas,
                          color: activeTheme.tokens.text,
                          borderColor: activeTheme.tokens.border
                        }}
                      >
                        <option value="dynamic">Dynamic (Gravity + Collisions)</option>
                        <option value="spring">Spring (Tethered to Anchor)</option>
                        <option value="static">Static (Immovable Obstacle)</option>
                        <option value="kinematic">Kinematic (Manual Drag Only)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">
                        Bound Local Database Table
                      </label>
                      <select
                        value={selectedElement.boundTable || ''}
                        onChange={(e) =>
                          setElements((prev) =>
                            prev.map((el) =>
                              el.id === selectedElement.id
                                ? { ...el, boundTable: e.target.value || undefined }
                                : el
                            )
                          )
                        }
                        className="w-full px-3 py-1.5 border"
                        style={{
                          backgroundColor: activeTheme.tokens.canvas,
                          color: activeTheme.tokens.text,
                          borderColor: activeTheme.tokens.border
                        }}
                      >
                        <option value="">None (Unbound UI Node)</option>
                        {tables.map((t) => (
                          <option key={t.name} value={t.name}>
                            {t.name} ({t.rows.length} rows)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div
                      className="p-2.5 border font-mono-tabular flex flex-col gap-1"
                      style={{
                        backgroundColor: activeTheme.tokens.tile,
                        borderColor: activeTheme.tokens.border
                      }}
                    >
                      <div className="flex justify-between">
                        <span>Position:</span>
                        <span>
                          X: {Math.round(selectedElement.x)}px · Y:{' '}
                          {Math.round(selectedElement.y)}px
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Velocity:</span>
                        <span>
                          vX: {Math.round(selectedElement.vx)} · vY:{' '}
                          {Math.round(selectedElement.vy)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Restitution:</span>
                        <span>{selectedElement.restitution}</span>
                      </div>
                    </div>

                    {elements.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const filtered = elements.filter(
                            (el) => el.id !== selectedElement.id
                          );
                          setElements(filtered);
                          if (filtered[0]) setSelectedElementId(filtered[0].id);
                        }}
                        className="px-3 py-2 text-xs font-semibold border flex items-center justify-center gap-1.5 cursor-pointer"
                        style={{
                          backgroundColor: activeTheme.tokens.danger,
                          color: '#ffffff',
                          borderColor: activeTheme.tokens.danger
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove Element
                      </button>
                    )}
                  </div>
                </section>
              )}

              {/* Quick Categorized Element Roster */}
              <section
                className="p-4 border"
                style={{
                  backgroundColor: activeTheme.tokens.surface,
                  borderColor: activeTheme.tokens.border
                }}
              >
                <h3 className="text-xs font-bold mb-2">Categorized Element Graph</h3>
                <div className="flex flex-col gap-1.5 max-h-[210px] overflow-y-auto">
                  {elements.map((el) => {
                    const active = el.id === selectedElementId;
                    const catColor = activeTheme.categoryMap[el.category];
                    return (
                      <button
                        key={el.id}
                        type="button"
                        onClick={() => setSelectedElementId(el.id)}
                        className="p-2 border text-left flex items-center justify-between gap-2 cursor-pointer"
                        style={{
                          backgroundColor: active
                            ? activeTheme.tokens.tile
                            : activeTheme.tokens.canvas,
                          borderColor: active
                            ? activeTheme.tokens.accent
                            : activeTheme.tokens.border
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 shrink-0 border"
                            style={{
                              backgroundColor: catColor.bg,
                              borderColor: catColor.border
                            }}
                          />
                          <span className="text-xs font-semibold truncate">
                            {el.label}
                          </span>
                        </div>
                        <span
                          className="text-[11px] font-mono-tabular shrink-0"
                          style={{ color: activeTheme.tokens.muted }}
                        >
                          {el.category}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* Section 2: Material You (HCT Tonal Palette) Dual Light & Dark Metro Theme Generator */}
        {activeSection === 'themes' && (
          <div className="flex flex-col gap-6">
            {/* Material You HCT Studio */}
            <section
              className="p-6 border"
              style={{
                backgroundColor: activeTheme.tokens.surface,
                borderColor: activeTheme.tokens.border
              }}
            >
              <div
                className="flex flex-wrap items-start justify-between gap-4 pb-5 mb-6 border-b"
                style={{ borderColor: activeTheme.tokens.border }}
              >
                <div>
                  <h1 className="text-xl font-bold flex items-center gap-2">
                    <Palette className="w-5 h-5" />
                    Material You Dynamic Tonal Theme Generator (CAM16 + CIE-Lab HCT)
                  </h1>
                  <p
                    className="text-sm mt-1"
                    style={{ color: activeTheme.tokens.muted }}
                  >
                    Replaces raw complementary hue clashing with Google Material You perceptual HCT tonal palettes (a1 Primary, a2 Secondary, a3 Tertiary, n1 Neutral, n2 Neutral Variant) mapped to flat Windows 8 Metro surfaces.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleRandomizeMaterialSeed}
                    className="px-3.5 py-2 text-xs font-semibold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: activeTheme.tokens.tile,
                      color: activeTheme.tokens.text,
                      borderColor: activeTheme.tokens.border
                    }}
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    Randomize Source Seed
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSavePairedThemes()}
                    className="px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: activeTheme.tokens.accent,
                      color: activeTheme.tokens.accentFg
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Save Paired Light &amp; Dark Themes
                  </button>
                </div>
              </div>

              {/* Generator Controls Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
                {/* Col 1: Source Seed Color & HCT Coordinates (4 cols) */}
                <div
                  className="lg:col-span-4 p-4 border flex flex-col gap-4"
                  style={{
                    backgroundColor: activeTheme.tokens.canvas,
                    borderColor: activeTheme.tokens.border
                  }}
                >
                  <div>
                    <label className="block text-xs font-bold mb-1">
                      01. Theme Family Base Name
                    </label>
                    <input
                      type="text"
                      value={genBaseName}
                      onChange={(e) => setGenBaseName(e.target.value)}
                      placeholder="e.g. Material Metro"
                      className="w-full px-3 py-2 text-xs border font-semibold"
                      style={{
                        backgroundColor: activeTheme.tokens.surface,
                        color: activeTheme.tokens.text,
                        borderColor: activeTheme.tokens.border
                      }}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold">
                        02. Source Seed Color
                      </label>
                      <span
                        className="text-[11px] font-mono-tabular"
                        style={{ color: activeTheme.tokens.muted }}
                      >
                        H:{generatedPair.sourceHct.h}° · C:{generatedPair.sourceHct.c} · T:{generatedPair.sourceHct.t}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={
                          /^#[0-9A-Fa-f]{6}$/.test(genSeedHex)
                            ? genSeedHex
                            : '#0078D7'
                        }
                        onChange={(e) => setGenSeedHex(e.target.value.toUpperCase())}
                        className="w-10 h-9 border cursor-pointer p-0"
                        style={{
                          backgroundColor: activeTheme.tokens.surface,
                          borderColor: activeTheme.tokens.border
                        }}
                      />
                      <input
                        type="text"
                        value={genSeedHex}
                        onChange={(e) => setGenSeedHex(e.target.value.toUpperCase())}
                        maxLength={7}
                        className="flex-1 px-3 py-2 text-xs border font-mono-tabular"
                        style={{
                          backgroundColor: activeTheme.tokens.surface,
                          color: activeTheme.tokens.text,
                          borderColor: activeTheme.tokens.border
                        }}
                      />
                    </div>
                  </div>

                  {/* Curated Seeds */}
                  <div>
                    <span
                      className="block text-xs font-semibold mb-1.5"
                      style={{ color: activeTheme.tokens.muted }}
                    >
                      Curated Material &amp; Metro Source Seeds
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {CURATED_METRO_SEEDS.map((seed) => {
                        const isCurrent =
                          genSeedHex.toUpperCase() === seed.hex.toUpperCase();
                        return (
                          <button
                            key={seed.hex}
                            type="button"
                            onClick={() => setGenSeedHex(seed.hex)}
                            className="p-1.5 border text-left flex items-center gap-1.5 cursor-pointer"
                            style={{
                              backgroundColor: activeTheme.tokens.surface,
                              borderColor: isCurrent
                                ? activeTheme.tokens.text
                                : activeTheme.tokens.border,
                              borderWidth: isCurrent ? '2px' : '1px'
                            }}
                          >
                            <span
                              className="w-3.5 h-3.5 shrink-0 border"
                              style={{
                                backgroundColor: seed.hex,
                                borderColor: activeTheme.tokens.border
                              }}
                            />
                            <span className="text-[11px] font-mono-tabular truncate">
                              {seed.hex}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Col 2: Material You Dynamic Scheme Variant Selector (5 cols) */}
                <div
                  className="lg:col-span-5 p-4 border flex flex-col justify-between gap-4"
                  style={{
                    backgroundColor: activeTheme.tokens.canvas,
                    borderColor: activeTheme.tokens.border
                  }}
                >
                  <div>
                    <label className="block text-xs font-bold mb-2">
                      03. Material You Dynamic Scheme Variant
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {MATERIAL_SCHEME_VARIANTS.map((variant) => {
                        const selected = genSchemeVariant === variant.id;
                        return (
                          <button
                            key={variant.id}
                            type="button"
                            onClick={() => setGenSchemeVariant(variant.id)}
                            className="p-2.5 border text-left flex flex-col justify-between gap-1 cursor-pointer"
                            style={{
                              backgroundColor: selected
                                ? activeTheme.tokens.accent
                                : activeTheme.tokens.surface,
                              color: selected
                                ? activeTheme.tokens.accentFg
                                : activeTheme.tokens.text,
                              borderColor: selected
                                ? activeTheme.tokens.accent
                                : activeTheme.tokens.border
                            }}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold">
                                {variant.label}
                              </span>
                            </div>
                            <span className="text-[11px] font-mono-tabular opacity-90">
                              {variant.chromaSpec}
                            </span>
                            <span className="text-[11px] opacity-85 leading-snug">
                              {variant.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Col 3: Material 3 Tonal Contrast Level (3 cols) */}
                <div
                  className="lg:col-span-3 p-4 border flex flex-col justify-between gap-4"
                  style={{
                    backgroundColor: activeTheme.tokens.canvas,
                    borderColor: activeTheme.tokens.border
                  }}
                >
                  <div className="flex flex-col gap-2">
                    <label className="block text-xs font-bold mb-1">
                      04. Material 3 Tonal Contrast Polarity
                    </label>
                    {MATERIAL_CONTRAST_LEVELS.map((lvl) => {
                      const selected = genContrastLevel === lvl.id;
                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => setGenContrastLevel(lvl.id)}
                          className="p-2.5 border text-left cursor-pointer"
                          style={{
                            backgroundColor: selected
                              ? activeTheme.tokens.accent
                              : activeTheme.tokens.surface,
                            color: selected
                              ? activeTheme.tokens.accentFg
                              : activeTheme.tokens.text,
                            borderColor: selected
                              ? activeTheme.tokens.accent
                              : activeTheme.tokens.border
                          }}
                        >
                          <div className="text-xs font-bold">{lvl.label}</div>
                          <div className="text-[11px] opacity-85 mt-0.5">
                            {lvl.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div
                    className="p-3 border text-xs"
                    style={{
                      backgroundColor: activeTheme.tokens.surface,
                      borderColor: activeTheme.tokens.border
                    }}
                  >
                    <div className="font-bold mb-1">Material HCT Engine Status</div>
                    <div
                      className="text-[11px]"
                      style={{ color: activeTheme.tokens.muted }}
                    >
                      {generatorStatus}
                    </div>
                  </div>
                </div>
              </div>

              {/* 5 Official Material You Tonal Palettes (a1, a2, a3, n1, n2) */}
              <div
                className="mb-6 p-4 border"
                style={{
                  backgroundColor: activeTheme.tokens.canvas,
                  borderColor: activeTheme.tokens.border
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold">
                    Derived Material You HCT Tonal Palettes (Tone 10 to Tone 99)
                  </span>
                  <span
                    className="text-xs font-mono-tabular"
                    style={{ color: activeTheme.tokens.muted }}
                  >
                    Source HCT({generatedPair.sourceHct.h}°, {generatedPair.sourceHct.c}, {generatedPair.sourceHct.t})
                  </span>
                </div>

                <div className="flex flex-col gap-2.5">
                  {generatedPair.tonalRamps.map((ramp) => (
                    <div
                      key={ramp.id}
                      className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center"
                    >
                      <div className="md:col-span-3 flex items-center justify-between pr-2">
                        <span className="text-xs font-semibold">{ramp.label}</span>
                        <span
                          className="text-xs font-mono-tabular"
                          style={{ color: activeTheme.tokens.muted }}
                        >
                          {ramp.roleCode}
                        </span>
                      </div>
                      <div className="md:col-span-9 grid grid-cols-11 gap-1">
                        {ramp.tones.map((step) => (
                          <div
                            key={step.tone}
                            className="p-1.5 border flex flex-col justify-between h-12"
                            style={{
                              backgroundColor: step.hex,
                              color: step.tone >= 60 ? '#0A0A0A' : '#FFFFFF',
                              borderColor: activeTheme.tokens.border
                            }}
                          >
                            <span className="text-[10px] font-mono-tabular font-bold leading-none">
                              T{step.tone}
                            </span>
                            <span className="text-[9px] font-mono-tabular leading-none truncate">
                              {step.hex}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Simultaneous Paired Light & Dark Preview Matrix */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {[
                  { variant: generatedPair.light, isDark: false },
                  { variant: generatedPair.dark, isDark: true }
                ].map(({ variant, isDark }) => {
                  const isCurrentlyActive = activeTheme.id === variant.id;
                  return (
                    <div
                      key={variant.id}
                      className="border p-5 flex flex-col gap-4"
                      style={{
                        backgroundColor: variant.tokens.canvas,
                        color: variant.tokens.text,
                        borderColor: isCurrentlyActive
                          ? variant.tokens.accent
                          : variant.tokens.border,
                        borderWidth: isCurrentlyActive ? '2px' : '1px'
                      }}
                    >
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b"
                        style={{ borderColor: variant.tokens.border }}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            {isDark ? (
                              <Moon className="w-4 h-4" />
                            ) : (
                              <Sun className="w-4 h-4" />
                            )}
                            <h3 className="text-base font-bold">{variant.name}</h3>
                          </div>
                          <p
                            className="text-xs mt-0.5 font-mono-tabular"
                            style={{ color: variant.tokens.muted }}
                          >
                            Mode: {variant.mode.toUpperCase()} · Scheme: {genSchemeVariant} · Contrast: {genContrastLevel}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTheme(variant);
                              setGeneratorStatus(
                                `Live previewing ${variant.name} across all workspace engines`
                              );
                            }}
                            className="px-3 py-1.5 text-xs font-bold border cursor-pointer whitespace-nowrap"
                            style={{
                              backgroundColor: variant.tokens.surface,
                              color: variant.tokens.text,
                              borderColor: variant.tokens.border
                            }}
                          >
                            {isCurrentlyActive
                              ? 'Active on Workspace'
                              : `Preview ${isDark ? 'Dark' : 'Light'} Live`}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleSavePairedThemes(isDark ? 'dark' : 'light')
                            }
                            className="px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                            style={{
                              backgroundColor: variant.tokens.accent,
                              color: variant.tokens.accentFg
                            }}
                          >
                            Save &amp; Apply {isDark ? 'Dark' : 'Light'}
                          </button>
                        </div>
                      </div>

                      {/* Live Mini Metro UI Preview & 6-Category Material Role Table */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {ELEMENT_CATEGORIES.map((rule) => {
                          const catColors = variant.categoryMap[rule.category];
                          const audit = generatedPair.contrastReport[rule.category];
                          const ratio = isDark ? audit.darkRatio : audit.lightRatio;
                          const tierLabel =
                            ratio >= 7.0 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'TONAL';

                          return (
                            <div
                              key={rule.category}
                              className="p-3 border flex flex-col justify-between gap-2"
                              style={{
                                backgroundColor: catColors.bg,
                                color: catColors.fg,
                                borderColor: catColors.border
                              }}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-xs font-bold">
                                    {rule.label}
                                  </div>
                                  <div className="text-[10px] opacity-80">
                                    {rule.materialRole}
                                  </div>
                                </div>
                                <span className="text-[11px] font-mono-tabular font-semibold shrink-0">
                                  {ratio}:1 · {tierLabel}
                                </span>
                              </div>
                              <div className="text-[11px] font-mono-tabular opacity-90 flex items-center justify-between">
                                <span>BG {catColors.bg}</span>
                                <span>FG {catColors.fg}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Standard W3C CSS Custom Properties Output */}
              <div
                className="mt-6 p-4 border"
                style={{
                  backgroundColor: activeTheme.tokens.canvas,
                  borderColor: activeTheme.tokens.border
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold">
                    Material You Tonal CSS Custom Properties (:root Light + .dark Mode Pair)
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPairedCss}
                    className="px-3 py-1 text-xs font-semibold border flex items-center gap-1.5 cursor-pointer"
                    style={{
                      backgroundColor: activeTheme.tokens.surface,
                      color: activeTheme.tokens.text,
                      borderColor: activeTheme.tokens.border
                    }}
                  >
                    {copiedCss ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copied CSS Variables
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy Dual-Mode CSS
                      </>
                    )}
                  </button>
                </div>
                <pre
                  className="p-3 text-xs font-mono-tabular overflow-x-auto border max-h-[180px]"
                  style={{
                    backgroundColor: activeTheme.tokens.surface,
                    borderColor: activeTheme.tokens.border
                  }}
                >
                  {formatPairedCssVariables(generatedPair)}
                </pre>
              </div>
            </section>

            {/* Saved & Built-In Metro Themes Library + Category Mapping Matrix */}
            <section
              className="p-6 border"
              style={{
                backgroundColor: activeTheme.tokens.surface,
                borderColor: activeTheme.tokens.border
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="text-base font-bold">
                    Registered Engine Themes ({allThemes.length} Total · {customThemes.length} Generated)
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: activeTheme.tokens.muted }}>
                    Click any preset or Material You generated theme below to switch the entire application and physics stage on the fly.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 mb-8">
                {allThemes.map((theme) => {
                  const active = theme.id === activeTheme.id;
                  return (
                    <div
                      key={theme.id}
                      onClick={() => setActiveTheme(theme)}
                      className="p-4 border text-left flex flex-col justify-between gap-4 cursor-pointer"
                      style={{
                        backgroundColor: theme.tokens.surface,
                        color: theme.tokens.text,
                        borderColor: active
                          ? theme.tokens.accent
                          : theme.tokens.border,
                        borderWidth: active ? '2px' : '1px'
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold">{theme.name}</div>
                          <div
                            className="text-xs mt-0.5"
                            style={{ color: theme.tokens.muted }}
                          >
                            Mode: {theme.mode} · {theme.schemeVariant || 'Metro Preset'}
                          </div>
                        </div>
                        {theme.isCustom && (
                          <button
                            type="button"
                            title="Delete Custom Theme"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCustomTheme(theme.id);
                            }}
                            className="p-1 border cursor-pointer"
                            style={{
                              backgroundColor: theme.tokens.tile,
                              borderColor: theme.tokens.border
                            }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        <span
                          className="h-5 border"
                          style={{
                            backgroundColor: theme.tokens.canvas,
                            borderColor: theme.tokens.border
                          }}
                        />
                        <span
                          className="h-5 border"
                          style={{
                            backgroundColor: theme.tokens.accent,
                            borderColor: theme.tokens.border
                          }}
                        />
                        <span
                          className="h-5 border"
                          style={{
                            backgroundColor: theme.tokens.secondary,
                            borderColor: theme.tokens.border
                          }}
                        />
                        <span
                          className="h-5 border"
                          style={{
                            backgroundColor: theme.tokens.tile,
                            borderColor: theme.tokens.border
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Category Group Classification Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr
                      className="border-b"
                      style={{
                        backgroundColor: activeTheme.tokens.tile,
                        borderColor: activeTheme.tokens.border
                      }}
                    >
                      <th className="py-3 px-4 font-bold">Semantic Category Group</th>
                      <th className="py-3 px-4 font-bold">Material You Tonal Role</th>
                      <th className="py-3 px-4 font-bold">Default Layer Plane</th>
                      <th className="py-3 px-4 font-bold">Active Theme Token Pair</th>
                      <th className="py-3 px-4 font-bold text-right">Bound Elements</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ELEMENT_CATEGORIES.map((rule) => {
                      const catStyle = activeTheme.categoryMap[rule.category];
                      const matchedElements = elements.filter(
                        (el) => el.category === rule.category
                      );
                      return (
                        <tr
                          key={rule.category}
                          className="border-b"
                          style={{ borderColor: activeTheme.tokens.border }}
                        >
                          <td className="py-3 px-4 font-bold">{rule.label}</td>
                          <td
                            className="py-3 px-4"
                            style={{ color: activeTheme.tokens.muted }}
                          >
                            {rule.materialRole}
                          </td>
                          <td className="py-3 px-4 font-mono-tabular">
                            {rule.defaultLayerId}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className="inline-block px-3 py-1 font-mono-tabular border"
                              style={{
                                backgroundColor: catStyle.bg,
                                color: catStyle.fg,
                                borderColor: catStyle.border
                              }}
                            >
                              {catStyle.bg} / {catStyle.fg}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono-tabular font-semibold">
                            {matchedElements.length}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* Section 3: Local Database Engine for Local Web Apps */}
        {activeSection === 'database' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar: Local Tables & New Table Creator (4 cols) */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <section
                className="p-4 border"
                style={{
                  backgroundColor: activeTheme.tokens.surface,
                  borderColor: activeTheme.tokens.border
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-bold flex items-center gap-2">
                    <Database className="w-4 h-4" />
                    Local Database Tables
                  </h2>
                  <span
                    className="text-xs font-mono-tabular"
                    style={{ color: activeTheme.tokens.muted }}
                  >
                    {tables.length} tables
                  </span>
                </div>
                <p className="text-xs mb-4" style={{ color: activeTheme.tokens.muted }}>
                  {dbSyncNotice}
                </p>

                <div className="flex flex-col gap-2 mb-6">
                  {tables.map((t) => {
                    const selected = t.name === activeTable?.name;
                    return (
                      <button
                        key={t.name}
                        type="button"
                        onClick={() => {
                          setActiveTableName(t.name);
                          setSqlInput(`SELECT * FROM ${t.name}`);
                          setQueryOutput(null);
                        }}
                        className="p-3 border text-left flex items-center justify-between cursor-pointer"
                        style={{
                          backgroundColor: selected
                            ? activeTheme.tokens.accent
                            : activeTheme.tokens.tile,
                          color: selected
                            ? activeTheme.tokens.accentFg
                            : activeTheme.tokens.text,
                          borderColor: selected
                            ? activeTheme.tokens.accent
                            : activeTheme.tokens.border
                        }}
                      >
                        <div>
                          <div className="text-xs font-bold font-mono-tabular">
                            {t.name}
                          </div>
                          <div className="text-[11px] opacity-85">
                            PK: {t.primaryKey} · {t.columns.length} cols
                          </div>
                        </div>
                        <span className="text-xs font-mono-tabular font-bold">
                          {t.rows.length} rows
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Create New Local Table Form */}
                <form
                  onSubmit={handleCreateTable}
                  className="flex flex-col gap-3 pt-3 border-t"
                  style={{ borderColor: activeTheme.tokens.border }}
                >
                  <h3 className="text-xs font-bold">Create New Local Table</h3>
                  <div>
                    <label className="block text-xs mb-1">Table Name</label>
                    <input
                      type="text"
                      placeholder="e.g. feature_flags"
                      value={newTableName}
                      onChange={(e) => setNewTableName(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border font-mono-tabular"
                      style={{
                        backgroundColor: activeTheme.tokens.canvas,
                        color: activeTheme.tokens.text,
                        borderColor: activeTheme.tokens.border
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs mb-1">
                      Columns (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={newTableCols}
                      onChange={(e) => setNewTableCols(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border font-mono-tabular"
                      style={{
                        backgroundColor: activeTheme.tokens.canvas,
                        color: activeTheme.tokens.text,
                        borderColor: activeTheme.tokens.border
                      }}
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: activeTheme.tokens.accent,
                      color: activeTheme.tokens.accentFg
                    }}
                  >
                    Create Table in Local DB
                  </button>
                </form>
              </section>
            </div>

            {/* Right Area: SQL Query Runner + Table Data Grid + Row Inserter (8 cols) */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              {/* Interactive Local SQL Query Runner */}
              <section
                className="p-4 border"
                style={{
                  backgroundColor: activeTheme.tokens.surface,
                  borderColor: activeTheme.tokens.border
                }}
              >
                <h2 className="text-sm font-bold mb-2">Local SQL Query Console</h2>
                <form onSubmit={handleRunSql} className="flex gap-2">
                  <input
                    type="text"
                    value={sqlInput}
                    onChange={(e) => setSqlInput(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs border font-mono-tabular"
                    style={{
                      backgroundColor: activeTheme.tokens.canvas,
                      color: activeTheme.tokens.text,
                      borderColor: activeTheme.tokens.border
                    }}
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: activeTheme.tokens.accent,
                      color: activeTheme.tokens.accentFg
                    }}
                  >
                    <Search className="w-3.5 h-3.5" />
                    Execute Query
                  </button>
                  {queryOutput && (
                    <button
                      type="button"
                      onClick={() => setQueryOutput(null)}
                      className="px-3 py-2 text-xs border cursor-pointer"
                      style={{
                        backgroundColor: activeTheme.tokens.tile,
                        borderColor: activeTheme.tokens.border
                      }}
                    >
                      Reset Filter
                    </button>
                  )}
                </form>
                {queryOutput?.error && (
                  <p
                    className="text-xs mt-2 font-semibold"
                    style={{ color: activeTheme.tokens.danger }}
                  >
                    {queryOutput.error}
                  </p>
                )}
              </section>

              {/* Active Table Grid & Record Editor */}
              {activeTable && (
                <section
                  className="p-4 border"
                  style={{
                    backgroundColor: activeTheme.tokens.surface,
                    borderColor: activeTheme.tokens.border
                  }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm font-bold font-mono-tabular">
                        Table: {activeTable.name}
                      </h3>
                      <p
                        className="text-xs"
                        style={{ color: activeTheme.tokens.muted }}
                      >
                        Showing{' '}
                        {
                          (queryOutput ? queryOutput.rows : activeTable.rows)
                            .length
                        }{' '}
                        records · Persisted in IndexedDB &amp;
                        data/local-engine-db.json
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto mb-6">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr
                          className="border-b"
                          style={{
                            backgroundColor: activeTheme.tokens.tile,
                            borderColor: activeTheme.tokens.border
                          }}
                        >
                          {activeTable.columns.map((col) => (
                            <th
                              key={col.name}
                              className="py-2.5 px-3 font-bold font-mono-tabular"
                            >
                              {col.name} ({col.type})
                            </th>
                          ))}
                          <th className="py-2.5 px-3 font-bold text-right">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {(queryOutput ? queryOutput.rows : activeTable.rows).map(
                          (row, rIdx) => (
                            <tr
                              key={rIdx}
                              className="border-b"
                              style={{ borderColor: activeTheme.tokens.border }}
                            >
                              {activeTable.columns.map((col) => (
                                <td
                                  key={col.name}
                                  className="py-2.5 px-3 font-mono-tabular"
                                >
                                  {String(row[col.name] ?? '')}
                                </td>
                              ))}
                              <td className="py-2.5 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRow(rIdx)}
                                  className="px-2 py-1 text-xs border cursor-pointer"
                                  style={{
                                    backgroundColor: activeTheme.tokens.tile,
                                    borderColor: activeTheme.tokens.border
                                  }}
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          )
                        )}
                        {(queryOutput ? queryOutput.rows : activeTable.rows)
                          .length === 0 && (
                          <tr>
                            <td
                              colSpan={activeTable.columns.length + 1}
                              className="py-6 text-center"
                              style={{ color: activeTheme.tokens.muted }}
                            >
                              No rows matched in table "{activeTable.name}".
                              Insert a record below.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Insert Row Form */}
                  <form
                    onSubmit={handleInsertRow}
                    className="p-3 border flex flex-wrap items-end gap-3"
                    style={{
                      backgroundColor: activeTheme.tokens.tile,
                      borderColor: activeTheme.tokens.border
                    }}
                  >
                    {activeTable.columns.map((col) => (
                      <div key={col.name} className="flex-1 min-w-[130px]">
                        <label className="block text-xs font-mono-tabular font-semibold mb-1">
                          {col.name}
                        </label>
                        <input
                          type="text"
                          placeholder={col.type}
                          value={newRowDraft[col.name] || ''}
                          onChange={(e) =>
                            setNewRowDraft((prev) => ({
                              ...prev,
                              [col.name]: e.target.value
                            }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs border font-mono-tabular"
                          style={{
                            backgroundColor: activeTheme.tokens.surface,
                            color: activeTheme.tokens.text,
                            borderColor: activeTheme.tokens.border
                          }}
                        />
                      </div>
                    ))}
                    <button
                      type="submit"
                      className="px-4 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: activeTheme.tokens.accent,
                        color: activeTheme.tokens.accentFg
                      }}
                    >
                      Insert Row
                    </button>
                  </form>
                </section>
              )}
            </div>
          </div>
        )}

        {/* Section 4: Small-Team Streamlined Deployment Pipeline */}
        {activeSection === 'deploy' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Form: Trigger Release Snapshot (5 cols) */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <section
                className="p-6 border"
                style={{
                  backgroundColor: activeTheme.tokens.surface,
                  borderColor: activeTheme.tokens.border
                }}
              >
                <h1 className="text-lg font-bold flex items-center gap-2 mb-1">
                  <Rocket className="w-5 h-5" />
                  Streamlined Team Deployment
                </h1>
                <p className="text-xs mb-5" style={{ color: activeTheme.tokens.muted }}>
                  Package your Material You HCT tonal palettes, Metro category rules, layer stack, 2D physics parameters, and local database schema into an immutable release snapshot.
                </p>

                <form
                  onSubmit={handleTriggerDeploy}
                  className="flex flex-col gap-4 text-xs"
                >
                  <div>
                    <label className="block font-semibold mb-1">
                      Target Environment
                    </label>
                    <select
                      value={deployEnv}
                      onChange={(e) =>
                        setDeployEnv(
                          e.target.value as 'local' | 'staging' | 'production'
                        )
                      }
                      className="w-full px-3 py-2 border"
                      style={{
                        backgroundColor: activeTheme.tokens.canvas,
                        color: activeTheme.tokens.text,
                        borderColor: activeTheme.tokens.border
                      }}
                    >
                      <option value="local">
                        Local Dev Workstation (IndexedDB + JSON-FS)
                      </option>
                      <option value="staging">
                        Small Team Staging (SQLite WAL Replica)
                      </option>
                      <option value="production">
                        Production Node Container (Zero-Dependency)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">
                      Release Version Tag
                    </label>
                    <input
                      type="text"
                      value={deployVersion}
                      onChange={(e) => setDeployVersion(e.target.value)}
                      className="w-full px-3 py-2 border font-mono-tabular"
                      style={{
                        backgroundColor: activeTheme.tokens.canvas,
                        color: activeTheme.tokens.text,
                        borderColor: activeTheme.tokens.border
                      }}
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">
                      Release Changelog Note
                    </label>
                    <input
                      type="text"
                      value={deployNote}
                      onChange={(e) => setDeployNote(e.target.value)}
                      className="w-full px-3 py-2 border"
                      style={{
                        backgroundColor: activeTheme.tokens.canvas,
                        color: activeTheme.tokens.text,
                        borderColor: activeTheme.tokens.border
                      }}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isDeploying}
                    className="px-4 py-2.5 text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor: activeTheme.tokens.accent,
                      color: activeTheme.tokens.accentFg
                    }}
                  >
                    {isDeploying
                      ? 'Packaging Release...'
                      : 'Deploy Snapshot to Environment'}
                  </button>
                </form>
              </section>
            </div>

            {/* Right Area: Release Ledger & Generated Backend Config Blueprint (7 cols) */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <section
                className="p-6 border"
                style={{
                  backgroundColor: activeTheme.tokens.surface,
                  borderColor: activeTheme.tokens.border
                }}
              >
                <h2 className="text-sm font-bold mb-3">Deployment Release Ledger</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr
                        className="border-b"
                        style={{
                          backgroundColor: activeTheme.tokens.tile,
                          borderColor: activeTheme.tokens.border
                        }}
                      >
                        <th className="py-2.5 px-3 font-bold">Release ID</th>
                        <th className="py-2.5 px-3 font-bold">Environment</th>
                        <th className="py-2.5 px-3 font-bold">Version</th>
                        <th className="py-2.5 px-3 font-bold">Metro Theme</th>
                        <th className="py-2.5 px-3 font-bold">Note</th>
                        <th className="py-2.5 px-3 font-bold text-right">
                          Nodes / Tables
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {releases.map((rel) => (
                        <tr
                          key={rel.id}
                          className="border-b"
                          style={{ borderColor: activeTheme.tokens.border }}
                        >
                          <td className="py-2.5 px-3 font-mono-tabular font-semibold">
                            {rel.id}
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular">
                            {rel.environment}
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular">
                            {rel.version}
                          </td>
                          <td className="py-2.5 px-3">{rel.themeId}</td>
                          <td className="py-2.5 px-3">{rel.note}</td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular">
                            {rel.elementCount} el · {rel.tableCount} tbl
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section
                className="p-6 border"
                style={{
                  backgroundColor: activeTheme.tokens.surface,
                  borderColor: activeTheme.tokens.border
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-bold">
                    Live Engine Manifest (metroforge.config.json)
                  </h2>
                  <button
                    type="button"
                    onClick={handleExportEngineBundle}
                    className="px-3 py-1 text-xs font-semibold border cursor-pointer"
                    style={{
                      backgroundColor: activeTheme.tokens.tile,
                      borderColor: activeTheme.tokens.border
                    }}
                  >
                    Download JSON
                  </button>
                </div>
                <pre
                  className="p-4 text-xs font-mono-tabular overflow-x-auto border max-h-[260px]"
                  style={{
                    backgroundColor: activeTheme.tokens.canvas,
                    borderColor: activeTheme.tokens.border
                  }}
                >
                  {JSON.stringify(
                    {
                      themeId: activeTheme.id,
                      themeMode: activeTheme.mode,
                      registeredCustomThemes: customThemes.map((t) => ({
                        id: t.id,
                        mode: t.mode,
                        schemeVariant: t.schemeVariant,
                        contrastLevel: t.contrastLevel
                      })),
                      layerOrder: sortedLayers.map((l) => ({
                        id: l.id,
                        zIndex: l.zIndex,
                        visible: l.visible
                      })),
                      physics: {
                        gravity: [physicsConfig.gravityX, physicsConfig.gravityY],
                        springStiffness: physicsConfig.springStiffness,
                        collisions: physicsConfig.enableCollisions
                      },
                      localTables: tables.map((t) => ({
                        name: t.name,
                        rowCount: t.rows.length
                      }))
                    },
                    null,
                    2
                  )}
                </pre>
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
