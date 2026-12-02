import React, { useState, useMemo } from 'react';
import { Invoice } from '../types';
import { 
  Database, 
  Search, 
  Trash2, 
  ExternalLink, 
  X, 
  Download, 
  FileText, 
  Scroll, 
  Ticket, 
  Receipt, 
  ShoppingBag,
  Bookmark,
  Calendar,
  User,
  CheckCircle,
  Coins,
  Info,
  Sparkles,
  Code2,
  Wrench,
  Terminal,
  AlertTriangle,
  Play
} from 'lucide-react';

interface DBData {
  invoice: Invoice[];
  quote: Invoice[];
  voucher: Invoice[];
  receipt: Invoice[];
  pos: Invoice[];
  sticker: Invoice[];
}

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  db: DBData;
  onLoadDocument: (doc: Invoice, type: 'invoice' | 'quote' | 'voucher' | 'receipt' | 'pos' | 'sticker') => void;
  onDeleteDocument: (number: string, type: 'invoice' | 'quote' | 'voucher' | 'receipt' | 'pos' | 'sticker') => void;
  activeDocumentType: 'invoice' | 'quote' | 'voucher' | 'receipt' | 'pos' | 'sticker';
  dbStatus: {
    success: boolean;
    dbType: 'mysql' | 'postgres' | 'local';
    connected: boolean;
    connectionError: string | null;
    config: { host: string; database: string; type: string } | null;
  };
  onRefreshDb: () => Promise<void>;
}

