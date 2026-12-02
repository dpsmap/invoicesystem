import React, { useState, useEffect } from 'react';
import { Invoice } from './types';
import { DEFAULT_INVOICE, DEFAULT_DESIGN } from './constants';
import InvoicePreview from './components/InvoicePreview';
import AdminPanel from './components/AdminPanel';
import { 
  FileText, 
  Printer, 
  Download, 
  Sparkles, 
  ExternalLink,
  ListRestart,
  FilePlus,
  Scroll,
  Ticket,
  Receipt,
  ShoppingBag,
  User,
  Bookmark,
  Database,
  Save,
  Lock,
  Edit2
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

const dpsLogo = new URL('./assets/images/dp_maps_logo_1783415796140.jpg', import.meta.url).href;

const getTodayDateTimeString = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const getDueDateTimeString = (daysAhead = 7) => {
  const now = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const incrementStringNumber = (numStr: string): string => {
  if (!numStr) return '1';
  const match = numStr.match(/(\d+)(?!.*\d)/);
  if (!match) {
    return numStr + '1';
  }
  const digits = match[1];
  const num = parseInt(digits, 10) + 1;
  const incrementedDigits = String(num).padStart(digits.length, '0');
  const index = numStr.lastIndexOf(digits);
  return numStr.substring(0, index) + incrementedDigits + numStr.substring(index + digits.length);
};

const getApiUrl = (apiPath: string): string => {
  const pathname = window.location.pathname;
  const base = pathname.startsWith('/invoicesystem') ? '/invoicesystem' : '';
  const cleanApiPath = apiPath.startsWith('/') ? apiPath : '/' + apiPath;
  
  return `${base}${cleanApiPath}`;
};

export default function App() {
  const [invoice, setInvoice] = useState<Invoice>(DEFAULT_INVOICE);
  const [documentType, setDocumentType] = useState<'invoice' | 'quote' | 'voucher' | 'receipt' | 'pos' | 'sticker'>('invoice');
  const [exporting, setExporting] = useState(false);
  const [printLoading, setPrintLoading] = useState(false);
  const [isAlertActive, setIsAlertActive] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [isEditing, setIsEditing] = useState(true);

  // Admin Panel states
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [db, setDb] = useState<{
    invoice: Invoice[];
    quote: Invoice[];
    voucher: Invoice[];
    receipt: Invoice[];
    pos: Invoice[];
    sticker: Invoice[];
  }>({
    invoice: [],
    quote: [],
    voucher: [],
    receipt: [],
    pos: [],
    sticker: []
  });

  const [dbStatus, setDbStatus] = useState<{
    success: boolean;
    dbType: 'mysql' | 'postgres' | 'local';
    connected: boolean;
    connectionError: string | null;
    config: { host: string; database: string; type: string } | null;
  }>({
    success: true,
    dbType: 'local',
    connected: false,
    connectionError: null,
    config: null
  });

  // Sequence numbers for each category
  const [docNumbers, setDocNumbers] = useState({
    invoice: '8888',
    quote: '7777',
    voucher: '1111',
    receipt: '5555',
    pos: '2222',
    sticker: '9999'
  });

  // Helper to obtain the newest sequential number with no database records (max + 1)
  const getNewestUnusedNumber = (type: 'invoice' | 'quote' | 'voucher' | 'receipt' | 'pos' | 'sticker', currentDb: any = db): string => {
    const table = currentDb[type] || [];
    const baseNum = 
      type === 'invoice' ? '8888' :
      type === 'quote' ? '7777' :
      type === 'voucher' ? '1111' :
      type === 'receipt' ? '5555' :
      type === 'sticker' ? '9999' : '2222';
    
    if (table.length === 0) {
      return baseNum;
    }

    // Find the highest numeric value among existing document numbers
    let maxVal = -1;
    table.forEach((doc: any) => {
      const numStr = doc.meta?.invoiceNumber;
      if (numStr) {
        const num = parseInt(numStr.replace(/\D/g, ''), 10);
        if (!isNaN(num) && num > maxVal) {
          maxVal = num;
        }
      }
    });

    if (maxVal !== -1) {
      return String(maxVal + 1);
    }
    
    return baseNum;
  };

  // Fetch from our full-stack server
  const fetchDbAndStatus = async () => {
    try {
      const statusRes = await fetch(getApiUrl('/api/status'));
      if (statusRes.ok) {
        const statusData = await statusRes.json();
        setDbStatus(statusData);
      }

      const docsRes = await fetch(getApiUrl('/api/documents'));
      if (docsRes.ok) {
        const docsData = await docsRes.json();
        setDb(docsData);
        // Sync with local storage as secondary backup
        Object.keys(docsData).forEach(cat => {
          localStorage.setItem(`db_table_${cat}`, JSON.stringify(docsData[cat]));
        });

        // Auto-update sequence numbers based on database
        setDocNumbers(prev => {
          const updated = { ...prev };
          const categories: ('invoice' | 'quote' | 'voucher' | 'receipt' | 'pos' | 'sticker')[] = ['invoice', 'quote', 'voucher', 'receipt', 'pos', 'sticker'];
          categories.forEach(cat => {
            updated[cat] = getNewestUnusedNumber(cat, docsData);
          });
          localStorage.setItem('invoice_generator_doc_numbers', JSON.stringify(updated));
          return updated;
        });
      }
    } catch (err) {
      console.error('Failed to sync database and status from server:', err);
    }
  };

  // Sync with DB on mount
  useEffect(() => {
    // Initial quick load from local storage cache so there is immediate content
    const loadedDb = {
      invoice: [] as Invoice[],
      quote: [] as Invoice[],
      voucher: [] as Invoice[],
      receipt: [] as Invoice[],
      pos: [] as Invoice[],
      sticker: [] as Invoice[]
    };
    const categories: ('invoice' | 'quote' | 'voucher' | 'receipt' | 'pos' | 'sticker')[] = ['invoice', 'quote', 'voucher', 'receipt', 'pos', 'sticker'];
    categories.forEach(cat => {
      const saved = localStorage.getItem(`db_table_${cat}`);
      if (saved) {
        try {
          loadedDb[cat] = JSON.parse(saved);
        } catch (e) {
          // ignore
        }
      } else if (cat === 'invoice') {
        loadedDb[cat] = [DEFAULT_INVOICE];
      }
    });
    setDb(loadedDb);

    // Fetch and sync with real full-stack Express server + aaPanel DB
    fetchDbAndStatus();
  }, []);

  // Load last active draft & sequence numbers on mount
  useEffect(() => {
    let activeType: 'invoice' | 'quote' | 'voucher' | 'receipt' | 'pos' | 'sticker' = 'invoice';
    const savedType = localStorage.getItem('invoice_generator_doc_type');
    if (savedType && ['invoice', 'quote', 'voucher', 'receipt', 'pos', 'sticker'].includes(savedType)) {
      activeType = savedType as any;
      setDocumentType(activeType);
    }

    let currentDocNumbers = {
      invoice: '8888',
      quote: '7777',
      voucher: '1111',
      receipt: '5555',
      pos: '2222',
      sticker: '9999'
    };
    const savedNumbers = localStorage.getItem('invoice_generator_doc_numbers');
    if (savedNumbers) {
      try {
        const parsedNums = JSON.parse(savedNumbers);
        currentDocNumbers = { ...currentDocNumbers, ...parsedNums };
        setDocNumbers(currentDocNumbers);
      } catch (e) {
        console.error('Failed to parse saved numbers', e);
      }
    }

    const activeDraft = localStorage.getItem('invoice_generator_active_draft');
    let loadedInvoiceNumber = '';
    if (activeDraft) {
      try {
        const parsed = JSON.parse(activeDraft);
        if (parsed && parsed.meta) {
          if (parsed.meta.issueDate) {
            parsed.meta.issueDate = parsed.meta.issueDate.split(' ')[0].split('T')[0];
          }
          if (parsed.meta.dueDate) {
            parsed.meta.dueDate = parsed.meta.dueDate.split(' ')[0].split('T')[0];
          }
          
          // Force match the sequence number on load
          const targetNum = currentDocNumbers[activeType] || '8888';
          parsed.meta.invoiceNumber = targetNum;
          loadedInvoiceNumber = targetNum;

          if (
            parsed.meta.issueDate === '2026-06-19' || 
            parsed.business?.name === 'DESIGN PRINTING SERVICES CO., LTD.' ||
            !parsed.meta.issueDate
          ) {
            parsed.meta.issueDate = getTodayDateTimeString();
            parsed.meta.dueDate = getDueDateTimeString(7);
          }
        }
        setInvoice(parsed);
      } catch (e) {
        console.error('Failed to parse active draft', e);
      }
    } else {
      // If no active draft exists, automatically initialize dates and current sequence number
      const targetNum = currentDocNumbers[activeType] || '8888';
      loadedInvoiceNumber = targetNum;
      setInvoice(prev => ({
        ...prev,
        meta: {
          ...prev.meta,
          invoiceNumber: targetNum,
          issueDate: getTodayDateTimeString(),
          dueDate: getDueDateTimeString(7)
        }
      }));
    }

    // Check if the loaded draft is already saved in local DB cache
    let matchedInDb = false;
    const savedDbJson = localStorage.getItem(`db_table_${activeType}`);
    if (savedDbJson && loadedInvoiceNumber) {
      try {
        const savedList = JSON.parse(savedDbJson);
        if (savedList && Array.isArray(savedList)) {
          const found = savedList.find((doc: any) => String(doc.meta?.invoiceNumber).trim() === String(loadedInvoiceNumber).trim());
          if (found) {
            matchedInDb = true;
          }
        }
      } catch (e) {
        // ignore
      }
    }
    setIsEditing(!matchedInDb);
  }, []);

  // Update invoice draft changes and sync sequence number edits on the active document type
  const handleUpdateInvoice = (updatedInvoice: Invoice) => {
    if (updatedInvoice.meta?.invoiceNumber && updatedInvoice.meta.invoiceNumber !== invoice.meta?.invoiceNumber) {
      const newNum = updatedInvoice.meta.invoiceNumber;
      
      // Update local doc number configuration
      setDocNumbers(prev => {
        const updated = { ...prev, [documentType]: newNum };
        localStorage.setItem('invoice_generator_doc_numbers', JSON.stringify(updated));
        return updated;
      });

      // Auto-load matches from database as user types
      const savedDoc = db[documentType]?.find(doc => doc.meta?.invoiceNumber === newNum);
      if (savedDoc) {
        if (savedDoc.id !== invoice.id || savedDoc.client?.name !== invoice.client?.name || savedDoc.total !== invoice.total) {
          setInvoice(savedDoc);
          setIsEditing(false);
          triggerAlert(`Database record found for #${newNum} and automatically loaded!`);
          return;
        }
      }
    }
    setInvoice(updatedInvoice);
  };

  // Save current active document to the category database table
  const handleSaveToDb = async (): Promise<boolean> => {
    const currentNum = invoice.meta?.invoiceNumber;
    if (!currentNum) {
      triggerAlert('Error: Document number is required to save.');
      return false;
    }

    // Ensure the ID is uniquely determined by document type and document number.
    // This prevents overwriting other documents with different invoice numbers when reusing the form.
    const finalDocId = `${documentType.toUpperCase()}-${String(currentNum).trim().toUpperCase()}`;
    const docToSave: Invoice = {
      ...invoice,
      id: finalDocId,
      createdAt: invoice.createdAt || getTodayDateTimeString()
    };

    try {
      const response = await fetch(getApiUrl('/api/documents'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          id: finalDocId,
          category: documentType,
          document_number: currentNum,
          po_number: docToSave.meta?.poNumber || '',
          issue_date: docToSave.meta?.issueDate || '',
          due_date: docToSave.meta?.dueDate || '',
          client_name: docToSave.client?.name || '',
          client_phone: docToSave.client?.phone || '',
          client_address: docToSave.client?.address || '',
          total_amount: docToSave.total || 0,
          currency: docToSave.currency || '$',
          raw_json_data: JSON.stringify(docToSave)
        })
      });

      if (response.ok) {
        triggerAlert(`Saved ${documentType.charAt(0).toUpperCase() + documentType.slice(1)} #${currentNum} to database successfully!`);
        // Refresh local database state
        fetchDbAndStatus();
        setIsEditing(false);
        return true;
      } else {
        const errorData = await response.json();
        triggerAlert(`Database save failed: ${errorData.error || 'Unknown error'}`);
        return false;
      }
    } catch (err: any) {
      console.error('Error saving document to database:', err);
      triggerAlert(`Connection error saving to database: ${err.message}`);
      return false;
    }
  };

  // Delete document from the category database table
  const handleDeleteDocument = async (number: string, type: 'invoice' | 'quote' | 'voucher' | 'receipt' | 'pos' | 'sticker') => {
    const isConfirmed = window.confirm(`⚠️ Warning: Are you sure you want to permanently delete ${type.toUpperCase()} #${number} from the database? This action cannot be undone.`);
    if (!isConfirmed) {
      return;
    }
    try {
      const response = await fetch(getApiUrl(`/api/documents/${type}/${number}`), {
        method: 'DELETE'
      });

      if (response.ok) {
        triggerAlert(`Deleted ${type.toUpperCase()} #${number} from database successfully.`);
        // Refresh local database state
        fetchDbAndStatus();
      } else {
        let errMsg = `Database deletion failed (Status: ${response.status})`;
        try {
          const errorData = await response.json();
          if (errorData && errorData.error) {
            errMsg = `Database deletion failed: ${errorData.error}`;
          }
        } catch (_) {
          try {
            const text = await response.text();
            if (text && text.length < 150) {
              errMsg = `Database deletion failed: ${text}`;
            }
          } catch (_) {}
        }
        triggerAlert(errMsg);
      }
    } catch (err: any) {
      console.error('Error deleting document:', err);
      triggerAlert(`Connection error deleting document: ${err.message}`);
    }
  };

  // Load selected document from database into editor state
  const handleLoadDocument = (doc: Invoice, type: 'invoice' | 'quote' | 'voucher' | 'receipt' | 'pos' | 'sticker') => {
    setDocumentType(type);
    setInvoice(doc);
    setIsEditing(false);
    setDocNumbers(prev => {
      const updated = { ...prev, [type]: doc.meta.invoiceNumber };
      localStorage.setItem('invoice_generator_doc_numbers', JSON.stringify(updated));
      return updated;
    });
    triggerAlert(`Loaded ${type.charAt(0).toUpperCase() + type.slice(1)} #${doc.meta.invoiceNumber} successfully!`);
  };

  // Auto-save active invoice to current draft space
  useEffect(() => {
    localStorage.setItem('invoice_generator_active_draft', JSON.stringify(invoice));
  }, [invoice]);

  // Save documentType when it changes
  useEffect(() => {
    localStorage.setItem('invoice_generator_doc_type', documentType);
  }, [documentType]);

  const triggerAlert = (msg: string) => {
    setAlertMessage(msg);
    setIsAlertActive(true);
    setTimeout(() => setIsAlertActive(false), 4000);
  };

  // Handler for loading a saved draft
  const handleLoadInvoice = (selected: Invoice) => {
    setInvoice(selected);
    triggerAlert(`Loaded Invoice #${selected.meta.invoiceNumber || 'draft'} successfully!`);
  };

  // Handler to create a brand new blank document
  const handleNewInvoice = () => {
    const nextNum = getNewestUnusedNumber(documentType);
    setIsEditing(true);
    
    // Update docNumbers sequence
    setDocNumbers(prev => {
      const updated = { ...prev, [documentType]: nextNum };
      localStorage.setItem('invoice_generator_doc_numbers', JSON.stringify(updated));
      return updated;
    });

    const blankInvoice: Invoice = {
      id: `${documentType.toUpperCase()}-${Date.now()}`,
      meta: {
        invoiceNumber: nextNum,
        poNumber: '',
        issueDate: getTodayDateTimeString(),
        dueDate: getDueDateTimeString(7)
      },
      business: {
        name: invoice.business?.name || 'DESIGN PRINTING SERVICES CO., LTD.',
        email: invoice.business?.email || 'dpsmap@gmail.com, admin@dpsmap.com',
        phone: invoice.business?.phone || '(95-1) 20 40 20, (95-9) 774 20 40 20, 775 20 40 20',
        address: invoice.business?.address || 'Yae Kyaw Complex, Room No.307, 3rd Floor, Yae Kyaw Road, Pazundaung Township, Yangon.',
        website: invoice.business?.website || 'www.dpsmap.com',
        taxId: invoice.business?.taxId || 'Tel/Fax: (95-1) 245 230, 381 200',
        signatureName: invoice.business?.signatureName || 'For D.P.S Co.,Ltd.',
        signatureUrl: invoice.business?.signatureUrl
      },
      client: {
        name: '',
        email: '',
        phone: '',
        address: ''
      },
      items: [
        {
          id: 'item-init-1',
          description: '',
          quantity: 0,
          price: 0,
          taxRate: 0
        }
      ],
      payment: {
        bankName: invoice.payment?.bankName || '',
        accountName: invoice.payment?.accountName || '',
        accountNumber: invoice.payment?.accountNumber || '',
        routingNumber: invoice.payment?.routingNumber || '',
        swiftCode: invoice.payment?.swiftCode || '',
        paymentTerms: invoice.payment?.paymentTerms || 'Due upon receipt.',
        additionalNotes: invoice.payment?.additionalNotes || ''
      },
      design: invoice.design || DEFAULT_DESIGN,
      currency: invoice.currency || '$',
      globalTaxRate: invoice.globalTaxRate || 0,
      globalDiscountRate: invoice.globalDiscountRate || 0,
      shipping: invoice.shipping || 0,
      subtotal: 0,
      taxAmount: 0,
      discountAmount: 0,
      total: 0,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setInvoice(blankInvoice);
    triggerAlert(`Created a new blank ${documentType}. Ref: #${nextNum}`);
  };

  // Reset to sample preset data
  const handleResetToSample = () => {
    if (window.confirm('Are you sure you want to reset all current changes back to the sample corporate invoice?')) {
      setInvoice({
        ...DEFAULT_INVOICE,
        meta: {
          ...DEFAULT_INVOICE.meta,
          issueDate: getTodayDateTimeString(),
          dueDate: getDueDateTimeString(7)
        }
      });
      triggerAlert('Reset to corporate web agency sample!');
    }
  };

  // Direct Browser Printing Action
  const handlePrintDirect = async () => {
    setPrintLoading(true);
    triggerAlert('Saving to database before printing...');
    await handleSaveToDb();
    setTimeout(() => {
      window.print();
      setPrintLoading(false);
    }, 400);
  };

  // PDF Download Trigger utilizing html-to-image + jspdf
  const handleDownloadPDF = async () => {
    const element = document.getElementById('invoice-pdf-document');
    if (!element) {
      triggerAlert('Error: Invoice document preview element not found.');
      return;
    }

    setExporting(true);
    triggerAlert('Saving to database before generating PDF...');
    await handleSaveToDb();

    try {
      const isLandscape = documentType === 'voucher' || documentType === 'receipt';
      const isSticker = documentType === 'sticker';
      const width = element.offsetWidth || 1;
      const height = element.offsetHeight || 1;

      // Add helper exporting class to active element
      element.classList.add('pdf-exporting');

      // Create a temporary stylesheet to ensure print:hidden and border/shadow overrides are active
      const stylesheet = document.createElement('style');
      stylesheet.id = 'temp-pdf-export-styles';
      stylesheet.innerHTML = `
        /* Hide print-hidden and export-hidden elements when exporting */
        .print\\:hidden, [class*="print:hidden"], .export-hidden {
          display: none !important;
        }
        /* Style the main target sheet */
        #invoice-pdf-document {
          box-shadow: none !important;
          border: none !important;
          border-radius: 0 !important;
          background: #ffffff !important;
        }
        .sticker-sheet-grid {
          width: 174mm !important;
          height: 216mm !important;
          padding-top: 3mm !important;
          padding-bottom: 3mm !important;
          padding-left: 6.5mm !important;
          padding-right: 6.5mm !important;
          display: grid !important;
          grid-template-columns: 79mm 79mm !important;
          grid-template-rows: repeat(6, 33mm) !important;
          column-gap: 3mm !important;
          row-gap: 2.4mm !important;
          background: #ffffff !important;
          background-color: #ffffff !important;
          border: none !important;
          box-shadow: none !important;
          box-sizing: border-box !important;
        }
        .sticker-sheet-grid > div {
          width: 79mm !important;
          height: 33mm !important;
          padding: 2mm 3mm !important;
          box-sizing: border-box !important;
          border: none !important;
          background: transparent !important;
          background-color: transparent !important;
          box-shadow: none !important;
        }
        .empty-sticker-box {
          visibility: hidden !important;
          opacity: 0 !important;
          border: none !important;
          border-width: 0 !important;
          background: transparent !important;
          background-color: transparent !important;
          box-shadow: none !important;
        }
        /* Style inputs/textareas to appear as pure transparent text */
        #invoice-pdf-document input, #invoice-pdf-document textarea {
          border: none !important;
          background: transparent !important;
          box-shadow: none !important;
          outline: none !important;
        }
      `;
      document.head.appendChild(stylesheet);

      // Render the element to a PNG with high resolution (pixelRatio: 2)
      const imgData = await toPng(element, {
        quality: 0.98,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        cacheBust: true,
      });

      // Cleanup style overrides immediately
      stylesheet.remove();
      element.classList.remove('pdf-exporting');

      // Setup jsPDF document
      const pdf = new jsPDF({
        orientation: isLandscape ? 'landscape' : 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const imgWidth = isLandscape ? 297 : 210;
      const pdfHeight = isLandscape ? 210 : 297;
      let imgHeight = (height * imgWidth) / width;

      // Page-height scaling helper: if slightly over height limit, scale down to fit exactly on a single page
      const scaleThreshold = 50;
      if (imgHeight > pdfHeight && imgHeight <= pdfHeight + scaleThreshold) {
        imgHeight = pdfHeight;
      }

      if (imgHeight > pdfHeight) {
        // Multi-page document split rendering
        let heightLeft = imgHeight;
        let position = 0;
        const pageHeight = isLandscape ? 210 : 295;
        
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pageHeight;
        
        while (heightLeft > 1) { // 1mm buffer to avoid rendering a final blank page
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
          heightLeft -= pageHeight;
        }
      } else {
        // Render perfectly on a single page
        pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight, undefined, 'FAST');
      }

      // Save document
      const fileName = `${documentType.charAt(0).toUpperCase() + documentType.slice(1)}_${invoice.meta.invoiceNumber || 'Document'}.pdf`;
      pdf.save(fileName);
      triggerAlert('PDF exported successfully!');
    } catch (err) {
      console.error('Failed to export PDF:', err);
      // Fallback cleanup if error occurs before sheet removal
      const styleEl = document.getElementById('temp-pdf-export-styles');
      if (styleEl) styleEl.remove();
      alert('Error encountered while building high-resolution PDF document.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans select-none print:bg-white print:p-0">
      
      {/* App Header Bar */}
      <header id="app-header" className="bg-white border-b border-slate-200/80 sticky top-0 z-40 print:hidden shadow-sm shadow-slate-100/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-slate-900 text-white rounded-xl shadow-sm transition-transform hover:scale-[1.03] duration-200">
              <FileText size={18} className="stroke-[2.2]" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
                Invoice Generator
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">v1.2</span>
                {dbStatus.connected ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse"></span>
                    aaPanel Connected ({dbStatus.dbType.toUpperCase()})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-medium bg-amber-50 text-amber-700 border border-amber-200" title={dbStatus.connectionError || "No custom credentials configured"}>
                    <span className="w-1 h-1 rounded-full bg-amber-500"></span>
                    Local Sandbox Storage
                  </span>
                )}
              </h1>
              <p className="text-[10px] text-slate-400 font-medium">Professional-grade invoicing for modern businesses</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              id="btn-toggle-admin"
              onClick={() => setIsAdminOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-all shadow-sm active:scale-95 duration-150 cursor-pointer"
              title="Open Database Admin Panel"
            >
              <Database size={13} className="stroke-[2.2]" />
              <span>Database Records</span>
            </button>

            <button
              type="button"
              id="btn-new-document"
              onClick={handleNewInvoice}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-[#0a4b9b]/20 hover:border-[#0a4b9b]/40 text-[#0a4b9b] hover:bg-[#0a4b9b]/5 bg-white rounded-xl text-xs font-semibold transition-all shadow-sm active:scale-95 duration-150 cursor-pointer"
              title={`Start a blank ${documentType}`}
            >
              <FilePlus size={13} className="stroke-[2.2]" />
              <span>New {documentType.charAt(0).toUpperCase() + documentType.slice(1)}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container Viewport */}
      <main className={`flex-1 ${documentType === 'voucher' || documentType === 'receipt' ? 'max-w-6xl' : documentType === 'pos' ? 'max-w-lg' : documentType === 'sticker' ? 'max-w-2xl' : 'max-w-4xl'} w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col space-y-6 print:p-0 print:m-0 print:block transition-all duration-300`}>
        
        {/* Document Type Selector Bubbles */}
        <div id="document-type-selector" className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 bg-white border border-slate-200/80 p-2 rounded-2xl print:hidden shadow-sm">
          {[
            { id: 'invoice', label: 'Invoice', icon: FileText },
            { id: 'quote', label: 'Quote', icon: Scroll },
            { id: 'voucher', label: 'Voucher', icon: Ticket },
            { id: 'receipt', label: 'Receipt', icon: Receipt },
            { id: 'pos', label: 'POS Slip', icon: ShoppingBag },
            { id: 'sticker', label: 'Stickers', icon: Bookmark },
          ].map((type) => {
            const Icon = type.icon;
            const isActive = documentType === type.id;
            return (
              <div
                key={type.id}
                onClick={() => {
                  const newType = type.id as any;
                  setDocumentType(newType);
                  const targetNum = docNumbers[newType] || (
                    newType === 'invoice' ? '8888' :
                    newType === 'quote' ? '7777' :
                    newType === 'voucher' ? '1111' :
                    newType === 'receipt' ? '5555' :
                    newType === 'sticker' ? '9999' : '2222'
                  );

                  // Check if there is already an existing database record for this category with this document number
                  const savedDoc = db[newType]?.find((doc: any) => String(doc.meta?.invoiceNumber).trim() === String(targetNum).trim());
                  if (savedDoc) {
                    setInvoice(savedDoc);
                    setIsEditing(false);
                    triggerAlert(`Database record found for ${newType.toUpperCase()} #${targetNum} and automatically loaded!`);
                  } else {
                    setIsEditing(true);
                    setInvoice(prev => {
                      let updatedTerms = prev.payment?.paymentTerms || '';
                      const defaultInvoiceTerms = 'A - All currency in Kyats. We accept Cash, Bank Transfer.\nB - Balance must be paid within 7 days.\nC - Company reserve the right to charge interest of 3% per week if the balance is not paid within 7 days.';
                      const defaultQuoteTerms = 'A - All currency in Kyats. We accept Cash, Bank Transfer.\nB - Price validity 7 days\nC - 50% advance with firm order';
                      const defaultPosTerms = 'Thank you for shopping!\nExchange within 3 days with original receipt.\nNo cash refund.';
                      
                      if (newType === 'quote' && (updatedTerms === '' || updatedTerms === defaultInvoiceTerms || updatedTerms === defaultPosTerms)) {
                        updatedTerms = defaultQuoteTerms;
                      } else if (newType === 'invoice' && (updatedTerms === '' || updatedTerms === defaultQuoteTerms || updatedTerms === defaultPosTerms)) {
                        updatedTerms = defaultInvoiceTerms;
                      } else if (newType === 'pos' && (updatedTerms === '' || updatedTerms === defaultInvoiceTerms || updatedTerms === defaultQuoteTerms)) {
                        updatedTerms = defaultPosTerms;
                      }

                      // Ensure 1 item initialized by default for voucher when loaded empty
                      const defaultItems = (newType === 'voucher') ? [
                        {
                          id: 'item-init-1',
                          description: '',
                          quantity: 0,
                          price: 0,
                          taxRate: 0
                        }
                      ] : prev.items;
                      
                      return {
                        ...prev,
                        items: defaultItems,
                        meta: {
                          ...prev.meta,
                          invoiceNumber: targetNum
                        },
                        payment: {
                          ...prev.payment,
                          paymentTerms: updatedTerms
                        }
                      };
                    });
                    triggerAlert(`Switched to ${type.label} template!`);
                  }
                }}
                className={`flex-1 min-w-[155px] sm:min-w-[185px] flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-[0.98] duration-150 border cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900 ring-2 ring-slate-900/10'
                    : 'bg-white text-slate-600 hover:text-slate-900 border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Icon size={14} className={isActive ? 'text-indigo-400' : 'text-slate-400'} />
                  <span className="truncate">{type.label}</span>
                </div>
                
                {/* Editable Sequence/Current Number Badge */}
                <div 
                  className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-mono border transition-all select-all shrink-0 ${
                    isActive 
                      ? 'bg-slate-800 border-slate-700 text-white' 
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-slate-400 select-none scale-90">#</span>
                  <input
                    type="text"
                    value={docNumbers[type.id as keyof typeof docNumbers] || ''}
                    disabled={!isEditing}
                    onChange={(e) => {
                      const newVal = e.target.value;
                      setDocNumbers(prev => {
                        const updated = { ...prev, [type.id]: newVal };
                        localStorage.setItem('invoice_generator_doc_numbers', JSON.stringify(updated));
                        return updated;
                      });
                      if (isActive) {
                        const savedDoc = db[documentType]?.find((doc: any) => String(doc.meta?.invoiceNumber).trim() === newVal.trim());
                        if (savedDoc) {
                          setInvoice(savedDoc);
                          setIsEditing(false);
                          triggerAlert(`Database record found for #${newVal} and automatically loaded!`);
                        } else {
                          setIsEditing(true);
                          setInvoice(prev => ({
                            ...prev,
                            meta: {
                              ...prev.meta,
                              invoiceNumber: newVal
                            }
                          }));
                        }
                      }
                    }}
                    className={`w-11 text-center bg-transparent border-none p-0 focus:outline-none focus:ring-0 font-bold ${
                      isActive ? 'text-white' : 'text-slate-700'
                    }`}
                    title="Click to edit sequence starting number"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Customer Information Quick Form */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl print:hidden shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <span className="p-1 bg-[#0a4b9b]/10 text-[#0a4b9b] rounded">
              <User size={14} className="stroke-[2.5]" />
            </span>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Quick Customer Information (Automatically fills all categories)</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Customer / Client Name</label>
              <input
                type="text"
                value={invoice.client?.name || ''}
                disabled={!isEditing}
                onChange={(e) => {
                  setInvoice(prev => ({
                    ...prev,
                    client: { ...prev.client, name: e.target.value }
                  }));
                }}
                className={`w-full text-xs font-semibold px-3 py-2 border rounded-xl outline-none transition-all ${
                  !isEditing 
                    ? 'bg-slate-50 border-slate-150 text-slate-500 cursor-not-allowed pointer-events-none' 
                    : 'bg-white border-slate-200 hover:border-slate-300 focus:border-[#0a4b9b] focus:ring-1 focus:ring-[#0a4b9b]/10'
                }`}
                placeholder="e.g. U Mya / Myanmar Trading"
              />
            </div>
            <div className="flex flex-col gap-1.5 md:col-span-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Phone Number</label>
              <input
                type="text"
                value={invoice.client?.phone || ''}
                disabled={!isEditing}
                onChange={(e) => {
                  setInvoice(prev => ({
                    ...prev,
                    client: { ...prev.client, phone: e.target.value }
                  }));
                }}
                className={`w-full text-xs font-semibold px-3 py-2 border rounded-xl outline-none transition-all ${
                  !isEditing 
                    ? 'bg-slate-50 border-slate-150 text-slate-500 cursor-not-allowed pointer-events-none' 
                    : 'bg-white border-slate-200 hover:border-slate-300 focus:border-[#0a4b9b] focus:ring-1 focus:ring-[#0a4b9b]/10'
                }`}
                placeholder="e.g. 09-774204020"
              />
            </div>
            <div className="flex flex-col gap-1.5 md:col-span-3">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Address</label>
              <textarea
                value={invoice.client?.address || ''}
                disabled={!isEditing}
                onChange={(e) => {
                  setInvoice(prev => ({
                    ...prev,
                    client: { ...prev.client, address: e.target.value }
                  }));
                }}
                rows={2}
                className={`w-full text-xs font-semibold px-3 py-2 border rounded-xl outline-none transition-all resize-y ${
                  !isEditing 
                    ? 'bg-slate-50 border-slate-150 text-slate-500 cursor-not-allowed pointer-events-none' 
                    : 'bg-white border-slate-200 hover:border-slate-300 focus:border-[#0a4b9b] focus:ring-1 focus:ring-[#0a4b9b]/10'
                }`}
                placeholder="e.g. Room No.307, Yae Kyaw Road, Yangon"
              />
            </div>
          </div>
        </div>

        {/* Virtual Document Paper & Actions Toolbar */}
        <section id="preview-column" className="w-full flex flex-col space-y-4 print:p-0 print:m-0 print:block">
          
          {/* Action Sticky Control Toolbar */}
          <div 
            id="control-toolbar" 
            className="bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 sticky top-20 z-30 print:hidden transition-all duration-300"
          >
            <div className="flex items-center gap-2 pl-1">
              <span className={`flex h-2 w-2 rounded-full animate-pulse ${isEditing ? 'bg-amber-500' : 'bg-emerald-500'}`} />
              <span className="text-xs font-bold text-slate-700 tracking-tight">
                {isEditing ? (
                  `✏️ Editing ${documentType.charAt(0).toUpperCase() + documentType.slice(1)} Mode (Changes Allowed)`
                ) : (
                  `🔒 View Only ${documentType.charAt(0).toUpperCase() + documentType.slice(1)} Mode (Saved/Locked)`
                )}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              {/* Edit Mode Toggle Button */}
              {isEditing ? (
                <button
                  type="button"
                  id="btn-action-lock"
                  onClick={() => setIsEditing(false)}
                  className="flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold text-slate-700 transition-all shadow-sm cursor-pointer active:scale-95 duration-150"
                  title="Lock fields and enter View Only Mode"
                >
                  <Lock size={13} className="stroke-[2.2] text-slate-500" />
                  <span>Lock & View</span>
                </button>
              ) : (
                <button
                  type="button"
                  id="btn-action-edit"
                  onClick={() => setIsEditing(true)}
                  className="flex items-center justify-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 border border-amber-500 hover:border-amber-600 rounded-xl text-xs font-bold text-white transition-all shadow-sm cursor-pointer active:scale-95 duration-150"
                  title="Unlock document to allow direct field editing"
                >
                  <Edit2 size={13} className="stroke-[2.2] text-white" />
                  <span>Edit Document</span>
                </button>
              )}

              {/* Directly Print Button */}
              <button
                type="button"
                id="btn-action-print"
                onClick={handlePrintDirect}
                disabled={printLoading}
                className="flex items-center justify-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold text-slate-700 transition-all shadow-sm cursor-pointer disabled:opacity-50 active:scale-95 duration-150"
              >
                <Printer size={13} className="stroke-[2.2]" />
                <span>{printLoading ? 'Preparing...' : 'Print Direct'}</span>
              </button>

              {/* Save to Database Button */}
              <button
                type="button"
                id="btn-action-save-db"
                onClick={handleSaveToDb}
                className="flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm hover:shadow-md cursor-pointer active:scale-95 duration-150"
                title={`Save current ${documentType} to the database`}
              >
                <Save size={13} className="stroke-[2.2]" />
                <span>Save to Database</span>
              </button>

              {/* PDF Download Button */}
              <button
                type="button"
                id="btn-action-download-pdf"
                onClick={handleDownloadPDF}
                disabled={exporting}
                className="flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0a4b9b] hover:bg-[#073670] text-white rounded-xl text-xs font-bold transition-all shadow-sm hover:shadow-md cursor-pointer disabled:opacity-50 active:scale-95 duration-150"
              >
                <Download size={13} className="stroke-[2.2]" />
                <span>{exporting ? 'Generating...' : 'Download PDF'}</span>
              </button>
            </div>
          </div>

          {/* Virtual Paper Canvas */}
          <InvoicePreview invoice={invoice} onChange={handleUpdateInvoice} documentType={documentType} isReadOnly={!isEditing} />
          
        </section>
      </main>

      {/* Slide-out Status Alert Toast notifications */}
      {isAlertActive && (
        <div 
          id="system-toast-alert"
          className="fixed bottom-6 right-6 bg-slate-900 text-white px-4 py-3.5 rounded-xl shadow-xl border border-slate-800 flex items-center gap-2.5 text-xs font-semibold z-50 animate-fade-in print:hidden"
        >
          <div className="p-1 bg-emerald-500 text-slate-950 rounded-lg">
            <Sparkles size={13} className="stroke-[2.5]" />
          </div>
          <span className="text-slate-100">{alertMessage}</span>
        </div>
      )}

      {/* Admin Panel Modal Overlay */}
      <AdminPanel
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        db={db}
        onLoadDocument={handleLoadDocument}
        onDeleteDocument={handleDeleteDocument}
        activeDocumentType={documentType}
        dbStatus={dbStatus}
        onRefreshDb={fetchDbAndStatus}
      />

      {/* Page Footer */}
      <footer className="bg-slate-50 border-t border-slate-100 py-8 mt-16 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-1.5">
          <p className="text-[11px] font-bold text-slate-500 tracking-tight">Invoice Generator &bull; Built with Professional Precision</p>
          <p className="text-[10px] text-slate-400 font-medium">Safe client-side local sandbox storage &bull; Complete PDF vector rasterization &bull; No cookies</p>
        </div>
      </footer>
      
      
    </div>
  );
}
