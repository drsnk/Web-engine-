export interface LocalTableColumn {
  name: string;
  type: 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'JSON';
}

export interface LocalTable {
  name: string;
  primaryKey: string;
  columns: LocalTableColumn[];
  rows: Record<string, unknown>[];
}

export interface DeploymentRelease {
  id: string;
  environment: 'local' | 'staging' | 'production';
  version: string;
  note: string;
  themeId: string;
  elementCount: number;
  tableCount: number;
  createdAt: string;
}

const IDB_NAME = 'MetroForgeLocalDB';
const IDB_VERSION = 1;
const STORE_NAME = 'engine_tables';

function openIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'name' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveTablesToIndexedDB(tables: LocalTable[]): Promise<void> {
  try {
    const db = await openIndexedDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    for (const table of tables) {
      store.put(table);
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback if IndexedDB is restricted in strict sandbox
  }
}

export async function loadTablesFromIndexedDB(): Promise<LocalTable[] | null> {
  try {
    const db = await openIndexedDB();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    const result = await new Promise<LocalTable[]>((resolve, reject) => {
      req.onsuccess = () => resolve(req.result as LocalTable[]);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result.length > 0 ? result : null;
  } catch {
    return null;
  }
}

/**
 * Minimal deterministic SQL-like query evaluator over local tables.
 * Supports: SELECT * FROM <table_name> [WHERE <col> = <val> | <col> CONTAINS <val>]
 */
export function executeLocalQuery(
  tables: LocalTable[],
  rawQuery: string
): { table: string; rows: Record<string, unknown>[]; error?: string } {
  const q = rawQuery.trim();
  const match = q.match(/^SELECT\s+\*\s+FROM\s+([a-zA-Z0-9_]+)(?:\s+WHERE\s+(.+))?$/i);
  if (!match) {
    return {
      table: '',
      rows: [],
      error: 'Use syntax: SELECT * FROM <table_name> [WHERE column = value]'
    };
  }

  const tableName = match[1].toLowerCase();
  const whereClause = match[2]?.trim();
  const found = tables.find((t) => t.name.toLowerCase() === tableName);

  if (!found) {
    return {
      table: tableName,
      rows: [],
      error: `Table "${tableName}" not found in local database.`
    };
  }

  if (!whereClause) {
    return { table: found.name, rows: found.rows };
  }

  const eqMatch = whereClause.match(/^([a-zA-Z0-9_]+)\s*(=|CONTAINS)\s*(.+)$/i);
  if (!eqMatch) {
    return {
      table: found.name,
      rows: found.rows,
      error: 'WHERE clause supports: column = value or column CONTAINS text'
    };
  }

  const col = eqMatch[1];
  const op = eqMatch[2].toUpperCase();
  const rawVal = eqMatch[3].trim().replace(/^['"]|['"]$/g, '');

  const filtered = found.rows.filter((r) => {
    const cell = String(r[col] ?? '');
    if (op === 'CONTAINS') {
      return cell.toLowerCase().includes(rawVal.toLowerCase());
    }
    return cell.toLowerCase() === rawVal.toLowerCase();
  });

  return { table: found.name, rows: filtered };
}
