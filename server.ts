import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import pg from 'pg';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3005;

// Increase JSON payload limit to handle documents with potentially large images or items
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Global request logger
app.use((req, res, next) => {
  const logMsg = `[${new Date().toISOString()}] ${req.method} ${req.url} (originalUrl: ${req.originalUrl}) - UA: ${req.headers['user-agent']}\n`;
  try {
    fs.appendFileSync(path.join(process.cwd(), 'express_requests.log'), logMsg);
  } catch (e) {}
  console.log(`[Express API Server] ${req.method} ${req.url} (originalUrl: ${req.originalUrl})`);
  next();
});

// Database connection variables
let dbType: 'mysql' | 'postgres' | 'local' = 'local';
let mysqlPool: mysql.Pool | null = null;
let postgresPool: pg.Pool | null = null;
let connectionError: string | null = null;

// Local fallback database file path
const FALLBACK_DB_PATH = path.join(process.cwd(), 'db_fallback.json');

// Initialize database connection
async function initDatabase() {
  const connectionString = process.env.DATABASE_URL || '';
  const host = process.env.DB_HOST || '';
  const port = parseInt(process.env.DB_PORT || '0', 10);
  const user = process.env.DB_USER || '';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || 'DPSPOS';
  const typeEnv = (process.env.DB_TYPE || '').toLowerCase();

  // Determine DB type based on connection string or explicit env var
  let targetType: 'mysql' | 'postgres' | 'local' = 'local';
  if (connectionString.startsWith('postgres://') || connectionString.startsWith('postgresql://') || typeEnv === 'postgres' || typeEnv === 'postgresql') {
    targetType = 'postgres';
  } else if (connectionString.startsWith('mysql://') || typeEnv === 'mysql' || host) {
    targetType = 'mysql';
  }

  if (targetType === 'postgres') {
    try {
      console.log('Attempting to connect to PostgreSQL database...');
      const config: pg.PoolConfig = connectionString 
        ? { connectionString } 
        : {
            host,
            port: port || 5432,
            user,
            password,
            database,
            ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined
          };
      
      postgresPool = new pg.Pool(config);
      // Test connection
      await postgresPool.query('SELECT 1');
      dbType = 'postgres';
      connectionError = null;
      console.log('Successfully connected to PostgreSQL database!');

      // Create PostgreSQL table
      await postgresPool.query(`
        CREATE TABLE IF NOT EXISTS dps_documents (
          id VARCHAR(100) PRIMARY KEY,
          category VARCHAR(50) NOT NULL,
          document_number VARCHAR(100) NOT NULL,
          po_number VARCHAR(100),
          issue_date VARCHAR(50) NOT NULL,
          due_date VARCHAR(50),
          client_name VARCHAR(255),
          client_phone VARCHAR(100),
          client_address TEXT,
          total_amount DECIMAL(12, 2) DEFAULT 0.00,
          currency VARCHAR(10) DEFAULT '$',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          raw_json_data TEXT NOT NULL,
          CONSTRAINT idx_cat_doc_num UNIQUE (category, document_number)
        );
      `);
      console.log('PostgreSQL table verified or created.');
    } catch (err: any) {
      dbType = 'local';
      connectionError = `PostgreSQL Connection Error: ${err.message}`;
      console.error(connectionError);
    }
  } else if (targetType === 'mysql') {
    try {
      console.log('Attempting to connect to MySQL database...');
      const config: any = connectionString 
        ? connectionString 
        : {
            host,
            port: port || 3306,
            user,
            password,
            database,
            ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
          };
      
      mysqlPool = mysql.createPool(config);
      // Test connection
      const connection = await mysqlPool.getConnection();
      await connection.ping();
      connection.release();
      
      dbType = 'mysql';
      connectionError = null;
      console.log('Successfully connected to MySQL database!');

      // Create MySQL table
      await mysqlPool.query(`
        CREATE TABLE IF NOT EXISTS dps_documents (
          id VARCHAR(100) PRIMARY KEY,
          category VARCHAR(50) NOT NULL,
          document_number VARCHAR(100) NOT NULL,
          po_number VARCHAR(100),
          issue_date VARCHAR(50) NOT NULL,
          due_date VARCHAR(50),
          client_name VARCHAR(255),
          client_phone VARCHAR(100),
          client_address TEXT,
          total_amount DECIMAL(12, 2) DEFAULT 0.00,
          currency VARCHAR(10) DEFAULT '$',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          raw_json_data LONGTEXT NOT NULL,
          UNIQUE KEY idx_cat_doc_num (category, document_number)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);
      console.log('MySQL table verified or created.');
    } catch (err: any) {
      dbType = 'local';
      connectionError = `MySQL Connection Error: ${err.message}`;
      console.error(connectionError);
    }
  } else {
    dbType = 'local';
    connectionError = 'No database configuration provided. Running in local fallback mode.';
    console.log(connectionError);
  }

  // Verify or initialize fallback local storage file
  if (!fs.existsSync(FALLBACK_DB_PATH)) {
    fs.writeFileSync(FALLBACK_DB_PATH, JSON.stringify({
      invoice: [],
      quote: [],
      voucher: [],
      receipt: [],
      pos: [],
      sticker: []
    }, null, 2));
  }
}

// Initialize on start
initDatabase();

// Local JSON File helper functions
function readLocalDb(): any {
  try {
    if (fs.existsSync(FALLBACK_DB_PATH)) {
      const data = fs.readFileSync(FALLBACK_DB_PATH, 'utf8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('Error reading local fallback db', e);
  }
  return { invoice: [], quote: [], voucher: [], receipt: [], pos: [], sticker: [] };
}

function writeLocalDb(data: any) {
  try {
    fs.writeFileSync(FALLBACK_DB_PATH, JSON.stringify(data, null, 2));
  } catch (e) {
    console.error('Error writing local fallback db', e);
  }
}

// API Routes
const apiRouter = express.Router();

// 1. Get database and connection status
apiRouter.get('/status', (req, res) => {
  const host = process.env.DB_HOST || '';
  const database = process.env.DB_NAME || 'DPSPOS';
  const type = process.env.DB_TYPE || 'mysql';
  
  res.json({
    success: true,
    dbType,
    connected: dbType !== 'local',
    connectionError,
    config: dbType !== 'local' ? {
      host,
      database,
      type
    } : null
  });
});

// 2. Get all documents grouped by category
apiRouter.get('/documents', async (req, res) => {
  try {
    if (dbType === 'postgres' && postgresPool) {
      const result = await postgresPool.query('SELECT category, raw_json_data FROM dps_documents ORDER BY created_at DESC');
      const payload: any = { invoice: [], quote: [], voucher: [], receipt: [], pos: [], sticker: [] };
      result.rows.forEach(row => {
        try {
          const doc = JSON.parse(row.raw_json_data);
          if (payload[row.category]) {
            payload[row.category].push(doc);
          }
        } catch (e) {
          // ignore corrupted JSON
        }
      });
      return res.json(payload);
    } else if (dbType === 'mysql' && mysqlPool) {
      const [rows]: any = await mysqlPool.query('SELECT category, raw_json_data FROM dps_documents ORDER BY created_at DESC');
      const payload: any = { invoice: [], quote: [], voucher: [], receipt: [], pos: [], sticker: [] };
      rows.forEach((row: any) => {
        try {
          const doc = JSON.parse(row.raw_json_data);
          if (payload[row.category]) {
            payload[row.category].push(doc);
          }
        } catch (e) {
          // ignore corrupted JSON
        }
      });
      return res.json(payload);
    } else {
      // Local fallback
      return res.json(readLocalDb());
    }
  } catch (err: any) {
    console.error('Error fetching documents', err);
    res.status(500).json({ error: err.message });
  }
});

// 3. Search single document by category and document number
apiRouter.get('/documents/:category/:number', async (req, res) => {
  const { category, number } = req.params;
  try {
    if (dbType === 'postgres' && postgresPool) {
      const result = await postgresPool.query(
        'SELECT raw_json_data FROM dps_documents WHERE category = $1 AND document_number = $2 LIMIT 1',
        [category, number]
      );
      if (result.rows.length > 0) {
        return res.json(JSON.parse(result.rows[0].raw_json_data));
      }
    } else if (dbType === 'mysql' && mysqlPool) {
      const [rows]: any = await mysqlPool.query(
        'SELECT raw_json_data FROM dps_documents WHERE category = ? AND document_number = ? LIMIT 1',
        [category, number]
      );
      if (rows.length > 0) {
        return res.json(JSON.parse(rows[0].raw_json_data));
      }
    } else {
      // Local fallback
      const localData = readLocalDb();
      const list = localData[category] || [];
      const match = list.find((doc: any) => doc.meta?.invoiceNumber === number);
      if (match) {
        return res.json(match);
      }
    }
    return res.status(404).json({ error: 'Document not found' });
  } catch (err: any) {
    console.error('Error fetching single document', err);
    res.status(500).json({ error: err.message });
  }
});

// 4. Create or Update a document
apiRouter.post('/documents', async (req, res) => {
  const {
    id,
    category,
    document_number,
    po_number,
    issue_date,
    due_date,
    client_name,
    client_phone,
    client_address,
    total_amount,
    currency,
    raw_json_data
  } = req.body;

  if (!category || !document_number || !raw_json_data) {
    return res.status(400).json({ error: 'Missing required parameters: category, document_number, raw_json_data' });
  }

  const finalId = `${category.toUpperCase()}-${String(document_number).trim().toUpperCase()}`;

  // Make sure the internal json id is in sync with the primary key id
  let cleanRawJson = raw_json_data;
  try {
    const parsed = JSON.parse(raw_json_data);
    parsed.id = finalId;
    cleanRawJson = JSON.stringify(parsed);
  } catch (e) {
    // Ignore parsed issues
  }

  try {
    if (dbType === 'postgres' && postgresPool) {
      await postgresPool.query(`
        INSERT INTO dps_documents (
          id, category, document_number, po_number, issue_date, due_date, client_name, client_phone, client_address, total_amount, currency, raw_json_data
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT (id) DO UPDATE SET 
          category = EXCLUDED.category,
          document_number = EXCLUDED.document_number,
          po_number = EXCLUDED.po_number,
          issue_date = EXCLUDED.issue_date,
          due_date = EXCLUDED.due_date,
          client_name = EXCLUDED.client_name,
          client_phone = EXCLUDED.client_phone,
          client_address = EXCLUDED.client_address,
          total_amount = EXCLUDED.total_amount,
          currency = EXCLUDED.currency,
          raw_json_data = EXCLUDED.raw_json_data;
      `, [
        finalId, category, document_number, po_number || null, issue_date, due_date || null, client_name || null, client_phone || null, client_address || null, total_amount || 0, currency || '$', cleanRawJson
      ]);
      return res.json({ success: true, message: 'Document saved to PostgreSQL successfully.' });
    } else if (dbType === 'mysql' && mysqlPool) {
      await mysqlPool.query(`
        INSERT INTO dps_documents (
          id, category, document_number, po_number, issue_date, due_date, client_name, client_phone, client_address, total_amount, currency, raw_json_data
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE 
          category = VALUES(category),
          document_number = VALUES(document_number),
          po_number = VALUES(po_number),
          issue_date = VALUES(issue_date),
          due_date = VALUES(due_date),
          client_name = VALUES(client_name),
          client_phone = VALUES(client_phone),
          client_address = VALUES(client_address),
          total_amount = VALUES(total_amount),
          currency = VALUES(currency),
          raw_json_data = VALUES(raw_json_data);
      `, [
        finalId, category, document_number, po_number || null, issue_date, due_date || null, client_name || null, client_phone || null, client_address || null, total_amount || 0, currency || '$', cleanRawJson
      ]);
      return res.json({ success: true, message: 'Document saved to MySQL successfully.' });
    } else {
      // Local fallback
      const localData = readLocalDb();
      const list = localData[category] || [];
      const docPayload = JSON.parse(cleanRawJson);
      
      const existingIdx = list.findIndex((doc: any) => doc.meta?.invoiceNumber === document_number);
      if (existingIdx > -1) {
        list[existingIdx] = docPayload;
      } else {
        list.unshift(docPayload);
      }
      
      localData[category] = list;
      writeLocalDb(localData);
      return res.json({ success: true, message: 'Document saved to local file system successfully.' });
    }
  } catch (err: any) {
    console.error('Error saving document', err);
    res.status(500).json({ error: err.message });
  }
});

// 5. Delete document
apiRouter.delete('/documents/:category/:number', async (req, res) => {
  const { category, number } = req.params;
  const cleanCategory = String(category).trim().toLowerCase();
  const cleanNumber = String(number).trim();
  const finalId = `${cleanCategory.toUpperCase()}-${cleanNumber.toUpperCase()}`;

  try {
    if (dbType === 'postgres' && postgresPool) {
      await postgresPool.query(
        'DELETE FROM dps_documents WHERE id = $1 OR (LOWER(category) = LOWER($2) AND TRIM(document_number) = $3)',
        [finalId, cleanCategory, cleanNumber]
      );
      return res.json({ success: true, message: 'Deleted from PostgreSQL' });
    } else if (dbType === 'mysql' && mysqlPool) {
      await mysqlPool.query(
        'DELETE FROM dps_documents WHERE id = ? OR (LOWER(category) = LOWER(?) AND TRIM(document_number) = ?)',
        [finalId, cleanCategory, cleanNumber]
      );
      return res.json({ success: true, message: 'Deleted from MySQL' });
    } else {
      // Local fallback
      const localData = readLocalDb();
      const list = localData[cleanCategory] || [];
      localData[cleanCategory] = list.filter((doc: any) => {
        const docId = String(doc.id || '').trim().toUpperCase();
        const docNum = String(doc.meta?.invoiceNumber || '').trim();
        return docId !== finalId && docNum !== cleanNumber;
      });
      writeLocalDb(localData);
      return res.json({ success: true, message: 'Deleted from local file system' });
    }
  } catch (err: any) {
    console.error('Error deleting document', err);
    res.status(500).json({ error: err.message });
  }
});

// Mount the API Router for both /api and /invoicesystem/api path contexts
app.use('/api', apiRouter);
app.use('/invoicesystem/api', apiRouter);


// Integrate Vite middleware in development, and static file hosting in production
async function setupViteOrStatic() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.use('/invoicesystem', express.static(distPath));

    // Support redirect without trailing slash for subpath
    app.get('/invoicesystem', (req, res) => {
      res.redirect(301, '/invoicesystem/');
    });

    app.get(['/invoicesystem/*', '*'], (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express full-stack server running on http://localhost:${PORT}`);
  });
}

setupViteOrStatic();
