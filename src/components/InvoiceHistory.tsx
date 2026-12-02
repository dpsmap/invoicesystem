import React, { useState, useEffect } from 'react';
import { Invoice } from '../types';
import { DEFAULT_INVOICE } from '../constants';
import { 
  History, 
  Trash2, 
  FileEdit, 
  Plus, 
  Save, 
  TrendingUp, 
  CheckCircle,
  FileText
} from 'lucide-react';

interface InvoiceHistoryProps {
  currentInvoice: Invoice;
  onLoadInvoice: (invoice: Invoice) => void;
  onNewInvoice: () => void;
}

export default function InvoiceHistory({ currentInvoice, onLoadInvoice, onNewInvoice }: InvoiceHistoryProps) {
  const [history, setHistory] = useState<Invoice[]>([]);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Load history from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('invoice_generator_history');
    if (stored) {
      try {
        setHistory(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to parse invoice history', e);
      }
    } else {
      // Seed with default sample invoice initially so they see an item in history!
      const initialHistory = [DEFAULT_INVOICE];
      localStorage.setItem('invoice_generator_history', JSON.stringify(initialHistory));
      setHistory(initialHistory);
    }
  }, []);

  // Save current invoice draft
  const saveCurrentDraft = () => {
    const existingIndex = history.findIndex(inv => inv.id === currentInvoice.id || inv.meta.invoiceNumber === currentInvoice.meta.invoiceNumber);
    let updatedHistory: Invoice[] = [];

    const nowStr = new Date().toISOString().split('T')[0];
    const invoiceToSave = { ...currentInvoice, id: currentInvoice.id || currentInvoice.meta.invoiceNumber || `INV-${Date.now()}`, createdAt: nowStr };

    if (existingIndex > -1) {
      updatedHistory = [...history];
      updatedHistory[existingIndex] = invoiceToSave;
    } else {
      updatedHistory = [invoiceToSave, ...history];
    }

    localStorage.setItem('invoice_generator_history', JSON.stringify(updatedHistory));
    setHistory(updatedHistory);
    
    setSuccessMsg('Invoice draft successfully saved!');
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  // Delete invoice from history
  const deleteInvoice = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const invoiceToDelete = history.find(inv => inv.id === id);
    const invoiceNo = invoiceToDelete?.meta?.invoiceNumber || 'draft';
    const isConfirmed = window.confirm(`⚠️ Are you sure you want to delete invoice draft #${invoiceNo} from your local browser history?`);
    if (!isConfirmed) {
      return;
    }
    const updated = history.filter(inv => inv.id !== id);
    localStorage.setItem('invoice_generator_history', JSON.stringify(updated));
    setHistory(updated);
  };

  // Calculate quick simple stats
  const totalInvoiced = history.reduce((sum, inv) => sum + (inv.total || 0), 0);
  const totalCount = history.length;

  return (
    <div id="invoice-history-container" className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm hover:shadow-md/50 transition-all duration-300 space-y-6">
      {/* Header and Title */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-slate-50 text-slate-700 rounded-lg border border-slate-200">
            <History size={15} className="stroke-[2.2]" />
          </div>
          <h3 className="font-bold text-slate-900 text-sm tracking-tight">Saved Invoices & History</h3>
        </div>
        <button
          type="button"
          id="btn-new-blank-invoice"
          onClick={onNewInvoice}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-all shadow-sm cursor-pointer active:scale-95 duration-150"
        >
          <Plus size={13} className="stroke-[2.2]" />
          <span>Blank Invoice</span>
        </button>
      </div>

      {/* Mini Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3.5 bg-slate-50/50 border border-slate-200/40 rounded-xl flex items-center gap-3">
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100">
            <TrendingUp size={14} className="stroke-[2.2]" />
          </div>
          <div>
            <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Total Invoiced</span>
            <span className="text-xs font-bold text-slate-800 font-mono">
              ${totalInvoiced.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>
        <div className="p-3.5 bg-slate-50/50 border border-slate-200/40 rounded-xl flex items-center gap-3">
          <div className="p-2 bg-slate-100 text-slate-700 rounded-lg border border-slate-200">
            <FileText size={14} className="stroke-[2.2]" />
          </div>
          <div>
            <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Documents Saved</span>
            <span className="text-xs font-bold text-slate-800 font-mono">
              {totalCount} draft{totalCount !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Save Draft Action */}
      <div className="space-y-2">
        <button
          type="button"
          id="btn-save-draft"
          onClick={saveCurrentDraft}
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-sm hover:shadow-md transition-all cursor-pointer active:scale-95 duration-150"
        >
          <Save size={14} className="stroke-[2.2]" />
          <span>Save Active Invoice as Draft</span>
        </button>

        {successMsg && (
          <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 p-2.5 rounded-lg border border-emerald-100 text-[11px] font-semibold justify-center animate-fade-in">
            <CheckCircle size={13} className="stroke-[2.5]" />
            <span>{successMsg}</span>
          </div>
        )}
      </div>

      {/* Saved list items */}
      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 scrollbar-thin">
        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Saved Draft Documents</h4>
        {history.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-4 text-center font-medium">No drafts saved yet. Build your first invoice and click Save above.</p>
        ) : (
          <div className="space-y-2">
            {history.map((inv) => (
              <div
                key={inv.id}
                id={`history-item-${inv.id}`}
                onClick={() => onLoadInvoice(inv)}
                className={`p-3 border rounded-xl flex justify-between items-center cursor-pointer transition-all duration-200 ${
                  currentInvoice.meta.invoiceNumber === inv.meta.invoiceNumber
                    ? 'border-slate-900 bg-slate-50/50 ring-1 ring-slate-900'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/20'
                }`}
              >
                <div className="min-w-0 flex-1 pr-3">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-slate-800">#{inv.meta.invoiceNumber}</span>
                    <span className="text-[9px] text-slate-400 font-bold font-mono">({inv.createdAt || inv.meta.issueDate})</span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-semibold truncate mt-0.5">
                    {inv.business.name || 'Untitled Sender'} &rarr; {inv.client.name || 'Untitled Client'}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-bold text-slate-800 font-mono">
                    {inv.currency}{inv.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      id={`btn-load-history-${inv.id}`}
                      onClick={() => onLoadInvoice(inv)}
                      className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-white rounded-md border border-transparent hover:border-slate-200 transition-all cursor-pointer"
                      title="Load/Edit Draft"
                    >
                      <FileEdit size={12} className="stroke-[2.2]" />
                    </button>
                    <button
                      type="button"
                      id={`btn-delete-history-${inv.id}`}
                      onClick={(e) => deleteInvoice(inv.id, e)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-all cursor-pointer"
                      title="Delete Draft"
                    >
                      <Trash2 size={12} className="stroke-[2.2]" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