export default function AdminPanel({
  isOpen,
  onClose,
  db,
  onLoadDocument,
  onDeleteDocument,
  activeDocumentType,
  dbStatus,
  onRefreshDb
}: AdminPanelProps) {
  const [selectedTab, setSelectedTab] = useState<'invoice' | 'quote' | 'voucher' | 'receipt' | 'pos' | 'sticker'>(activeDocumentType);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSqlHelper, setShowSqlHelper] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  // Emergency Database Tools State
  const [showEmergencyTools, setShowEmergencyTools] = useState(false);
  const [sqlQuery, setSqlQuery] = useState('SELECT * FROM dps_documents LIMIT 50;');
  const [sqlResult, setSqlResult] = useState<any>(null);
  const [sqlError, setSqlError] = useState<string | null>(null);
  const [sqlSuccess, setSqlSuccess] = useState<string | null>(null);
  const [sqlExecuting, setSqlExecuting] = useState(false);
  
  const [rawJsonText, setRawJsonText] = useState(() => JSON.stringify(db, null, 2));
  const [localSaveSuccess, setLocalSaveSuccess] = useState<string | null>(null);
  const [localSaveError, setLocalSaveError] = useState<string | null>(null);
  const [localSaving, setLocalSaving] = useState(false);

  const [forceDeleteCategory, setForceDeleteCategory] = useState<'invoice' | 'quote' | 'voucher' | 'receipt' | 'pos' | 'sticker'>('invoice');
  const [forceDeleteNumber, setForceDeleteNumber] = useState('');
  const [forceDeleteSuccess, setForceDeleteSuccess] = useState<string | null>(null);
  const [forceDeleteError, setForceDeleteError] = useState<string | null>(null);
  const [forceDeleting, setForceDeleting] = useState(false);

  const handleToggleSqlHelper = () => {
    const nextVal = !showSqlHelper;
    setShowSqlHelper(nextVal);
    if (nextVal) {
      setShowEmergencyTools(false);
    }
  };

  const handleToggleEmergencyTools = () => {
    const nextVal = !showEmergencyTools;
    setShowEmergencyTools(nextVal);
    if (nextVal) {
      setShowSqlHelper(false);
      setRawJsonText(JSON.stringify(db, null, 2));
      // Clear alert messages
      setSqlError(null);
      setSqlSuccess(null);
      setLocalSaveError(null);
      setLocalSaveSuccess(null);
      setForceDeleteError(null);
      setForceDeleteSuccess(null);
    }
  };

  // Execute direct SQL Query (for MySQL / PostgreSQL modes)
  const handleExecuteSqlQuery = async () => {
    if (!sqlQuery.trim()) {
      setSqlError('Query string cannot be empty.');
      return;
    }
    setSqlExecuting(true);
    setSqlError(null);
    setSqlSuccess(null);
    setSqlResult(null);
    try {
      const pathname = window.location.pathname;
      const base = pathname.startsWith('/invoicesystem') ? '/invoicesystem' : '';
      const response = await fetch(`${base}/api/db/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: sqlQuery })
      });
      const data = await response.json();
      if (response.ok) {
        setSqlResult(data);
        setSqlSuccess(`Query executed successfully! Row count: ${data.rowCount ?? 0}`);
        await onRefreshDb(); // Sync background lists if any edits/deletes were made
      } else {
        setSqlError(data.error || 'Failed to execute query');
      }
    } catch (err: any) {
      setSqlError(err.message || 'Connection error executing query');
    } finally {
      setSqlExecuting(false);
    }
  };

  // Save the full fallback JSON file directly
  const handleSaveRawJson = async () => {
    setLocalSaving(true);
    setLocalSaveError(null);
    setLocalSaveSuccess(null);
    try {
      const parsed = JSON.parse(rawJsonText);
      const pathname = window.location.pathname;
      const base = pathname.startsWith('/invoicesystem') ? '/invoicesystem' : '';
      const response = await fetch(`${base}/api/db/local-save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: parsed })
      });
      const data = await response.json();
      if (response.ok) {
        setLocalSaveSuccess('Fallback JSON database saved successfully!');
        await onRefreshDb(); // Reload state
      } else {
        setLocalSaveError(data.error || 'Failed to save fallback database');
      }
    } catch (err: any) {
      setLocalSaveError(`Invalid JSON structure or save error: ${err.message}`);
    } finally {
      setLocalSaving(false);
    }
  };

  // Target a category and document number and force-delete it
  const handleForceDelete = async () => {
    if (!forceDeleteNumber.trim()) {
      setForceDeleteError('Document number is required.');
      return;
    }
    const isConfirmed = window.confirm(`⚠️ Force Delete Warning: Are you sure you want to permanently force-delete ${forceDeleteCategory.toUpperCase()} #${forceDeleteNumber.trim()} from the backend database? This cannot be undone.`);
    if (!isConfirmed) {
      return;
    }
    setForceDeleting(true);
    setForceDeleteError(null);
    setForceDeleteSuccess(null);
    try {
      const pathname = window.location.pathname;
      const base = pathname.startsWith('/invoicesystem') ? '/invoicesystem' : '';
      const response = await fetch(`${base}/api/documents/${forceDeleteCategory}/${forceDeleteNumber.trim()}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (response.ok) {
        setForceDeleteSuccess(`Successfully triggered delete on ${forceDeleteCategory.toUpperCase()} #${forceDeleteNumber.trim()}!`);
        setForceDeleteNumber('');
        await onRefreshDb(); // Sync updated lists
      } else {
        setForceDeleteError(data.error || 'Failed to force delete document');
      }
    } catch (err: any) {
      setForceDeleteError(err.message || 'Connection error force deleting document');
    } finally {
      setForceDeleting(false);
    }
  };

  const categories = [
    { id: 'invoice', label: 'Invoices', icon: FileText, color: 'text-indigo-600 bg-indigo-50 border-indigo-200' },
    { id: 'quote', label: 'Quotes', icon: Scroll, color: 'text-sky-600 bg-sky-50 border-sky-200' },
    { id: 'voucher', label: 'Vouchers', icon: Ticket, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
    { id: 'receipt', label: 'Receipts', icon: Receipt, color: 'text-amber-600 bg-amber-50 border-amber-200' },
    { id: 'pos', label: 'POS Slips', icon: ShoppingBag, color: 'text-rose-600 bg-rose-50 border-rose-200' },
    { id: 'sticker', label: 'Stickers', icon: Bookmark, color: 'text-violet-600 bg-violet-50 border-violet-200' },
  ] as const;

  const activeCategory = categories.find(cat => cat.id === selectedTab);

  // Filter items in the selected table based on searchQuery
  const filteredDocuments = useMemo(() => {
    const list = db[selectedTab] || [];
    if (!searchQuery.trim()) return list;

    const query = searchQuery.toLowerCase().trim();
    return list.filter(doc => {
      const num = (doc.meta?.invoiceNumber || '').toLowerCase();
      const clientName = (doc.client?.name || '').toLowerCase();
      const clientPhone = (doc.client?.phone || '').toLowerCase();
      const issueDate = (doc.meta?.issueDate || '').toLowerCase();
      const totalAmount = String(doc.total || '');
      
      return num.includes(query) || 
             clientName.includes(query) || 
             clientPhone.includes(query) || 
             issueDate.includes(query) || 
             totalAmount.includes(query);
    });
  }, [db, selectedTab, searchQuery]);

  // Statistics calculation
  const stats = useMemo(() => {
    const list = db[selectedTab] || [];
    const count = list.length;
    const totalSum = list.reduce((sum, doc) => sum + (doc.total || 0), 0);
    const average = count > 0 ? totalSum / count : 0;
    
    return { count, totalSum, average };
  }, [db, selectedTab]);

  // Generate SQL create schema script
  const sqlSchema = `CREATE TABLE IF NOT EXISTS dps_documents (
  id VARCHAR(100) PRIMARY KEY,
  category VARCHAR(50) NOT NULL, -- 'invoice', 'quote', 'voucher', 'receipt', 'pos', 'sticker'
  document_number VARCHAR(100) NOT NULL,
  po_number VARCHAR(100),
  issue_date DATE NOT NULL,
  due_date DATE,
  client_name VARCHAR(255),
  client_phone VARCHAR(100),
  client_address TEXT,
  total_amount NUMERIC(12, 2) DEFAULT 0.00,
  currency VARCHAR(10) DEFAULT '$',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  raw_json_data TEXT NOT NULL -- Store entire document payload for complete rendering
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_cat_doc_num ON dps_documents (category, document_number);`;

  // Generate SQL Seed Dump based on current saved data
  const handleExportSqlSeed = () => {
    let sqlContent = `-- DPS Database SQL Seed Dump\n`;
    sqlContent += `-- Generated at: ${new Date().toLocaleString()}\n\n`;
    sqlContent += sqlSchema + `\n\n`;
    
    let totalRecords = 0;
    
    categories.forEach(cat => {
      const records = db[cat.id] || [];
      if (records.length > 0) {
        sqlContent += `-- Table seeds for category: ${cat.id.toUpperCase()} (${records.length} records)\n`;
        records.forEach(doc => {
          const id = doc.id || `${cat.id.toUpperCase()}-${Date.now()}`;
          const catName = cat.id;
          const docNum = (doc.meta?.invoiceNumber || '').replace(/'/g, "''");
          const poNum = (doc.meta?.poNumber || '').replace(/'/g, "''");
          const issueDate = doc.meta?.issueDate || new Date().toISOString().split('T')[0];
          const dueDate = doc.meta?.dueDate || null;
          const clientName = (doc.client?.name || '').replace(/'/g, "''");
          const clientPhone = (doc.client?.phone || '').replace(/'/g, "''");
          const clientAddress = (doc.client?.address || '').replace(/'/g, "''");
          const total = doc.total || 0;
          const currency = doc.currency || '$';
          const rawJson = JSON.stringify(doc).replace(/'/g, "''");
          
          sqlContent += `INSERT INTO dps_documents (id, category, document_number, po_number, issue_date, due_date, client_name, client_phone, client_address, total_amount, currency, raw_json_data) \nVALUES ('${id}', '${catName}', '${docNum}', '${poNum}', '${issueDate}', ${dueDate ? `'${dueDate}'` : 'NULL'}, '${clientName}', '${clientPhone}', '${clientAddress}', ${total}, '${currency}', '${rawJson}')\nON CONFLICT (category, document_number) DO UPDATE SET total_amount = EXCLUDED.total_amount, client_name = EXCLUDED.client_name, raw_json_data = EXCLUDED.raw_json_data;\n\n`;
          totalRecords++;
        });
      }
    });
    
    if (totalRecords === 0) {
      alert("No records found in database to export. Save a document first!");
      return;
    }

    const blob = new Blob([sqlContent], { type: 'text/sql' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dps_database_seed_${new Date().toISOString().split('T')[0]}.sql`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Export as raw JSON
  const handleExportJson = () => {
    const jsonStr = JSON.stringify(db, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dps_invoice_database_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Export current active category as CSV
  const handleExportCsv = () => {
    const list = db[selectedTab] || [];
    if (list.length === 0) {
      alert(`No records in "${selectedTab}" table to export. Save a document first!`);
      return;
    }

    const headers = [
      'ID',
      'Category',
      'Document Number',
      'PO Number',
      'Issue Date',
      'Due Date',
      'Client Name',
      'Client Phone',
      'Client Address',
      'Total Amount',
      'Currency',
      'Items Count',
      'Items Details'
    ];

    const escapeCsv = (val: any) => {
      if (val === null || val === undefined) return '';
      let str = String(val);
      str = str.replace(/"/g, '""');
      if (str.includes(',') || str.includes('\n') || str.includes('\r') || str.includes('"')) {
        return `"${str}"`;
      }
      return str;
    };

    const rows = list.map(doc => {
      const itemsSummary = (doc.items || [])
        .map(item => `${item.description} (Qty: ${item.quantity || 1}, Price: ${item.price || 0})`)
        .join('; ');

      return [
        doc.id || `${selectedTab.toUpperCase()}-${doc.meta?.invoiceNumber}`,
        selectedTab,
        doc.meta?.invoiceNumber || '',
        doc.meta?.poNumber || '',
        doc.meta?.issueDate || doc.createdAt || '',
        doc.meta?.dueDate || '',
        doc.client?.name || '',
        doc.client?.phone || '',
        doc.client?.address || '',
        doc.total || 0,
        doc.currency || '$',
        doc.items?.length || 0,
        itemsSummary
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(escapeCsv).join(','))
    ].join('\n');

    // Add UTF-8 BOM to prevent excel encoding issues
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dps_${selectedTab}_export_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Export all categories as a single combined CSV
  const handleExportAllCsv = () => {
    let hasRecords = false;
    categories.forEach(cat => {
      if ((db[cat.id] || []).length > 0) hasRecords = true;
    });

    if (!hasRecords) {
      alert("No records found in any database table to export. Save a document first!");
      return;
    }

    const headers = [
      'ID',
      'Category',
      'Document Number',
      'PO Number',
      'Issue Date',
      'Due Date',
      'Client Name',
      'Client Phone',
      'Client Address',
      'Total Amount',
      'Currency',
      'Items Count',
      'Items Details'
    ];

    const escapeCsv = (val: any) => {
      if (val === null || val === undefined) return '';
      let str = String(val);
      str = str.replace(/"/g, '""');
      if (str.includes(',') || str.includes('\n') || str.includes('\r') || str.includes('"')) {
        return `"${str}"`;
      }
      return str;
    };

    const rows: any[] = [];

    categories.forEach(cat => {
      const list = db[cat.id] || [];
      list.forEach(doc => {
        const itemsSummary = (doc.items || [])
          .map(item => `${item.description} (Qty: ${item.quantity || 1}, Price: ${item.price || 0})`)
          .join('; ');

        rows.push([
          doc.id || `${cat.id.toUpperCase()}-${doc.meta?.invoiceNumber}`,
          cat.id,
          doc.meta?.invoiceNumber || '',
          doc.meta?.poNumber || '',
          doc.meta?.issueDate || doc.createdAt || '',
          doc.meta?.dueDate || '',
          doc.client?.name || '',
          doc.client?.phone || '',
          doc.client?.address || '',
          doc.total || 0,
          doc.currency || '$',
          doc.items?.length || 0,
          itemsSummary
        ]);
      });
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(escapeCsv).join(','))
    ].join('\n');

    // Add UTF-8 BOM to prevent excel encoding issues
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dps_all_documents_export_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copySqlToClipboard = () => {
    navigator.clipboard.writeText(sqlSchema);
    setSqlCopied(true);
    setTimeout(() => setSqlCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-white rounded-3xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden relative">
        
        {/* Header section */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-slate-900 text-white rounded-xl shadow-md">
              <Database size={18} className="stroke-[2.2]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Database Records Admin Panel
                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">SQL Ready</span>
              </h2>
              <p className="text-[11px] text-slate-400 font-medium">Browse, search, edit, and migrate saved documents across 6 tables</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* Left Sidebar - Table Tabs */}
          <div className="w-64 border-r border-slate-100 bg-slate-50/30 p-4 flex flex-col gap-1.5 overflow-y-auto">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-2 mb-1.5 block">Database Tables</span>
            {categories.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedTab === cat.id;
              const count = db[cat.id]?.length || 0;
              
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedTab(cat.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all border text-left cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900 shadow-md shadow-slate-900/10'
                      : 'bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 border-slate-200/60'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon size={14} className={isSelected ? 'text-indigo-400' : 'text-slate-400'} />
                    <span className="truncate">{cat.label}</span>
                  </div>
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                    isSelected ? 'bg-slate-800 text-indigo-300' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}

            <div className="mt-auto pt-4 border-t border-slate-100 space-y-2">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-2 block">Developer & SQL Tools</span>
              <button
                onClick={handleToggleSqlHelper}
                className={`w-full flex items-center gap-2 px-3 py-2 border rounded-xl text-[11px] font-bold transition-colors cursor-pointer text-left ${
                  showSqlHelper 
                    ? 'bg-sky-50 border-sky-200 text-sky-700' 
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <Code2 size={13} className="text-sky-500" />
                <span>SQL Schema View</span>
              </button>
              <button
                onClick={handleToggleEmergencyTools}
                className={`w-full flex items-center gap-2 px-3 py-2 border rounded-xl text-[11px] font-bold transition-colors cursor-pointer text-left ${
                  showEmergencyTools 
                    ? 'bg-rose-50 border-rose-200 text-rose-700 font-extrabold shadow-sm' 
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <Wrench size={13} className="text-rose-500" />
                <span>Emergency DB Tools</span>
              </button>
              <button
                onClick={handleExportSqlSeed}
                className="w-full flex items-center gap-2 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-[11px] font-bold transition-colors cursor-pointer text-left"
              >
                <Download size={13} className="text-emerald-600" />
                <span>Export SQL Seed Dump</span>
              </button>
              <button
                onClick={handleExportJson}
                className="w-full flex items-center gap-2 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-[11px] font-bold transition-colors cursor-pointer text-left"
              >
                <Download size={13} className="text-slate-500" />
                <span>Export Database JSON</span>
              </button>
              <button
                onClick={handleExportCsv}
                className="w-full flex items-center gap-2 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-250/60 rounded-xl text-[11px] font-bold transition-colors cursor-pointer text-left"
              >
                <Download size={13} className="text-indigo-600" />
                <span>Export {selectedTab.charAt(0).toUpperCase() + selectedTab.slice(1)}s (CSV)</span>
              </button>
              <button
                onClick={handleExportAllCsv}
                className="w-full flex items-center gap-2 px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-[11px] font-bold transition-colors cursor-pointer text-left"
              >
                <Download size={13} className="text-amber-600" />
                <span>Export All Tables (CSV)</span>
              </button>

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1 block">aaPanel Link Status</span>
                <div className="p-2.5 bg-slate-50 border border-slate-200/60 rounded-xl space-y-2">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${dbStatus.connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`}></span>
                    <span className="text-[10px] font-black text-slate-700 truncate">
                      {dbStatus.connected ? 'Connected to aaPanel' : 'Sandbox Storage (Local)'}
                    </span>
                  </div>
                  {dbStatus.connected && dbStatus.config ? (
                    <div className="text-[9px] text-slate-500 font-medium space-y-0.5 font-mono truncate">
                      <div>Engine: {dbStatus.dbType.toUpperCase()}</div>
                      <div>Host: {dbStatus.config.host}</div>
                      <div>Database: {dbStatus.config.database}</div>
                    </div>
                  ) : (
                    <p className="text-[9px] text-slate-400 leading-tight">
                      To hook up your live aaPanel database, set your credentials (<code>DB_HOST</code>, <code>DB_USER</code>, etc.) in AI Studio Settings.
                    </p>
                  )}
                  <button
                    onClick={onRefreshDb}
                    className="w-full flex items-center justify-center gap-1 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[9px] font-bold transition-all active:scale-95 cursor-pointer"
                  >
                    <Database size={10} className="stroke-[2.5]" />
                    <span>Sync with Server</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Main Content Panel */}
          <div className="flex-1 flex flex-col overflow-hidden bg-white">
            {showEmergencyTools ? (
              /* Emergency Database Tools Screen */
              <div className="flex-1 p-6 overflow-y-auto space-y-6">
                <div className="flex items-center gap-2.5 bg-rose-50 border border-rose-100 p-4 rounded-2xl">
                  <div className="p-1.5 bg-rose-500 text-white rounded-lg">
                    <Wrench size={14} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-rose-900 uppercase tracking-widest">Emergency Database & Cleanup Console</h4>
                    <p className="text-[11px] text-rose-700 mt-0.5 leading-relaxed">
                      This console provides direct database actions to clean up corrupted or "anomaly" records and manage storage when phpMyAdmin or standard panels are unavailable.
                    </p>
                  </div>
                </div>

                {/* Force Document Deleter */}
                <div className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-4 shadow-sm">
                  <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2.5">
                    <Trash2 size={14} className="text-rose-500" />
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Force Delete Document (Any Connection)</h4>
                  </div>
                  <p className="text-[11.5px] text-slate-500 leading-relaxed">
                    Instantly issue a deep deletion for a document by specifying its category and exact document reference number. This works on both Local Sandbox and active aaPanel SQL connections.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">Category</label>
                      <select
                        value={forceDeleteCategory}
                        onChange={(e) => setForceDeleteCategory(e.target.value as any)}
                        className="w-full text-xs p-2 border border-slate-200 focus:border-rose-500 rounded-xl outline-none"
                      >
                        <option value="invoice">Invoice</option>
                        <option value="quote">Quote</option>
                        <option value="voucher">Voucher</option>
                        <option value="receipt">Receipt</option>
                        <option value="pos">POS Slip</option>
                        <option value="sticker">Sticker</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">Document Number (Ref#)</label>
                      <input
                        type="text"
                        placeholder="e.g. 99978"
                        value={forceDeleteNumber}
                        onChange={(e) => setForceDeleteNumber(e.target.value)}
                        className="w-full text-xs p-2 border border-slate-200 focus:border-rose-500 rounded-xl outline-none font-mono"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={handleForceDelete}
                        disabled={forceDeleting}
                        className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer active:scale-[0.98]"
                      >
                        <Trash2 size={13} />
                        <span>{forceDeleting ? 'Deleting...' : 'Force Delete Record'}</span>
                      </button>
                    </div>
                  </div>

                  {forceDeleteSuccess && (
                    <div className="p-2.5 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-xl text-xs font-medium">
                      {forceDeleteSuccess}
                    </div>
                  )}
                  {forceDeleteError && (
                    <div className="p-2.5 bg-rose-50 border border-rose-100 text-rose-800 rounded-xl text-xs font-medium">
                      {forceDeleteError}
                    </div>
                  )}
                </div>

                {/* Conditional Card: SQL Terminal vs Local Fallback DB Editor */}
                {dbStatus.connected ? (
                  /* Raw SQL Query Runner Card */
                  <div className="bg-slate-900 text-slate-100 border border-slate-800 rounded-2xl p-4 space-y-4 shadow-xl">
                    <div className="flex items-center gap-1.5 border-b border-slate-800 pb-2.5">
                      <Terminal size={14} className="text-amber-400" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">Raw SQL Query Console</h4>
                    </div>
                    <p className="text-[11.5px] text-slate-400 leading-relaxed">
                      You are connected to an active <strong>{dbStatus.dbType.toUpperCase()}</strong> database. You can execute custom raw queries directly on the server to clean up tables or delete anomaly data.
                    </p>
                    <div className="space-y-2">
                      <textarea
                        value={sqlQuery}
                        onChange={(e) => setSqlQuery(e.target.value)}
                        rows={4}
                        className="w-full p-3 bg-slate-950 text-emerald-400 border border-slate-800 rounded-xl font-mono text-[11px] focus:outline-none focus:border-emerald-500 shadow-inner"
                        placeholder="e.g. DELETE FROM dps_documents WHERE document_number = '99978';"
                      />
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-slate-500 font-medium">
                          Note: Please write complete, safe SQL queries. Edits are irreversible.
                        </span>
                        <button
                          type="button"
                          onClick={handleExecuteSqlQuery}
                          disabled={sqlExecuting}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer active:scale-[0.98]"
                        >
                          <Play size={11} className="fill-current" />
                          <span>{sqlExecuting ? 'Running Query...' : 'Execute Query'}</span>
                        </button>
                      </div>
                    </div>

                    {sqlSuccess && (
                      <div className="p-3 bg-emerald-950/50 border border-emerald-900/60 text-emerald-300 rounded-xl text-xs font-mono">
                        {sqlSuccess}
                      </div>
                    )}
                    {sqlError && (
                      <div className="p-3 bg-rose-950/50 border border-rose-900/60 text-rose-300 rounded-xl text-xs font-mono">
                        Error: {sqlError}
                      </div>
                    )}

                    {sqlResult && sqlResult.rows && (
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Query Results</span>
                        <div className="max-h-[250px] overflow-auto border border-slate-800 rounded-xl bg-slate-950">
                          {sqlResult.rows.length === 0 ? (
                            <div className="p-4 text-center text-slate-500 text-xs italic font-mono">
                              No rows returned (empty result-set).
                            </div>
                          ) : (
                            <table className="w-full text-left border-collapse text-[11px] font-mono">
                              <thead>
                                <tr className="border-b border-slate-800 bg-slate-900 text-slate-400">
                                  {sqlResult.fields?.map((f: string, idx: number) => (
                                    <th key={idx} className="p-2 border-r border-slate-800/50 font-bold">{f}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {sqlResult.rows.slice(0, 50).map((row: any, rIdx: number) => (
                                  <tr key={rIdx} className="border-b border-slate-950 hover:bg-slate-900/40">
                                    {sqlResult.fields?.map((f: string, fIdx: number) => {
                                      const val = typeof row[f] === 'object' ? JSON.stringify(row[f]) : String(row[f] ?? 'NULL');
                                      return (
                                        <td key={fIdx} className="p-2 border-r border-slate-900/50 truncate max-w-[200px]" title={val}>
                                          {val}
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </div>
                        {sqlResult.rows.length > 50 && (
                          <span className="text-[9px] text-slate-500 italic block">
                            * Displaying first 50 rows. Total rows returned: {sqlResult.rows.length}.
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  /* Local Fallback JSON Editor Card */
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-4 space-y-4 shadow-sm">
                    <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2.5">
                      <Terminal size={14} className="text-indigo-500" />
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Raw Local JSON Database Editor</h4>
                    </div>
                    <p className="text-[11.5px] text-slate-500 leading-relaxed">
                      You are running in <strong>Sandbox Storage (Local Fallback)</strong> mode. You can edit the entire backing database file (<code>db_fallback.json</code>) as raw JSON below. This lets you quickly clean or delete corrupted elements manually!
                    </p>
                    <div className="space-y-2">
                      <textarea
                        value={rawJsonText}
                        onChange={(e) => setRawJsonText(e.target.value)}
                        rows={12}
                        className="w-full p-3 bg-slate-50 text-slate-800 border border-slate-200 rounded-xl font-mono text-[11px] focus:outline-none focus:border-slate-800 focus:ring-1 focus:ring-slate-800/10 shadow-inner"
                      />
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-slate-400 font-medium">
                          Note: Ensure valid JSON structure matching categories: <code>{"{ invoice: [], quote: [], voucher: [], receipt: [], pos: [], sticker: [] }"}</code>.
                        </span>
                        <button
                          type="button"
                          onClick={handleSaveRawJson}
                          disabled={localSaving}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer active:scale-[0.98]"
                        >
                          <CheckCircle size={13} />
                          <span>{localSaving ? 'Saving...' : 'Save JSON Changes'}</span>
                        </button>
                      </div>
                    </div>

                    {localSaveSuccess && (
                      <div className="p-2.5 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-xl text-xs font-medium">
                        {localSaveSuccess}
                      </div>
                    )}
                    {localSaveError && (
                      <div className="p-2.5 bg-rose-50 border border-rose-100 text-rose-800 rounded-xl text-xs font-medium font-mono">
                        {localSaveError}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : showSqlHelper ? (
              /* SQL Migration Helper Screen */
              <div className="flex-1 p-6 overflow-y-auto space-y-5">
                <div className="flex items-center gap-2.5 bg-sky-50 border border-sky-100 p-4 rounded-2xl">
                  <div className="p-1.5 bg-sky-500 text-white rounded-lg">
                    <Info size={14} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-sky-900 uppercase tracking-wider">SQL Database Migration Plan</h4>
                    <p className="text-[11px] text-sky-700 mt-0.5 leading-relaxed">
                      You mentioned you will use SQL but have yet to confirm. When you setup your relational database (PostgreSQL, MySQL, Cloud SQL, etc.), you can create a single table structured as below to hold your dynamic document records. Use the <strong>"Export SQL Seed Dump"</strong> button to obtain a runnable seed file with all your saved local records instantly converted to SQL <code>INSERT</code> statements!
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">PostgreSQL Schema Definition (DDL)</span>
                    <button
                      onClick={copySqlToClipboard}
                      className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[10px] font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
                    >
                      {sqlCopied ? <CheckCircle size={11} className="text-emerald-400" /> : <Code2 size={11} />}
                      <span>{sqlCopied ? 'Copied Schema!' : 'Copy SQL Schema'}</span>
                    </button>
                  </div>
                  <pre className="bg-slate-900 text-slate-200 p-4 rounded-xl text-[11px] font-mono overflow-x-auto border border-slate-800 shadow-inner max-h-[300px]">
                    {sqlSchema}
                  </pre>
                </div>

                <div className="bg-slate-50/50 border border-slate-200/60 p-4 rounded-2xl space-y-2">
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Sparkles size={13} className="text-amber-500" />
                    How to transition this application to SQL?
                  </h4>
                  <p className="text-[11.5px] text-slate-500 leading-relaxed">
                    Once your database connection is confirmed, we can change the client-side state hooks to trigger an API route proxy (e.g. <code>/api/documents</code>) that routes to a PostgreSQL instance. The database schema above perfectly mimics the current application's structure, ensuring 100% features compatibility and zero data loss!
                  </p>
                </div>
              </div>
            ) : (
              /* Regular Browser List & Search */
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Search Bar & Table Summary Header */}
                <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                  {/* Search Input */}
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={13} />
                    <input
                      type="text"
                      placeholder={`Search ${selectedTab}s by Ref#, customer, phone, date, total...`}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full text-xs pl-9 pr-4 py-2 border border-slate-200 hover:border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-900/10 rounded-xl outline-none transition-all placeholder:text-slate-300"
                    />
                  </div>

                  {/* Active Table Mini Stats */}
                  <div className="flex items-center gap-4 bg-slate-50/50 border border-slate-100 p-1.5 px-3.5 rounded-xl text-xs font-semibold shrink-0">
                    <div className="flex items-center gap-1">
                      <span className="text-slate-400 text-[10px] uppercase font-bold tracking-tight">Records:</span>
                      <span className="text-slate-800 font-bold font-mono">{stats.count}</span>
                    </div>
                    {selectedTab !== 'sticker' && (
                      <>
                        <div className="w-1.5 h-1.5 rounded-full bg-slate-200" />
                        <div className="flex items-center gap-1">
                          <span className="text-slate-400 text-[10px] uppercase font-bold tracking-tight">Total Volume:</span>
                          <span className="text-slate-800 font-bold font-mono">
                            {(db[selectedTab]?.[0]?.currency || '$')}{stats.totalSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Documents Table List */}
                <div className="flex-1 overflow-y-auto p-4 scrollbar-thin">
                  {filteredDocuments.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8">
                      <div className="p-4 bg-slate-50 text-slate-300 border border-slate-100 rounded-3xl mb-3">
                        <Database size={32} />
                      </div>
                      <p className="text-xs font-bold text-slate-700">No {selectedTab} documents found</p>
                      <p className="text-[11px] text-slate-400 max-w-sm mt-1">
                        {searchQuery 
                          ? "No records match your active search filter. Clear the query and try again." 
                          : `The database table for "${selectedTab}" is currently empty. Open an unsaved draft and click "Save to Database" to insert records.`}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredDocuments.map((doc) => {
                        const isCurrentlyLoaded = doc.meta?.invoiceNumber === db[selectedTab]?.find(d => d.id === doc.id)?.meta?.invoiceNumber;
                        const docNo = doc.meta?.invoiceNumber || 'No Ref';
                        const dateVal = doc.meta?.issueDate || doc.createdAt || 'No Date';
                        const clientName = doc.client?.name || 'Walk-in Customer';
                        const clientPhone = doc.client?.phone || '';
                        const total = doc.total || 0;
                        const currency = doc.currency || '$';
                        
                        return (
                          <div
                            key={doc.id}
                            className="p-3.5 border border-slate-150 rounded-2xl hover:border-slate-300 hover:bg-slate-50/10 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 transition-all duration-200 relative group"
                          >
                            {/* Document Meta Section */}
                            <div className="flex-1 min-w-0 flex items-start gap-3">
                              <div className={`p-2 rounded-xl text-[10px] font-mono font-bold tracking-wider uppercase border shadow-sm ${
                                selectedTab === 'invoice' ? 'bg-indigo-50 border-indigo-100 text-indigo-700' :
                                selectedTab === 'quote' ? 'bg-sky-50 border-sky-100 text-sky-700' :
                                selectedTab === 'voucher' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' :
                                selectedTab === 'receipt' ? 'bg-amber-50 border-amber-100 text-amber-700' :
                                selectedTab === 'pos' ? 'bg-rose-50 border-rose-100 text-rose-700' :
                                'bg-violet-50 border-violet-100 text-violet-700'
                              }`}>
                                #{docNo}
                              </div>

                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-bold text-slate-900 tracking-tight truncate">{clientName}</span>
                                  {clientPhone && (
                                    <span className="text-[10px] text-slate-400 font-medium font-mono">({clientPhone})</span>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-0.5 font-medium">
                                  <span className="flex items-center gap-1">
                                    <Calendar size={11} />
                                    {dateVal}
                                  </span>
                                  {doc.meta?.poNumber && (
                                    <span>&bull; Order: <span className="font-mono text-slate-500 font-bold">#{doc.meta.poNumber}</span></span>
                                  )}
                                  {doc.items?.length > 0 && (
                                    <span>&bull; {doc.items.length} item{doc.items.length !== 1 ? 's' : ''}</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Actions & Price Column */}
                            <div className="flex md:flex-row items-center gap-4 shrink-0 justify-between md:justify-end border-t md:border-t-0 border-slate-100 pt-2.5 md:pt-0">
                              {selectedTab !== 'sticker' && (
                                <div className="text-right">
                                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Grand Total</span>
                                  <span className="text-xs font-bold text-slate-800 font-mono">
                                    {currency}{total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </span>
                                </div>
                              )}

                              <div className="flex items-center gap-2">
                                {/* Load to Editor */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    onLoadDocument(doc, selectedTab);
                                    onClose();
                                  }}
                                  className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[11px] font-bold shadow-sm cursor-pointer transition-transform hover:scale-[1.02] active:scale-[0.98]"
                                  title={`Load #${docNo} into Editor`}
                                >
                                  <ExternalLink size={12} />
                                  <span>Load Document</span>
                                </button>

                                {/* Delete Record */}
                                <button
                                  type="button"
                                  onClick={() => onDeleteDocument(docNo, selectedTab)}
                                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                                  title={`Delete #${docNo}`}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
