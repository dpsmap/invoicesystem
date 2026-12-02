import React, { useRef, useEffect } from 'react';
import { Invoice, InvoiceItem } from '../types';
import { Sparkles, Trash2, Plus, Upload, Printer } from 'lucide-react';
const dpsLogo = new URL('../assets/images/DPS.png', import.meta.url).href;

interface AutoResizeTextareaProps {
  value: string;
  onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  className?: string;
  placeholder?: string;
  readOnly?: boolean;
  disabled?: boolean;
}

function AutoResizeTextarea({ value, onChange, className, placeholder, readOnly, disabled }: AutoResizeTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight + 4}px`;
    }
  };

  useEffect(() => {
    adjustHeight();
    const timer = setTimeout(adjustHeight, 50);
    return () => clearTimeout(timer);
  }, [value]);

  return (
    <textarea
      ref={textareaRef}
      value={value}
      placeholder={placeholder}
      onChange={(e) => {
        if (onChange) onChange(e);
        adjustHeight();
      }}
      readOnly={readOnly}
      disabled={disabled}
      className={`${className || ''} resize-none overflow-hidden`}
      style={{ overflow: 'hidden', resize: 'none' }}
      rows={1}
    />
  );
}

interface InlineEditableSpanProps {
  value: string;
  onChange: (newValue: string) => void;
  className?: string;
  placeholder?: string;
  isReadOnly?: boolean;
}

function InlineEditableSpan({ value, onChange, className, placeholder, isReadOnly = false }: InlineEditableSpanProps) {
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (spanRef.current && spanRef.current.innerText !== value) {
      spanRef.current.innerText = value;
    }
  }, [value]);

  return (
    <span
      ref={spanRef}
      contentEditable={!isReadOnly}
      suppressContentEditableWarning
      onBlur={(e) => {
        onChange(e.currentTarget.innerText);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
        }
      }}
      className={className}
      placeholder={placeholder}
    />
  );
}

interface InvoicePreviewProps {
  invoice: Invoice;
  onChange?: (updatedInvoice: Invoice) => void;
  containerId?: string;
  documentType?: 'invoice' | 'quote' | 'voucher' | 'receipt' | 'pos' | 'sticker';
  isReadOnly?: boolean;
}

export default function InvoicePreview({ 
  invoice, 
  onChange, 
  containerId = "invoice-pdf-document",
  documentType = 'invoice',
  isReadOnly = false
}: InvoicePreviewProps) {
  const { meta, business, client, items, payment, design, currency, globalTaxRate, globalDiscountRate, shipping, subtotal, taxAmount, discountAmount, total } = invoice;
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Custom resize state and observer for sticker preview scaling
  const previewOuterRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = React.useState<number>(0);

  useEffect(() => {
    const el = previewOuterRef.current;
    if (!el) return;

    const handleResize = () => {
      if (el) {
        setContainerWidth(el.getBoundingClientRect().width);
      }
    };

    handleResize();

    const observer = new ResizeObserver((entries) => {
      for (let entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });

    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);

  const scale = (documentType === 'sticker' && containerWidth > 0)
    ? Math.min(1, (containerWidth - 32) / 794)
    : 1;

  // Dynamic print styling for page landscape/custom setup
  useEffect(() => {
    const isLandscape = documentType === 'voucher' || documentType === 'receipt';
    const isPos = documentType === 'pos';
    const isSticker = documentType === 'sticker';
    let styleEl = document.getElementById('print-page-orientation-style');
    
    if (isLandscape) {
      if (styleEl) styleEl.remove();
      styleEl = document.createElement('style');
      styleEl.id = 'print-page-orientation-style';
      styleEl.innerHTML = `@media print { @page { size: A4 landscape; margin: 0; } }`;
      document.head.appendChild(styleEl);
    } else if (isPos) {
      if (styleEl) styleEl.remove();
      styleEl = document.createElement('style');
      styleEl.id = 'print-page-orientation-style';
      styleEl.innerHTML = `@media print { @page { size: 80mm auto; margin: 0; } }`;
      document.head.appendChild(styleEl);
    } else if (isSticker) {
      if (styleEl) styleEl.remove();
      styleEl = document.createElement('style');
      styleEl.id = 'print-page-orientation-style';
      styleEl.innerHTML = `
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          body {
            background: #ffffff !important;
            background-color: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .sticker-scale-wrapper {
            width: auto !important;
            height: auto !important;
            transform: none !important;
            overflow: visible !important;
          }
          #invoice-pdf-document {
            width: 210mm !important;
            height: 297mm !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            background: #ffffff !important;
            background-color: #ffffff !important;
            box-shadow: none !important;
            box-sizing: border-box !important;
          }
          .sticker-sheet-grid {
            width: 210mm !important;
            height: 297mm !important;
            padding-top: 4.1mm !important;
            padding-bottom: 4.1mm !important;
            padding-left: 7.8mm !important;
            padding-right: 7.8mm !important;
            display: grid !important;
            grid-template-columns: 95.4mm 95.4mm !important;
            grid-template-rows: repeat(6, 45.4mm) !important;
            column-gap: 3.6mm !important;
            row-gap: 3.3mm !important;
            background: #ffffff !important;
            background-color: #ffffff !important;
            border: none !important;
            box-shadow: none !important;
            box-sizing: border-box !important;
          }
          /* Remove borders, backgrounds, and shadows from all sticker boxes when printing */
          .sticker-sheet-grid > div {
            width: 95.4mm !important;
            height: 45.4mm !important;
            padding: 2.5mm 4mm !important;
            box-sizing: border-box !important;
            border: none !important;
            border-color: transparent !important;
            background: transparent !important;
            background-color: transparent !important;
            box-shadow: none !important;
          }
          .empty-sticker-box {
            visibility: hidden !important;
            opacity: 0 !important;
            border: none !important;
            background: transparent !important;
            box-shadow: none !important;
          }
        }
      `;
      document.head.appendChild(styleEl);
    } else {
      if (styleEl) {
        styleEl.remove();
      }
    }

    return () => {
      const el = document.getElementById('print-page-orientation-style');
      if (el) el.remove();
    };
  }, [documentType]);

  // Helper to update fields
  const updateMeta = (field: string, value: any) => {
    if (!onChange) return;
    onChange({
      ...invoice,
      meta: { ...invoice.meta, [field]: value }
    });
  };

  const updateBusiness = (field: string, value: any) => {
    if (!onChange) return;
    onChange({
      ...invoice,
      business: { ...invoice.business, [field]: value }
    });
  };

  const updateClient = (field: string, value: any) => {
    if (!onChange) return;
    onChange({
      ...invoice,
      client: { ...invoice.client, [field]: value }
    });
  };

  const updatePayment = (field: string, value: any) => {
    if (!onChange) return;
    onChange({
      ...invoice,
      payment: { ...invoice.payment, [field]: value }
    });
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    if (!onChange) return;
    const updatedItems = [...items];
    let parsedVal = value;
    if (field === 'quantity' || field === 'price' || field === 'taxRate') {
      if (value === '' || value === '-') {
        parsedVal = value;
      } else {
        const num = Number(value);
        parsedVal = isNaN(num) ? value : num;
      }
    }
    
    if (!updatedItems[index]) {
      updatedItems[index] = {
        id: `item-${Date.now()}`,
        description: '',
        quantity: 1,
        price: 0,
        taxRate: 0
      };
    }
    
    updatedItems[index] = {
      ...updatedItems[index],
      [field]: parsedVal
    };
    
    recalculate(updatedItems);
  };

  const deleteItem = (index: number) => {
    if (!onChange) return;
    const updatedItems = items.filter((_, idx) => idx !== index);
    recalculate(updatedItems);
  };

  const addNewItem = () => {
    if (!onChange) return;
    const newItem: InvoiceItem = {
      id: `item-${Date.now()}`,
      description: '',
      quantity: 1,
      price: 0,
      taxRate: 0
    };
    recalculate([...items, newItem]);
  };

  const recalculate = (updatedItems: InvoiceItem[]) => {
    if (!onChange) return;
    let subtotalVal = 0;
    let itemsTaxVal = 0;

    updatedItems.forEach(item => {
      const q = parseFloat(item.quantity as any) || 0;
      const p = parseFloat(item.price as any) || 0;
      const lineTotal = q * p;
      subtotalVal += lineTotal;
      if (item.taxRate > 0) {
        itemsTaxVal += lineTotal * (item.taxRate / 100);
      }
    });

    const discountVal = subtotalVal * (globalDiscountRate / 100);
    const taxableVal = subtotalVal - discountVal;
    const globalTaxVal = taxableVal * (globalTaxRate / 100);
    const taxVal = itemsTaxVal + globalTaxVal;
    
    const totalVal = subtotalVal - discountVal + taxVal + shipping;

    onChange({
      ...invoice,
      items: updatedItems,
      subtotal: Math.round(subtotalVal * 100) / 100,
      taxAmount: Math.round(taxVal * 100) / 100,
      discountAmount: Math.round(discountVal * 100) / 100,
      total: Math.round(totalVal * 100) / 100
    });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!onChange || !e.target.files?.[0]) return;
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        updateBusiness('logoUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Resolve Font Style Class
  const getFontClass = () => {
    switch (design.fontStyle) {
      case 'font-serif': return 'font-serif';
      case 'font-mono': return 'font-mono';
      case 'font-display': return 'font-sans tracking-tight';
      default: return 'font-sans';
    }
  };

  // Helper for rendering custom wave inside headers
  const WaveBackground = () => {
    if (!design.showHeaderWave) return null;
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-[0.06] mix-blend-overlay">
        <svg viewBox="0 0 1440 320" className="w-full h-full object-cover">
          <path 
            fill={design.primaryColor} 
            d="M0,96L48,112C96,128,192,160,288,186.7C384,213,480,235,576,218.7C672,203,768,149,864,138.7C960,128,1056,160,1152,165.3C1248,171,1344,149,1392,138.7L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
          ></path>
        </svg>
      </div>
    );
  };

  const isSticker = documentType === 'sticker';
  const hasScaling = isSticker && scale < 1;

  return (
    <div 
      ref={previewOuterRef}
      className={`w-full overflow-x-auto p-2 md:p-4 flex justify-center bg-slate-100/50 rounded-2xl border border-slate-200/50 ${getFontClass()}`}
    >
      <div
        className="sticker-scale-wrapper shrink-0 print:w-auto print:h-auto print:overflow-visible"
        style={hasScaling ? {
          width: `${794 * scale}px`,
          height: `${1123 * scale}px`,
          overflow: 'hidden',
        } : undefined}
      >
        {/* 
          A4 Document Wrapper 
          Utilizes direct inline styles for colors to carry through completely during html2canvas PDF rendering.
        */}
        <div
          id={containerId}
          className={`${isReadOnly ? 'is-readonly' : ''} ${
            documentType === 'voucher' || documentType === 'receipt'
              ? 'w-[297mm] min-h-[210mm] p-[8mm] landscape-print-active'
              : documentType === 'pos'
              ? 'w-[80mm] min-h-[140mm] p-[4mm] pos-print-active font-mono text-[10px]'
              : documentType === 'sticker'
              ? 'w-[210mm] h-[297mm] p-0 overflow-hidden sticker-print-active'
              : design.templateId === 'dps'
              ? 'w-[210mm] min-h-[297mm] p-[8mm]'
              : 'w-[210mm] min-h-[297mm] p-[12mm]'
          } bg-white text-slate-800 shadow-xl relative flex flex-col justify-between shrink-0 border border-slate-200 print:shadow-none print:border-none print:p-0 transition-all duration-300`}
          style={{ 
            color: design.textColor,
            ...(hasScaling ? {
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            } : {})
          }}
        >
        {documentType === 'voucher' || documentType === 'receipt' ? (
          <div className="grid grid-cols-2 gap-[3mm] h-full relative w-full flex-1">
            {/* Center Dotted Divider Line (Cut line) */}
            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 border-l border-dashed border-slate-300 pointer-events-none print:border-slate-300 flex items-center justify-center">
              <span className="bg-white text-[8px] px-1 py-0.5 rounded border border-slate-200/80 text-slate-400 font-mono rotate-90 print:hidden select-none tracking-wider scale-90">CUT</span>
            </div>

            {/* Left Copy */}
            <div className="flex flex-col justify-between h-full pr-0.5">
              <VoucherOrReceiptSlip 
                invoice={invoice} 
                onChange={onChange} 
                type={documentType === 'voucher' ? 'voucher' : 'receipt'} 
                copyLabel="Customer Copy" 
                isReadOnly={isReadOnly}
              />
            </div>

            {/* Right Copy */}
            <div className="flex flex-col justify-between h-full pl-0.5">
              <VoucherOrReceiptSlip 
                invoice={invoice} 
                onChange={onChange} 
                type={documentType === 'voucher' ? 'voucher' : 'receipt'} 
                copyLabel="Office Copy" 
                isReadOnly={isReadOnly}
              />
            </div>
          </div>
        ) : documentType === 'pos' ? (
          <PosReceiptSlip invoice={invoice} onChange={onChange} />
        ) : documentType === 'sticker' ? (
          <StickersSheet invoice={invoice} onChange={onChange} />
        ) : (
          <div className="flex flex-col h-full justify-between">
            <div>
          {/* ========================================================= */}
          {/* TEMPLATE: MODERN (Sleek professional layout with accents) */}
          {/* ========================================================= */}
          {design.templateId === 'modern' && (
            <div className="space-y-6">
              {/* Header block with company accent bg */}
              <div 
                className="relative p-6 rounded-xl text-white flex justify-between items-center overflow-hidden"
                style={{ backgroundColor: design.primaryColor }}
              >
                <WaveBackground />
                <div className="z-10 flex items-center gap-4">
                  {business.logoUrl ? (
                    <img 
                      src={business.logoUrl} 
                      alt={business.name} 
                      className="h-16 w-auto max-w-[150px] object-contain rounded bg-white p-1" 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-white/15 flex items-center justify-center border border-white/20">
                      <BuildingIcon color="#ffffff" size={24} />
                    </div>
                  )}
                  <div>
                    <h1 className="text-xl font-bold tracking-tight uppercase">{business.name}</h1>
                    <p className="text-xs text-white/85 mt-0.5">{business.website}</p>
                  </div>
                </div>
                <div className="z-10 text-right">
                  <span className="text-2xl font-black tracking-wider uppercase opacity-90 block">
                    {documentType === 'quote' ? 'QUOTATION' : 'INVOICE'}
                  </span>
                  <span className="text-sm font-semibold opacity-80 font-mono">#{meta.invoiceNumber}</span>
                </div>
              </div>

              {/* Company & Client address details */}
              <div className="grid grid-cols-2 gap-8 text-xs">
                <div>
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Issued By</h3>
                  <p className="font-bold text-slate-800 text-sm">{business.name}</p>
                  <p className="mt-1 whitespace-pre-line text-slate-500 leading-relaxed">{business.address}</p>
                  {business.phone && <p className="mt-1 text-slate-500">Phone: {business.phone}</p>}
                  {business.email && <p className="mt-0.5 text-slate-500">Email: {business.email}</p>}
                  {business.taxId && <p className="mt-1 text-slate-500 font-mono">Tax ID: {business.taxId}</p>}
                </div>
                <div className="text-right flex flex-col items-end">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Billed To</h3>
                  <p className="font-bold text-slate-800 text-sm">{client.name}</p>
                  {client.clientId && <p className="text-[10px] font-mono text-slate-400">Client ID: {client.clientId}</p>}
                  <p className="mt-1 whitespace-pre-line text-slate-500 leading-relaxed text-right">{client.address}</p>
                  {client.phone && <p className="mt-1 text-slate-500">Phone: {client.phone}</p>}
                  {client.email && <p className="mt-0.5 text-slate-500">Email: {client.email}</p>}
                </div>
              </div>

              {/* Invoice meta markers (dates, po number) */}
              <div 
                className="grid grid-cols-4 gap-4 p-3.5 rounded-lg text-xs"
                style={{ backgroundColor: `${design.primaryColor}0c` }} // 5% opacity
              >
                <div>
                  <span className="block text-[10px] text-slate-400 uppercase font-semibold">{documentType === 'quote' ? 'Quote Date' : 'Invoice Date'}</span>
                  <span className="font-semibold text-slate-700 font-mono">{meta.issueDate}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 uppercase font-semibold">Payment Due</span>
                  <span className="font-semibold text-slate-700 font-mono">{meta.dueDate}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 uppercase font-semibold">Purchase Order</span>
                  <span className="font-semibold text-slate-700 font-mono">{meta.poNumber || 'N/A'}</span>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] text-slate-400 uppercase font-semibold">Total Amount Due</span>
                  <span className="font-bold text-sm" style={{ color: design.accentColor }}>
                    {currency}{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TEMPLATE: MINIMALIST (Ultra clean, spacious and elegant) */}
          {/* ========================================================= */}
          {design.templateId === 'minimalist' && (
            <div className="space-y-6">
              <div className="flex justify-between items-start border-b border-slate-100 pb-6">
                <div>
                  {business.logoUrl ? (
                    <img 
                      src={business.logoUrl} 
                      alt={business.name} 
                      className="h-12 w-auto max-w-[140px] object-contain mb-3" 
                      referrerPolicy="no-referrer"
                    />
                  ) : null}
                  <h1 className="text-lg font-bold text-slate-800 tracking-tight uppercase">{business.name}</h1>
                  <p className="text-xs text-slate-400 mt-0.5 font-mono">{business.website}</p>
                </div>
                <div className="text-right">
                  <h2 className="text-3xl font-light tracking-widest text-slate-300 uppercase mb-1">
                    {documentType === 'quote' ? 'QUOTATION' : 'INVOICE'}
                  </h2>
                  <p className="text-xs font-semibold text-slate-500">{documentType === 'quote' ? 'Quote Ref:' : 'Invoice Ref:'} <span className="font-mono text-slate-800">#{meta.invoiceNumber}</span></p>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">Date: {meta.issueDate}</p>
                  <p className="text-xs text-slate-400 font-mono">Due: {meta.dueDate}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 text-xs pt-2">
                <div>
                  <h3 className="text-[10px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100 pb-1 mb-2">Sender</h3>
                  <p className="font-bold text-slate-800">{business.name}</p>
                  <p className="mt-1 whitespace-pre-line text-slate-500 leading-relaxed">{business.address}</p>
                  {business.phone && <p className="mt-0.5 text-slate-400">Phone: {business.phone}</p>}
                  {business.email && <p className="text-slate-400">Email: {business.email}</p>}
                </div>
                <div className="text-right flex flex-col items-end">
                  <h3 className="text-[10px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-100 pb-1 mb-2 w-full">Bill To</h3>
                  <p className="font-bold text-slate-800">{client.name}</p>
                  <p className="mt-1 whitespace-pre-line text-slate-500 leading-relaxed text-right">{client.address}</p>
                  {client.phone && <p className="mt-0.5 text-slate-400">Phone: {client.phone}</p>}
                  {client.email && <p className="text-slate-400">Email: {client.email}</p>}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TEMPLATE: CREATIVE (Stylish colored block layout)         */}
          {/* ========================================================= */}
          {design.templateId === 'creative' && (
            <div className="space-y-6">
              {/* Colored header strip */}
              <div className="-mx-[16mm] -mt-[16mm] h-5" style={{ backgroundColor: design.primaryColor }} />

              <div className="flex justify-between items-center bg-slate-50 p-6 rounded-xl border border-slate-200/50 relative overflow-hidden">
                <WaveBackground />
                <div className="z-10 flex items-center gap-4">
                  {business.logoUrl ? (
                    <img 
                      src={business.logoUrl} 
                      alt={business.name} 
                      className="h-14 w-auto max-w-[140px] object-contain rounded bg-white p-1 shadow-sm" 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: design.accentColor }}>
                      <BuildingIcon color="#ffffff" size={24} />
                    </div>
                  )}
                  <div>
                    <h1 className="text-lg font-black uppercase tracking-tight text-slate-800">{business.name}</h1>
                    <p className="text-xs font-semibold font-mono" style={{ color: design.accentColor }}>{business.website}</p>
                  </div>
                </div>

                <div className="z-10 text-right bg-white px-4 py-2 rounded-lg border border-slate-200/50 shadow-sm">
                  <span className="text-[10px] font-bold text-slate-400 block tracking-widest uppercase">
                    {documentType === 'quote' ? 'QUOTATION NO.' : 'INVOICE NO.'}
                  </span>
                  <span className="text-base font-black font-mono text-slate-800">#{meta.invoiceNumber}</span>
                </div>
              </div>

              {/* Creative Layout Grid */}
              <div className="grid grid-cols-3 gap-6 text-xs">
                {/* Details Column 1 */}
                <div className="col-span-2 space-y-4">
                  <div>
                    <h3 className="text-[10px] font-black uppercase tracking-widest mb-1.5" style={{ color: design.accentColor }}>Bill To Client</h3>
                    <p className="font-bold text-slate-800 text-sm">{client.name}</p>
                    <p className="mt-1 whitespace-pre-line text-slate-500 leading-relaxed">{client.address}</p>
                    {client.phone && <p className="mt-0.5 text-slate-400">Phone: {client.phone}</p>}
                    {client.email && <p className="text-slate-400">Email: {client.email}</p>}
                  </div>
                  <div>
                    <h3 className="text-[10px] font-black uppercase tracking-widest mb-1.5" style={{ color: design.accentColor }}>Your Service Provider</h3>
                    <p className="font-semibold text-slate-700">{business.name}</p>
                    <p className="text-slate-500 mt-0.5 whitespace-pre-line leading-relaxed">{business.address}</p>
                  </div>
                </div>

                {/* Details Column 2 */}
                <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-200/40 space-y-3 h-fit">
                  <div>
                    <span className="text-[10px] block font-bold text-slate-400 uppercase">Issue Date</span>
                    <span className="font-semibold text-slate-700 font-mono">{meta.issueDate}</span>
                  </div>
                  <div>
                    <span className="text-[10px] block font-bold text-slate-400 uppercase">Due Date</span>
                    <span className="font-semibold text-slate-700 font-mono">{meta.dueDate}</span>
                  </div>
                  <div>
                    <span className="text-[10px] block font-bold text-slate-400 uppercase">PO Ref</span>
                    <span className="font-semibold text-slate-700 font-mono">{meta.poNumber || 'N/A'}</span>
                  </div>
                  <div className="border-t border-slate-200/60 pt-2">
                    <span className="text-[10px] block font-bold text-slate-400 uppercase">{documentType === 'quote' ? 'Total Quote' : 'Total Invoice'}</span>
                    <span className="font-bold text-base font-mono" style={{ color: design.primaryColor }}>
                      {currency}{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TEMPLATE: MONOSPACE (Industrial dashed layout look)      */}
          {/* ========================================================= */}
          {design.templateId === 'monospace' && (
            <div className="space-y-6 font-mono text-xs">
              <div className="border-2 border-dashed border-slate-800 p-4 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold block">// BUSINESS NAME</span>
                    <span className="text-sm font-bold text-slate-800 uppercase">{business.name}</span>
                    <p className="mt-1 whitespace-pre-line text-slate-500">{business.address}</p>
                    <p className="mt-1">WEB: {business.website}</p>
                    {business.taxId && <p>TAX: {business.taxId}</p>}
                  </div>
                  <div className="text-right">
                    <h1 className="text-xl font-bold tracking-tighter text-slate-800 border-b-2 border-slate-800 pb-1 mb-2">
                      {documentType === 'quote' ? 'QUOTATION_REPORT' : 'INVOICE_REPORT'}
                    </h1>
                    <p>NUMBER: <span className="font-bold">{meta.invoiceNumber}</span></p>
                    <p>ISSUE_DATE: {meta.issueDate}</p>
                    <p>DUE_DATE: {meta.dueDate}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-dashed border-slate-300 pt-3">
                  <div>
                    <span className="text-slate-400 text-[10px] font-bold block">// CLIENT INFO</span>
                    <p className="font-bold text-slate-800">{client.name}</p>
                    <p className="whitespace-pre-line text-slate-500 mt-1">{client.address}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 text-[10px] font-bold block">// REFERENCE</span>
                    <p>PO_NUMBER: {meta.poNumber || 'NONE'}</p>
                    {client.clientId && <p>CLIENT_ID: {client.clientId}</p>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TEMPLATE: CLASSIC (Traditional serif double-rule corporate) */}
          {/* ========================================================= */}
          {design.templateId === 'classic' && (
            <div className="space-y-6">
              <div className="text-center border-b-4 border-double border-slate-800 pb-4">
                {business.logoUrl ? (
                  <img 
                    src={business.logoUrl} 
                    alt={business.name} 
                    className="h-14 w-auto object-contain mx-auto mb-2" 
                    referrerPolicy="no-referrer"
                  />
                ) : null}
                <h1 className="text-2xl font-serif font-black text-slate-800 uppercase tracking-wide">{business.name}</h1>
                <p className="text-[11px] uppercase tracking-widest text-slate-400 mt-1">{business.website} &bull; {business.email}</p>
              </div>

              <div className="text-center my-4">
                <h2 className="text-xl font-serif tracking-widest text-slate-800 font-bold uppercase mb-1">
                  {documentType === 'quote' ? 'QUOTATION' : 'INVOICE'}
                </h2>
                <div className="h-0.5 bg-slate-800 w-12 mx-auto" />
              </div>

              <div className="grid grid-cols-2 gap-8 text-xs pt-1">
                <div className="border-r border-slate-100 pr-4">
                  <h3 className="font-serif font-bold text-slate-800 uppercase tracking-wider mb-2 border-b border-slate-200 pb-0.5">Sender Profile</h3>
                  <p className="font-bold text-slate-800 text-sm">{business.name}</p>
                  <p className="mt-1 whitespace-pre-line text-slate-500 leading-relaxed">{business.address}</p>
                  {business.phone && <p className="mt-1 text-slate-500">Tel: {business.phone}</p>}
                  {business.taxId && <p className="mt-0.5 text-slate-500 font-mono">Tax Reference: {business.taxId}</p>}
                </div>
                <div className="pl-4">
                  <h3 className="font-serif font-bold text-slate-800 uppercase tracking-wider mb-2 border-b border-slate-200 pb-0.5">Client Billing</h3>
                  <p className="font-bold text-slate-800 text-sm">{client.name}</p>
                  <p className="mt-1 whitespace-pre-line text-slate-500 leading-relaxed">{client.address}</p>
                  {client.phone && <p className="mt-1 text-slate-500">Tel: {client.phone}</p>}
                  
                  <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-2 text-[10px]">
                    <div>
                      <span className="font-bold block text-slate-400 uppercase">{documentType === 'quote' ? 'Quote No:' : 'Inv Number:'}</span>
                      <span className="font-mono">{meta.invoiceNumber}</span>
                    </div>
                    <div>
                      <span className="font-bold block text-slate-400 uppercase">Due Date:</span>
                      <span className="font-mono">{meta.dueDate}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TEMPLATE: MYANMAR MAP DPS BLUEPRINT                       */}
          {/* ========================================================= */}
          {design.templateId === 'dps' && (
            <div className="space-y-2.5 font-sans text-[12.5px]">
              {/* Company Info Row */}
              <div className="flex items-center justify-between">
                {/* Logo representation */}
                <div 
                  className={`flex flex-col items-center shrink-0 bg-white p-1 relative group rounded-lg transition-all ${isReadOnly ? 'cursor-default pointer-events-none' : 'cursor-pointer border border-transparent hover:border-slate-200 hover:shadow-sm'}`}
                  onClick={() => !isReadOnly && fileInputRef.current?.click()}
                  title={isReadOnly ? undefined : "Click to upload logo"}
                >
                  <img
                    src={business.logoUrl || dpsLogo}
                    alt="Logo"
                    className="w-28 h-18 object-contain"
                    referrerPolicy="no-referrer"
                  />
                  {!isReadOnly && (
                    <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white text-[10px] font-bold rounded-lg transition-opacity print:hidden">
                      <Upload size={16} className="mb-0.5" />
                      <span>Upload Logo</span>
                    </div>
                  )}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleLogoUpload}
                    accept="image/*"
                    className="hidden"
                  />
                </div>

                {/* Company Text */}
                <div className="flex-1 pl-5 text-[#0a4b9b] font-sans">
                  <h1 className="text-[22px] font-black tracking-[0.02em] leading-none uppercase mb-1" style={{ color: '#0a4b9b', fontFamily: 'system-ui, sans-serif' }}>
                    {business.name || ''}
                  </h1>
                  <p className="text-[11.5px] font-bold text-[#0a4b9b] leading-tight">
                    {business.address || ''}
                  </p>
                  <div className="text-[11px] text-[#0a4b9b] mt-0.5 leading-normal flex flex-wrap gap-x-4 gap-y-0.5 font-bold">
                    {business.phone && <span>Tel: {business.phone}</span>}
                    {business.taxId && <span>{business.taxId}</span>}
                  </div>
                  <div className="text-[10px] text-[#0a4b9b] mt-0.5 leading-normal flex flex-wrap gap-x-4 gap-y-0.5 font-bold">
                    {business.email && <span>e-mail : {business.email}</span>}
                    {business.website && <span>Internet - {business.website}</span>}
                    <span className="flex items-center gap-1 font-extrabold">
                      <span className="bg-[#3b5998] text-white text-[9px] h-3.5 w-3.5 flex items-center justify-center font-black rounded-sm leading-none">f</span> 
                      facebook.com/DPSMyanmar
                    </span>
                  </div>
                </div>
              </div>

              {/* Blue Menu ribbon */}
              <div className="mx-[-8mm] w-[calc(100%+16mm)] flex mt-1 border-y border-[#8da6c4] bg-[#b1d4ef] p-[2px] rounded-none select-none shadow-sm">
                {[
                  'DPSMAP.COM',
                  'MYANMAR MAP',
                  'YANGON',
                  'MANDALAY',
                  'NAYPYITAW',
                  'COUNTRY-WIDE GIS',
                  'VEHICLE TRACKING',
                  'RETAIL OUTLETS MAP'
                ].map((text, idx) => (
                  <div 
                    key={idx} 
                    className="flex-1 text-center py-0.5 text-[8.5px] font-black tracking-tighter text-[#052b5c] bg-gradient-to-b from-[#f2f9ff] via-[#d0e5f5] to-[#acd4f2] border border-[#96bae0] border-t-white shadow-[0_1px_1px_rgba(0,0,0,0.1)] mx-[0.5px] rounded-[1px] font-sans flex items-center justify-center min-w-0"
                    style={{ textShadow: '0 0.5px 0.5px rgba(255,255,255,0.6)' }}
                  >
                    <span className="px-0.5 whitespace-nowrap leading-[1.1]">{text}</span>
                  </div>
                ))}
              </div>

              {/* Client & Invoice Meta Grid */}
              <div className="grid grid-cols-12 gap-3 mt-1">
                {/* To Recipient */}
                <div className="col-span-7 border-l-2 border-black pl-2.5 py-0.5 space-y-1 text-left">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800 text-[12px] w-7 shrink-0">To</span>
                    <input
                      type="text"
                      value={client.name || ''}
                      placeholder="Client/Company Name"
                      onChange={(e) => updateClient('name', e.target.value)}
                      className="font-bold text-slate-900 text-[14px] bg-transparent hover:bg-slate-50 border-b border-transparent hover:border-slate-300 focus:border-slate-950 focus:ring-0 focus:bg-white px-1 py-0 rounded transition-all outline-none w-full print:border-transparent print:bg-transparent print:p-0"
                    />
                  </div>
                  
                  <div className="flex items-start gap-2">
                    <span className="font-semibold text-slate-500 text-[11.5px] w-7 shrink-0 mt-0.5">Add</span>
                    <AutoResizeTextarea
                      value={client.address || ''}
                      placeholder="Client Billing Address..."
                      onChange={(e) => updateClient('address', e.target.value)}
                      className="text-[12.5px] text-slate-600 font-bold whitespace-pre-line leading-snug bg-transparent hover:bg-slate-50 border border-transparent hover:border-slate-200 focus:border-slate-950 focus:ring-0 focus:bg-white px-1 py-0 rounded transition-all outline-none w-full print:border-transparent print:bg-transparent print:p-0"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-0.5 border-b border-black pb-0.5">
                    <span className="font-bold text-slate-800 text-[12.5px] shrink-0">Attn:</span>
                    <input
                      type="text"
                      value={client.attn || ''}
                      placeholder="Attn: Person / Dept"
                      onChange={(e) => updateClient('attn', e.target.value)}
                      className="font-bold text-slate-900 text-[12.5px] bg-transparent hover:bg-slate-50 border-b border-transparent hover:border-slate-300 focus:border-slate-950 focus:ring-0 focus:bg-white px-1 py-0 rounded transition-all outline-none w-full print:border-transparent print:bg-transparent print:p-0"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-0.5">
                    <span className="font-bold text-slate-800 text-[12.5px] shrink-0">Re :</span>
                    <input
                      type="text"
                      value={meta.re || ''}
                      placeholder="Invoice subject / Reference..."
                      onChange={(e) => updateMeta('re', e.target.value)}
                      className="font-bold text-slate-900 text-[12.5px] underline decoration-black decoration-1 underline-offset-4 italic bg-transparent hover:bg-slate-50 border-b border-transparent hover:border-slate-300 focus:border-slate-950 focus:ring-0 focus:bg-white px-1 py-0 rounded transition-all outline-none w-full print:border-transparent print:bg-transparent print:p-0"
                    />
                  </div>
                </div>

                {/* Invoice Table Ref */}
                <div className="col-span-5 flex flex-col items-end justify-start">
                  <div className="w-full border-2 border-black rounded-sm overflow-hidden text-center divide-y-2 divide-black">
                    <div className="grid grid-cols-3 divide-x-2 divide-black h-7 items-center bg-slate-50/25">
                      <span className="col-span-1 text-[11.5px] font-bold text-slate-800">Order No.</span>
                      <input
                        type="text"
                        value={meta.poNumber || ''}
                        placeholder="Order No."
                        onChange={(e) => updateMeta('poNumber', e.target.value)}
                        className="col-span-2 text-[11.5px] font-bold text-slate-900 font-mono text-center bg-transparent hover:bg-slate-50 border border-transparent hover:border-slate-200 focus:border-slate-950 focus:ring-0 focus:bg-white py-0.5 px-1 w-full rounded transition-all outline-none print:border-transparent print:bg-transparent print:p-0"
                      />
                    </div>
                    <div className="grid grid-cols-3 divide-x-2 divide-black h-9 items-center">
                      <span className="col-span-1 text-[12.5px] font-bold text-slate-900">{documentType === 'quote' ? 'Quote No.' : 'Invoice No.'}</span>
                      <input
                        type="text"
                        value={meta.invoiceNumber || ''}
                        placeholder={documentType === 'quote' ? 'Quote No.' : 'Invoice No.'}
                        onChange={(e) => updateMeta('invoiceNumber', e.target.value)}
                        className="col-span-2 text-[18px] font-extrabold text-slate-950 font-mono tracking-wider text-center bg-transparent hover:bg-slate-50 border border-transparent hover:border-slate-200 focus:border-slate-950 focus:ring-0 focus:bg-white py-0.5 px-1 w-full rounded transition-all outline-none print:border-transparent print:bg-transparent print:p-0"
                      />
                    </div>
                  </div>
                  
                  <div className="mt-1.5 text-right w-full pr-1 flex items-center justify-end gap-1.5">
                    <span className="font-bold text-slate-800 text-[12.5px]">Date : </span>
                    <input
                      type="text"
                      value={meta.issueDate || ''}
                      placeholder="YYYY-MM-DD"
                      onChange={(e) => updateMeta('issueDate', e.target.value)}
                      className="font-bold text-slate-800 text-[12.5px] font-mono text-right bg-transparent hover:bg-slate-50 border border-transparent hover:border-slate-200 focus:border-slate-950 focus:ring-0 focus:bg-white py-0.5 px-1 rounded transition-all outline-none w-32 print:border-transparent print:bg-transparent print:p-0"
                    />
                  </div>
                </div>
              </div>

              {/* Spaced INVOICE header */}
              <div className="text-center my-1.5">
                <h2 className="text-[22px] font-serif tracking-[0.4em] text-slate-300 font-bold uppercase leading-none select-none">
                  {documentType === 'quote' ? 'QUOTATION' : 'INVOICE'}
                </h2>
              </div>

              {/* Main table */}
              <div className="border-2 border-black rounded-sm overflow-visible bg-white relative">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b-2 border-black divide-x-2 divide-black text-center text-[11.5px] font-bold text-slate-900 bg-slate-50/20">
                      <th className="py-1 px-1 w-[4%]" rowSpan={2}>No.</th>
                      <th className="py-1 px-2 text-left w-[40%]" rowSpan={2}>Particulars</th>
                      <th className="py-1 px-1 w-[7%]" rowSpan={2}>Quantity</th>
                      <th className="py-1 px-1 w-[7%]" rowSpan={2}>Unit</th>
                      <th className="py-0.5 px-1 w-[14%] border-b border-black">Unit Price</th>
                      <th className="py-0.5 px-1 w-[14%] border-b border-black">Amount</th>
                      <th className="py-1 px-1 w-[14%]" rowSpan={2}>Remark</th>
                    </tr>
                    <tr className="border-b-2 border-black divide-x-2 divide-black text-center text-[10.5px] font-bold text-slate-700 bg-slate-50/10">
                      <th className="py-0.5 px-1">Kyats</th>
                      <th className="py-0.5 px-1">Kyats</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => (
                      <tr key={item.id} className="border-b border-black divide-x divide-black text-[12.5px] text-slate-800 relative group">
                        <td className="text-center font-semibold text-slate-600 relative px-1 py-0.5">
                          <button
                            type="button"
                            onClick={() => deleteItem(idx)}
                            className="absolute left-[-28px] top-1/2 -translate-y-1/2 hidden group-hover:flex items-center justify-center text-red-500 hover:text-red-700 bg-white shadow-md rounded-full border border-red-200 cursor-pointer print:hidden w-6 h-6 z-25 hover:scale-110 active:scale-95 transition-transform"
                            title="Delete item"
                          >
                            <Trash2 size={12} className="stroke-[2.5]" />
                          </button>
                          <input
                            type="text"
                            value={item.itemNo || ''}
                            placeholder=""
                            onChange={(e) => handleItemChange(idx, 'itemNo', e.target.value)}
                            className="w-full text-center bg-transparent hover:bg-slate-50/70 focus:bg-white border border-transparent hover:border-slate-200 focus:border-slate-900 focus:ring-0 rounded py-0.5 outline-none font-bold text-slate-950 text-[12.5px]"
                          />
                        </td>
                        <td className="px-1 py-0.5 font-bold text-slate-900 text-left">
                          <AutoResizeTextarea
                            value={item.description}
                            placeholder="Item description..."
                            onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                            className="w-full bg-transparent hover:bg-slate-50/70 focus:bg-white border border-transparent hover:border-slate-300 focus:border-slate-900 focus:ring-0 rounded px-1 py-0.5 outline-none resize-none leading-tight font-bold text-slate-950 text-[12.5px]"
                          />
                        </td>
                        <td className="text-center font-mono font-bold px-1 py-0.5">
                          <input
                            type="number"
                            value={item.quantity}
                            placeholder="0"
                            onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                            className="w-full text-center bg-transparent hover:bg-slate-50/70 focus:bg-white border border-transparent hover:border-slate-300 focus:border-slate-900 focus:ring-0 rounded py-0.5 outline-none font-mono font-bold text-slate-950 text-[12.5px]"
                          />
                        </td>
                        <td className="text-center font-bold px-1 py-0.5">
                          <input
                            type="text"
                            value={item.unit || ''}
                            placeholder=""
                            onChange={(e) => handleItemChange(idx, 'unit', e.target.value)}
                            className="w-full text-center bg-transparent hover:bg-slate-50/70 focus:bg-white border border-transparent hover:border-slate-300 focus:border-slate-900 focus:ring-0 rounded py-0.5 outline-none font-bold text-slate-950 text-[12.5px]"
                          />
                        </td>
                        <td className="text-right px-1 py-0.5 font-mono font-bold">
                          <input
                            type="number"
                            value={item.price}
                            placeholder="0"
                            onChange={(e) => handleItemChange(idx, 'price', e.target.value)}
                            className="w-full text-right bg-transparent hover:bg-slate-50/70 focus:bg-white border border-transparent hover:border-slate-300 focus:border-slate-900 focus:ring-0 rounded py-0.5 outline-none font-mono font-bold text-slate-950 text-[12.5px]"
                          />
                        </td>
                        <td className="text-right px-2 py-0.5 font-mono font-bold text-slate-900 select-none text-[12.5px]">
                          {(item.quantity * item.price).toLocaleString(undefined, { minimumFractionDigits: 0 })}
                        </td>
                        <td className="text-center text-[11px] text-slate-600 font-bold px-1 py-0.5">
                          <input
                            type="text"
                            value={item.remark || ''}
                            placeholder="—"
                            onChange={(e) => handleItemChange(idx, 'remark', e.target.value)}
                            className="w-full text-center bg-transparent hover:bg-slate-50/70 focus:bg-white border border-transparent hover:border-slate-300 focus:border-slate-900 focus:ring-0 rounded py-0.5 outline-none text-[11px] text-slate-600 font-bold"
                          />
                        </td>
                      </tr>
                    ))}
                    {/* Add Item Row - print:hidden */}
                    <tr className="print:hidden border-b border-black divide-x divide-black text-[12px] bg-slate-50/5">
                      <td colSpan={7} className="px-2.5 py-1 text-left">
                        <button
                          type="button"
                          onClick={addNewItem}
                          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#0a4b9b] hover:bg-[#073670] text-white rounded font-bold text-[11px] transition-all shadow-sm active:scale-95 duration-150 cursor-pointer"
                        >
                          <Plus size={12} className="stroke-[2.5]" />
                          <span>Add Item</span>
                        </button>
                      </td>
                    </tr>

                    {/* Total Row */}
                    <tr className="divide-x divide-black border-b border-black text-[12.5px]">
                      {/* Bank Details spanning 3 rows on the left */}
                      <td colSpan={4} rowSpan={3} className="p-1.5 text-left align-top">
                        <h4 className="font-bold underline text-slate-900 text-[11px] mb-1 uppercase tracking-wide">Bank Details</h4>
                        <AutoResizeTextarea
                          value={meta.dpsBankDetails !== undefined ? meta.dpsBankDetails : `K pay - 09 5030177\nName - U Aye Min Oo\nAYA Bank A/C No - 20011362671\nName - U Aye Min Oo\nCB Bank A/C No - 2001600100020796\nName - U Aye Min Oo\nKBZ Bank A/C No - 07810100400995701\nName - U Aye Min Oo`}
                          placeholder="Enter Bank details line by line..."
                          onChange={(e) => updateMeta('dpsBankDetails', e.target.value)}
                          readOnly={isReadOnly}
                          disabled={isReadOnly}
                          className={`w-full text-[10.5px] font-mono leading-tight bg-transparent border border-transparent focus:ring-0 rounded py-0.5 px-0.5 outline-none print:border-transparent print:bg-transparent print:p-0 font-bold text-slate-850 ${isReadOnly ? 'pointer-events-none' : 'hover:bg-slate-50/70 hover:border-slate-200 focus:bg-white focus:border-slate-900'}`}
                        />
                      </td>

                      {/* Total Label and Value */}
                      <td colSpan={1} className="px-2 py-1 text-right font-bold text-slate-800 uppercase tracking-wider bg-slate-50/10 select-none text-[11px]">
                        Total
                      </td>
                      <td colSpan={1} className="p-0 text-right">
                        <input
                          type="text"
                          value={meta.customTotalValue !== undefined ? meta.customTotalValue : (total > 0 ? `${total.toLocaleString(undefined, { minimumFractionDigits: 0 })}/-` : '')}
                          placeholder=""
                          onChange={(e) => updateMeta('customTotalValue', e.target.value)}
                          readOnly={isReadOnly}
                          disabled={isReadOnly}
                          className={`w-full text-right bg-transparent border border-transparent focus:ring-0 rounded py-1 px-2 outline-none font-mono font-black text-slate-900 text-[13px] print:border-transparent print:bg-transparent print:placeholder-transparent ${isReadOnly ? 'pointer-events-none' : 'hover:bg-slate-50/70 hover:border-slate-300 focus:bg-white focus:border-slate-900'}`}
                        />
                      </td>

                      {/* Remark Column Bottom (Editable) */}
                      <td colSpan={1} className="bg-slate-50/5 p-0 text-center">
                        <input
                          type="text"
                          value={meta.remarkTotal || ''}
                          placeholder=""
                          onChange={(e) => updateMeta('remarkTotal', e.target.value)}
                          readOnly={isReadOnly}
                          disabled={isReadOnly}
                          className={`w-full text-center bg-transparent border border-transparent focus:ring-0 rounded py-1 px-1 outline-none font-bold text-slate-600 text-[11px] print:border-transparent print:bg-transparent print:placeholder-transparent ${isReadOnly ? 'pointer-events-none' : 'hover:bg-slate-50/70 hover:border-slate-300 focus:bg-white focus:border-slate-900'}`}
                        />
                      </td>
                    </tr>

                    {/* New Fillable Field Row (between Total and Total Due) */}
                    <tr className="divide-x divide-black border-b border-black text-[12.5px]">
                      {/* Label Field */}
                      <td colSpan={1} className="bg-slate-50/10 p-0 text-right">
                        <input
                          type="text"
                          value={meta.advanceLabel || ''}
                          placeholder=""
                          onChange={(e) => updateMeta('advanceLabel', e.target.value)}
                          readOnly={isReadOnly}
                          disabled={isReadOnly}
                          className={`w-full text-right bg-transparent border border-transparent focus:ring-0 rounded py-1 px-2 outline-none font-bold text-slate-800 uppercase tracking-wider text-[11px] print:border-transparent print:bg-transparent print:placeholder-transparent ${isReadOnly ? 'pointer-events-none' : 'hover:bg-slate-50/70 hover:border-slate-300 focus:bg-white focus:border-slate-900'}`}
                        />
                      </td>
                      {/* Value Field */}
                      <td colSpan={1} className="p-0 text-right">
                        <input
                          type="text"
                          value={meta.advanceValue || ''}
                          placeholder=""
                          onChange={(e) => updateMeta('advanceValue', e.target.value)}
                          readOnly={isReadOnly}
                          disabled={isReadOnly}
                          className={`w-full text-right bg-transparent border border-transparent focus:ring-0 rounded py-1 px-2 outline-none font-mono font-bold text-slate-950 text-[12.5px] print:border-transparent print:bg-transparent print:placeholder-transparent ${isReadOnly ? 'pointer-events-none' : 'hover:bg-slate-50/70 hover:border-slate-300 focus:bg-white focus:border-slate-900'}`}
                        />
                      </td>

                      {/* Remark Column Bottom (Editable) */}
                      <td colSpan={1} className="bg-slate-50/5 p-0 text-center">
                        <input
                          type="text"
                          value={meta.remarkMiddle || ''}
                          placeholder=""
                          onChange={(e) => updateMeta('remarkMiddle', e.target.value)}
                          readOnly={isReadOnly}
                          disabled={isReadOnly}
                          className={`w-full text-center bg-transparent border border-transparent focus:ring-0 rounded py-1 px-1 outline-none font-bold text-slate-600 text-[11px] print:border-transparent print:bg-transparent print:placeholder-transparent ${isReadOnly ? 'pointer-events-none' : 'hover:bg-slate-50/70 hover:border-slate-300 focus:bg-white focus:border-slate-900'}`}
                        />
                      </td>
                    </tr>

                    {/* Restored Empty Total Due Row */}
                    <tr className="divide-x divide-black border-b border-black text-[12.5px]">
                      {/* Empty, Typable Label Cell instead of hardcoded Total Due */}
                      <td colSpan={1} className="bg-slate-50/10 p-0 text-right">
                        <input
                          type="text"
                          value={meta.remarkTotalDueValue !== undefined ? meta.remarkTotalDueValue : ''}
                          placeholder=""
                          onChange={(e) => updateMeta('remarkTotalDueValue', e.target.value)}
                          readOnly={isReadOnly}
                          disabled={isReadOnly}
                          className={`w-full text-right bg-transparent border border-transparent focus:ring-0 rounded py-1 px-2 outline-none font-bold text-slate-800 uppercase tracking-wider text-[11px] print:border-transparent print:bg-transparent print:placeholder-transparent ${isReadOnly ? 'pointer-events-none' : 'hover:bg-slate-50/70 hover:border-slate-300 focus:bg-white focus:border-slate-900'}`}
                        />
                      </td>
                      {/* Empty, Typable Value Cell */}
                      <td colSpan={1} className="p-0 text-right">
                        <input
                          type="text"
                          value={meta.balance !== undefined ? meta.balance : ''}
                          placeholder=""
                          onChange={(e) => updateMeta('balance', e.target.value)}
                          readOnly={isReadOnly}
                          disabled={isReadOnly}
                          className={`w-full text-right bg-transparent border border-transparent focus:ring-0 rounded py-1 px-2 outline-none font-mono font-black text-slate-950 text-[13px] print:border-transparent print:bg-transparent print:placeholder-transparent ${isReadOnly ? 'pointer-events-none' : 'hover:bg-slate-50/70 hover:border-slate-300 focus:bg-white focus:border-slate-900'}`}
                        />
                      </td>

                      {/* Remark Column Bottom (Editable) */}
                      <td colSpan={1} className="bg-slate-50/5 p-0 text-center">
                        <input
                          type="text"
                          value={meta.remarkTotalDue || ''}
                          placeholder=""
                          onChange={(e) => updateMeta('remarkTotalDue', e.target.value)}
                          readOnly={isReadOnly}
                          disabled={isReadOnly}
                          className={`w-full text-center bg-transparent border border-transparent focus:ring-0 rounded py-1 px-1 outline-none font-bold text-slate-600 text-[11px] print:border-transparent print:bg-transparent print:placeholder-transparent ${isReadOnly ? 'pointer-events-none' : 'hover:bg-slate-50/70 hover:border-slate-300 focus:bg-white focus:border-slate-900'}`}
                        />
                      </td>
                    </tr>

                    {/* Thank You / Additional Notes Row (full-width) */}
                    <tr className="divide-x divide-black h-7 text-[12px]">
                      <td colSpan={7} className="bg-slate-50/10 uppercase tracking-wider text-left p-0">
                        <input
                          type="text"
                          value={payment.additionalNotes || ''}
                          placeholder="Thank you note..."
                          onChange={(e) => updatePayment('additionalNotes', e.target.value)}
                          className="w-full bg-transparent hover:bg-slate-50/70 focus:bg-white border border-transparent hover:border-slate-300 focus:border-slate-900 focus:ring-0 rounded py-1 px-2 outline-none font-bold text-slate-900 text-[11.5px] uppercase tracking-wider print:border-transparent print:bg-transparent print:p-1"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Terms and Signature Footer */}
              <div className="mt-2 flex flex-col space-y-2 text-xs font-sans text-left">
                {/* Terms on left side */}
                <div className="space-y-0.5 max-w-[75%]">
                  <span className="font-bold text-slate-900 text-[11.5px] uppercase tracking-wider block">Terms :</span>
                  <AutoResizeTextarea
                    value={payment.paymentTerms || ''}
                    placeholder="Enter terms and conditions..."
                    onChange={(e) => updatePayment('paymentTerms', e.target.value)}
                    className="w-full text-[11px] text-slate-600 leading-relaxed bg-transparent hover:bg-slate-50/70 focus:bg-white border border-transparent hover:border-slate-200 focus:border-slate-900 focus:ring-0 rounded py-0.5 px-0.5 outline-none print:border-transparent print:bg-transparent print:p-0 font-bold"
                  />
                </div>

                {/* Left Aligned Signature Line and Text under Terms */}
                <div className="pt-1 flex flex-col items-start w-full max-w-[200px]">
                  {/* Empty space for physical signing and stamping */}
                  <div className="h-8 w-full" />
                  
                  {/* Line is above the text */}
                  <div className="w-full border-b border-black mb-1" />
                  
                  {/* For D.P.S Co.,Ltd. stays in place of Authorized Signature */}
                  <input
                    type="text"
                    value={business.signatureName || ''}
                    placeholder="Signature label"
                    onChange={(e) => updateBusiness('signatureName', e.target.value)}
                    className="text-[12px] font-bold text-slate-900 text-left bg-transparent hover:bg-slate-50/70 focus:bg-white border border-transparent hover:border-slate-200 focus:border-slate-900 focus:ring-0 rounded py-0 px-1 w-full outline-none print:border-transparent print:bg-transparent print:p-0"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* COMMON TABLE: LINE ITEMS LISTING                          */}
          {/* ========================================================= */}
          {design.templateId !== 'dps' && (
            <React.Fragment>
              <div className="mt-8">
              <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr 
                  className="font-bold text-slate-400 border-b uppercase text-[10px] tracking-wider"
                  style={{ borderColor: `${design.primaryColor}20` }}
                >
                  <th className="py-2.5 px-1 text-left">#</th>
                  {design.columnVisibility.description && <th className="py-2.5 px-2 text-left">Description of Goods / Services</th>}
                  {design.columnVisibility.quantity && <th className="py-2.5 px-2 text-right">Qty</th>}
                  {design.columnVisibility.price && <th className="py-2.5 px-2 text-right">Rate</th>}
                  {design.columnVisibility.tax && <th className="py-2.5 px-2 text-right">Tax %</th>}
                  {design.columnVisibility.total && <th className="py-2.5 px-1 text-right">Total ({currency})</th>}
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400 font-medium italic">
                      No billing items entered.
                    </td>
                  </tr>
                ) : (
                  items.map((item, index) => (
                    <tr 
                      key={item.id} 
                      className="border-b hover:bg-slate-50/20"
                      style={{ borderColor: `${design.primaryColor}10` }}
                    >
                      <td className="py-3 px-1 text-slate-400 font-mono align-top">{index + 1}</td>
                      
                      {design.columnVisibility.description && (
                        <td className="py-3 px-2 text-slate-700 align-top max-w-[280px]">
                          <p className="font-bold text-slate-800">{item.description.split('\n')[0]}</p>
                          {item.description.split('\n').slice(1).length > 0 && (
                            <p className="text-[11px] text-slate-400 mt-1 whitespace-pre-line leading-relaxed">
                              {item.description.split('\n').slice(1).join('\n')}
                            </p>
                          )}
                        </td>
                      )}

                      {design.columnVisibility.quantity && (
                        <td className="py-3 px-2 text-right text-slate-600 font-mono align-top">
                          {item.quantity}
                        </td>
                      )}

                      {design.columnVisibility.price && (
                        <td className="py-3 px-2 text-right text-slate-600 font-mono align-top">
                          {item.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      )}

                      {design.columnVisibility.tax && (
                        <td className="py-3 px-2 text-right text-slate-400 font-mono align-top">
                          {item.taxRate > 0 ? `${item.taxRate}%` : '—'}
                        </td>
                      )}

                      {design.columnVisibility.total && (
                        <td className="py-3 px-1 text-right text-slate-800 font-bold font-mono align-top">
                          {(item.quantity * item.price).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* ========================================================= */}
          {/* COMMON FOOTER BREAKDOWN: SUBTOTAL & PAYMENTS              */}
          {/* ========================================================= */}
          <div className="mt-8 grid grid-cols-12 gap-6 text-xs">
            {/* Payment instructions details on the Left */}
            <div className="col-span-7 space-y-4">
              {design.showPaymentDetails && (payment.bankName || payment.accountNumber) && (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/40 text-slate-500 space-y-2">
                  <h4 className="font-bold text-slate-800 text-[10px] uppercase tracking-wider">Direct Deposit Banking Details</h4>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[10px]">
                    {payment.bankName && (
                      <>
                        <span className="text-slate-400 font-sans">Bank Name:</span>
                        <span className="text-slate-700 font-semibold">{payment.bankName}</span>
                      </>
                    )}
                    {payment.accountName && (
                      <>
                        <span className="text-slate-400 font-sans">Account Name:</span>
                        <span className="text-slate-700 font-semibold truncate">{payment.accountName}</span>
                      </>
                    )}
                    {payment.accountNumber && (
                      <>
                        <span className="text-slate-400 font-sans">Account/IBAN:</span>
                        <span className="text-slate-700 font-bold select-all">{payment.accountNumber}</span>
                      </>
                    )}
                    {payment.routingNumber && (
                      <>
                        <span className="text-slate-400 font-sans">Routing (ABA):</span>
                        <span className="text-slate-700 font-semibold">{payment.routingNumber}</span>
                      </>
                    )}
                    {payment.swiftCode && (
                      <>
                        <span className="text-slate-400 font-sans">BIC/SWIFT:</span>
                        <span className="text-slate-700 font-semibold">{payment.swiftCode}</span>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Terms and conditions */}
              {payment.paymentTerms && (
                <div className="space-y-1">
                  <h4 className="font-bold text-slate-400 text-[10px] uppercase tracking-wider">Terms of Payment</h4>
                  <p className="text-[10px] text-slate-400 leading-relaxed whitespace-pre-line">{payment.paymentTerms}</p>
                </div>
              )}
            </div>

            {/* Calculations Breakdown summary on the Right */}
            <div className="col-span-5 flex flex-col justify-end space-y-2.5">
              <div className="flex justify-between items-center text-slate-400">
                <span>Subtotal</span>
                <span className="font-mono text-slate-700 font-semibold">
                  {currency}{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between items-center text-emerald-600 font-medium">
                  <span>Loyal Client Discount ({globalDiscountRate}%)</span>
                  <span className="font-mono">
                    -{currency}{discountAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              )}

              {taxAmount > 0 && (
                <div className="flex justify-between items-center text-slate-400">
                  <span>Tax Amount</span>
                  <span className="font-mono text-slate-700">
                    +{currency}{taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              )}

              {shipping > 0 && (
                <div className="flex justify-between items-center text-slate-400">
                  <span>Shipping & Delivery</span>
                  <span className="font-mono text-slate-700">
                    +{currency}{shipping.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              )}

              {/* Grand Total Highlight */}
              <div 
                className="p-3.5 rounded-lg flex justify-between items-center text-slate-800 font-bold border"
                style={{ 
                  backgroundColor: `${design.primaryColor}08`, 
                  borderColor: `${design.primaryColor}15`
                }}
              >
                <span className="text-xs uppercase tracking-wider text-slate-500 font-bold">Total Due</span>
                <span className="text-lg font-mono tracking-tight" style={{ color: design.primaryColor }}>
                  {currency}{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        </React.Fragment>
      )}
    </div>

        {/* ========================================================= */}
        {/* FOOTER AREA: SIGNATURE & BRANDING                         */}
        {/* ========================================================= */}
        {design.templateId !== 'dps' && (
          <div className="mt-12 border-t border-slate-100 pt-6 flex justify-between items-end">
            {/* Personal client note */}
            <div className="max-w-[60%]">
              {payment.additionalNotes ? (
                <p className="text-[10px] text-slate-400 italic leading-relaxed whitespace-pre-line pr-4">
                  &ldquo;{payment.additionalNotes}&rdquo;
                </p>
              ) : (
                <div className="flex items-center gap-1.5 text-slate-300">
                  <Sparkles size={11} className="text-slate-300" />
                  <span className="text-[9px] uppercase tracking-widest font-semibold">Generated via Invoice Generator</span>
                </div>
              )}
            </div>

            {/* Signature area */}
            {design.showSignature && (business.signatureName || business.signatureUrl) && (
              <div className="text-right flex flex-col items-end min-w-[140px]">
                {business.signatureUrl ? (
                  <img 
                    src={business.signatureUrl} 
                    alt="Signatory Seal" 
                    className="h-10 w-auto object-contain mb-1.5 mix-blend-multiply"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="h-10 w-24 border-b border-slate-200 mb-1.5 flex items-end justify-center">
                    <span className="text-[9px] italic text-slate-300 uppercase tracking-widest mb-1">Place Signature</span>
                  </div>
                )}
                {business.signatureName && (
                  <p className="text-[10px] font-bold text-slate-800 border-t border-slate-200/50 pt-1 w-full text-right font-sans">
                    {business.signatureName}
                  </p>
                )}
                <span className="text-[9px] text-slate-400 block tracking-wider uppercase font-semibold">Authorized Signature</span>
              </div>
            )}
          </div>
        )}
          </div>
        )}
      </div>
      </div>
    </div>
  );
}

// =========================================================
// HELPER COMPONENT: DUAL SIDE-BY-SIDE VOUCHER / RECEIPT SLIP
// =========================================================
interface VoucherOrReceiptSlipProps {
  invoice: Invoice;
  onChange?: (updatedInvoice: Invoice) => void;
  type: 'voucher' | 'receipt';
  copyLabel: string;
  isReadOnly?: boolean;
}

function VoucherOrReceiptSlip({ invoice, onChange, type, copyLabel, isReadOnly = false }: VoucherOrReceiptSlipProps) {
  const { meta, business, client, items, total } = invoice;
  const isVoucher = type === 'voucher';

  const updateMeta = (field: string, value: any) => {
    if (!onChange) return;
    onChange({
      ...invoice,
      meta: { ...invoice.meta, [field]: value }
    });
  };

  const updateClient = (field: string, value: any) => {
    if (!onChange) return;
    onChange({
      ...invoice,
      client: { ...invoice.client, [field]: value }
    });
  };

  const updateItem = (index: number, field: string, value: any) => {
    if (!onChange) return;
    const updatedItems = [...items];
    let parsedVal = value;
    if (field === 'quantity' || field === 'price') {
      if (value === '' || value === '-') {
        parsedVal = value;
      } else {
        const num = Number(value);
        parsedVal = isNaN(num) ? value : num;
      }
    }
    
    updatedItems[index] = {
      ...updatedItems[index],
      [field]: parsedVal
    };

    recalculateAndChange(updatedItems);
  };

  const deleteItemIndex = (index: number) => {
    if (!onChange) return;
    const updatedItems = items.filter((_, idx) => idx !== index);
    recalculateAndChange(updatedItems);
  };

  const addItem = () => {
    if (!onChange) return;
    const newItem: InvoiceItem = {
      id: `item-${Date.now()}`,
      description: '',
      quantity: 0,
      price: 0,
      taxRate: 0
    };
    recalculateAndChange([...items, newItem]);
  };

  const recalculateAndChange = (updatedItems: InvoiceItem[]) => {
    if (!onChange) return;
    let subtotalVal = 0;
    updatedItems.forEach(item => {
      const q = parseFloat(item.quantity as any) || 0;
      const p = parseFloat(item.price as any) || 0;
      subtotalVal += q * p;
    });

    const discountVal = subtotalVal * (invoice.globalDiscountRate / 100);
    const taxVal = (subtotalVal - discountVal) * (invoice.globalTaxRate / 100);
    const totalVal = subtotalVal - discountVal + taxVal + (invoice.shipping || 0);

    onChange({
      ...invoice,
      items: updatedItems,
      subtotal: Math.round(subtotalVal * 100) / 100,
      taxAmount: Math.round(taxVal * 100) / 100,
      discountAmount: Math.round(discountVal * 100) / 100,
      total: Math.round(totalVal * 100) / 100
    });
  };

  // Helper to convert number to words for traditional receipts
  const numberToWords = (num: number): string => {
    try {
      const a = ['', 'one ', 'two ', 'three ', 'four ', 'five ', 'six ', 'seven ', 'eight ', 'nine ', 'ten ', 'eleven ', 'twelve ', 'thirteen ', 'fourteen ', 'fifteen ', 'sixteen ', 'seventeen ', 'eighteen ', 'nineteen '];
      const b = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
      
      const numStr = num.toString();
      if (numStr.length > 9) return 'overflow';
      const n = ('000000000' + numStr).slice(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
      if (!n) return ''; 
      let str = '';
      str += (Number(n[1]) != 0) ? (a[Number(n[1])] || b[Number(n[1][0])] + ' ' + a[Number(n[1][1])]) + 'crore ' : '';
      str += (Number(n[2]) != 0) ? (a[Number(n[2])] || b[Number(n[2][0])] + ' ' + a[Number(n[2][1])]) + 'lakh ' : '';
      str += (Number(n[3]) != 0) ? (a[Number(n[3])] || b[Number(n[3][0])] + ' ' + a[Number(n[3][1])]) + 'thousand ' : '';
      str += (Number(n[4]) != 0) ? (a[Number(n[4])] || b[Number(n[4][0])] + ' ' + a[Number(n[4][1])]) + 'hundred ' : '';
      str += (Number(n[5]) != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[Number(n[5][0])] + ' ' + a[Number(n[5][1])]) : '';
      return str.trim() ? str.trim().toUpperCase() + ' ONLY' : 'ZERO ONLY';
    } catch {
      return '';
    }
  };

  const currency = invoice.currency || 'Ks';
  const currencyWordSuffix = currency === 'Ks' || currency === 'Kyats' || currency === 'K' ? ' KYATS' : ' DOLLARS';
  const calculatedAmountInWords = total > 0 ? (numberToWords(Math.floor(total)) + currencyWordSuffix) : '';

  // Auto-compact only for voucher with many items to avoid page overflow
  const isCompact = isVoucher && items.length > 2;

  const containerPaddingClass = isCompact 
    ? (isVoucher ? 'p-2 text-[11.5px]' : 'p-3 text-[12.5px]') 
    : (isVoucher ? 'p-4 text-sm' : 'p-6 text-base');

  const copyLabelClass = isCompact
    ? 'text-[8.5px] px-1.5 py-0.5 rounded-bl'
    : (isVoucher ? 'text-[10px] px-2 py-0.5 rounded-bl-lg' : 'text-[11.5px] px-3 py-1 rounded-bl-xl');

  const headerPaddingClass = isCompact ? 'pb-1' : (isVoucher ? 'pb-1.5' : 'pb-2.5');
  const logoWidthClass = isCompact ? 'w-8' : (isVoucher ? 'w-11' : 'w-15');
  const companyTitleSize = isCompact 
    ? (isVoucher ? 'text-[12px]' : 'text-[14px]') 
    : (isVoucher ? 'text-[14px]' : 'text-[17.5px]');
  const companySubtitleSize = isCompact ? 'text-[8.5px]' : (isVoucher ? 'text-[9px]' : 'text-[11px]');

  const titleMarginClass = isCompact ? 'my-1' : (isVoucher ? 'my-1.5' : 'my-4');
  const titleBoxClass = isCompact
    ? 'px-4 py-0 text-[11px] font-black tracking-wider'
    : (isVoucher ? 'px-6 py-0.5 text-[13px] font-black tracking-[0.25em]' : 'px-10 py-1.5 text-[16px] font-black tracking-[0.3em]');

  const rawAdvance = String(meta.advance || '').replace(/,/g, '').trim();
  const parsedAdvance = parseFloat(rawAdvance) || 0;
  const calculatedBalanceValue = Math.max(0, total - parsedAdvance);
  const defaultBalanceValue = calculatedBalanceValue > 0 ? `${calculatedBalanceValue.toLocaleString(undefined, { minimumFractionDigits: 0 })}` : '0';

  return (
    <div className={`flex flex-col h-full justify-between text-slate-800 font-sans border border-slate-300 rounded-lg bg-white shadow-inner relative overflow-hidden ${containerPaddingClass}`}>
      {/* Top Copy Label badge */}
      <div className={`absolute top-0 right-0 bg-slate-100 border-b border-l border-slate-200 uppercase select-none tracking-wider font-bold text-slate-400 ${copyLabelClass}`}>
        {copyLabel}
      </div>

      {/* Header with company details */}
      <div>
        <div className={`flex items-center gap-3 border-b border-slate-900 ${headerPaddingClass}`}>
          <img 
            src={dpsLogo} 
            alt="DPS Logo" 
            className={`${logoWidthClass} h-auto object-contain shrink-0 mix-blend-multiply`} 
            referrerPolicy="no-referrer"
          />
          <div className="flex-1 min-w-0">
            <h2 className={`${companyTitleSize} font-black text-slate-900 uppercase tracking-tight leading-none font-sans`}>
              {business.name || ''}
            </h2>
            {business.address && (
              <p className={`${companySubtitleSize} text-slate-500 mt-0.5 leading-tight font-sans font-medium`}>
                {business.address}
              </p>
            )}
            {business.phone && (
              <p className={`${companySubtitleSize} text-slate-500 leading-none mt-0.5 font-sans font-medium`}>
                Tel: {business.phone}
              </p>
            )}
            {(business.email || business.website) && (
              <p className={`${isCompact ? 'text-[8.5px]' : (isVoucher ? 'text-[9px]' : 'text-[10.5px]')} text-slate-400 leading-none mt-0.5 font-sans font-medium`}>
                {business.email && `E-mail: ${business.email}`} {business.website && ` internet-http://${business.website}`}
              </p>
            )}
          </div>
        </div>

        {/* Centered TITLE Box */}
        <div className={`flex justify-center ${titleMarginClass}`}>
          <div className={`border border-slate-800 rounded uppercase leading-none text-slate-800 bg-white ${titleBoxClass}`}>
            {isVoucher ? 'VOUCHER' : 'RECEIPT'}
          </div>
        </div>

        {isVoucher ? (
          <>
            {/* Customer Information Grid (Bilingual / Traditional Style) */}
            <div className={`grid grid-cols-2 mt-1 border-b border-slate-200 ${isCompact ? 'gap-1.5 pb-1' : 'gap-3 pb-2'}`}>
              {/* Left Column: Name, Phone & Address */}
              <div className={`space-y-1 ${isCompact ? 'text-[10px]' : 'text-[11.5px]'}`}>
                <div className="flex items-center gap-1">
                  <span className={`font-bold text-slate-600 shrink-0 select-none ${isCompact ? 'text-[9.5px]' : 'text-[11px]'}`}>Name:</span>
                  <AutoResizeTextarea
                    value={client.name}
                    onChange={(e) => updateClient('name', e.target.value)}
                    placeholder="Silver Star Mountain"
                    className={`flex-1 font-mono font-bold text-blue-700 bg-transparent border-b border-dotted border-slate-400 focus:border-slate-800 px-1 py-0 outline-none min-h-[16px] resize-none overflow-hidden leading-tight ${isCompact ? 'text-[10px]' : 'text-[11.5px]'}`}
                    readOnly={isReadOnly}
                    disabled={isReadOnly}
                  />
                </div>
                <div className="flex items-center gap-1">
                  <span className={`font-bold text-slate-600 shrink-0 select-none ${isCompact ? 'text-[9.5px]' : 'text-[11px]'}`}>Phone:</span>
                  <input
                    type="text"
                    value={client.phone || ''}
                    onChange={(e) => updateClient('phone', e.target.value)}
                    placeholder="09-789999938"
                    className={`flex-1 font-mono font-bold text-blue-700 bg-transparent border-b border-dotted border-slate-400 focus:border-slate-800 px-1 py-0 outline-none ${isCompact ? 'text-[10px]' : 'text-[11.5px]'}`}
                    readOnly={isReadOnly}
                    disabled={isReadOnly}
                  />
                </div>
                <div className="flex items-start gap-1">
                  <span className={`font-bold text-slate-600 shrink-0 select-none mt-0.5 ${isCompact ? 'text-[9.5px]' : 'text-[11px]'}`}>Address:</span>
                  <AutoResizeTextarea
                    value={client.address}
                    onChange={(e) => updateClient('address', e.target.value)}
                    placeholder="Yangon, Myanmar"
                    className={`flex-1 min-w-0 w-full font-mono font-bold text-blue-700 bg-transparent border-b border-dotted border-slate-400 focus:border-slate-800 px-1 py-0 outline-none leading-tight min-h-[16px] break-words whitespace-pre-wrap ${isCompact ? 'text-[10px]' : 'text-[11.5px]'}`}
                    readOnly={isReadOnly}
                    disabled={isReadOnly}
                  />
                </div>
              </div>

              {/* Right Column: Serial No & Date */}
              <div className={`space-y-1 flex flex-col justify-between items-end ${isCompact ? 'text-[10px]' : 'text-[11.5px]'}`}>
                <div className="flex items-center gap-1 w-full justify-end">
                  <span className={`font-bold text-slate-600 shrink-0 select-none ${isCompact ? 'text-[9.5px]' : 'text-[11px]'}`}>Date:</span>
                  <input
                    type="text"
                    value={meta.issueDate}
                    onChange={(e) => updateMeta('issueDate', e.target.value)}
                    placeholder="30-6-26"
                    className={`w-28 text-center font-mono font-bold text-blue-700 bg-transparent border-b border-dotted border-slate-400 focus:border-slate-800 px-1 py-0 outline-none ${isCompact ? 'text-[10px]' : 'text-[11.5px]'}`}
                    readOnly={isReadOnly}
                    disabled={isReadOnly}
                  />
                </div>
                <div className="flex items-center gap-1 w-full justify-end">
                  <span className={`font-bold text-slate-500 shrink-0 select-none font-mono uppercase ${isCompact ? 'text-[9px]' : 'text-[10px]'}`}>Voucher No.</span>
                  <input 
                    type="text" 
                    value={meta.invoiceNumber || ''} 
                    onChange={(e) => updateMeta('invoiceNumber', e.target.value)} 
                    className={`w-20 text-center font-mono font-black text-red-600 bg-transparent border-b border-dotted border-slate-400 focus:border-slate-800 px-0.5 outline-none ${isCompact ? 'text-[10px]' : 'text-[11.5px]'}`} 
                    placeholder="11802"
                    readOnly={isReadOnly}
                    disabled={isReadOnly}
                  />
                </div>
              </div>
            </div>

            {/* Grid Table */}
            {(() => {
              const thPy = isCompact ? 'py-0.5' : 'py-1.5';
              const tableTextSize = isCompact ? 'text-[10.5px]' : 'text-[12px]';
              const tdPy = isCompact ? 'py-0.5' : 'py-1';
              const itemNoTextSize = isCompact ? 'text-[10px]' : 'text-[12px]';
              const descTextSize = isCompact ? 'text-[11px]' : 'text-[12px]';
              
              return (
                <div className={`border border-slate-400 rounded overflow-visible relative ${isCompact ? 'mt-1' : 'mt-2'}`}>
                  <table className={`w-full border-collapse ${tableTextSize}`}>
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-400 text-[11px] font-bold text-slate-700">
                        <th className={`border-r border-slate-400 ${thPy} px-1 w-[11%] text-center font-mono`}>
                          No.
                        </th>
                        <th className={`border-r border-slate-400 ${thPy} px-2 w-[44%] text-left font-mono`}>
                          Particulars
                        </th>
                        <th className={`border-r border-slate-400 ${thPy} px-1 w-[12%] text-center font-mono`}>
                          Qty
                        </th>
                        <th className={`border-r border-slate-400 ${thPy} px-1.5 w-[15%] text-right font-mono`}>
                          Rate
                        </th>
                        <th className={`${thPy} px-2 w-[18%] text-right font-mono`}>
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => {
                        const q = parseFloat(item.quantity as any) || 0;
                        const p = parseFloat(item.price as any) || 0;
                        const itemTotal = q * p;
                        return (
                          <tr key={item.id} className="border-b border-slate-300 relative group hover:bg-slate-50/50">
                            <td className={`border-r border-slate-300 ${tdPy} text-center font-mono font-bold text-slate-600 px-1 relative`}>
                              <div className="flex items-center justify-between gap-1 w-full h-full min-h-[22px]">
                                <button 
                                  type="button"
                                  onClick={() => deleteItemIndex(idx)}
                                  className="text-red-500 hover:text-red-700 bg-transparent hover:bg-red-50 cursor-pointer print:hidden p-0.5 rounded transition-colors shrink-0"
                                  title="Delete item"
                                  disabled={isReadOnly}
                                >
                                  <Trash2 size={10} className="stroke-[2.5]" />
                                </button>
                                <input
                                  type="text"
                                  value={item.itemNo !== undefined ? item.itemNo : String(idx + 1)}
                                  onChange={(e) => updateItem(idx, 'itemNo', e.target.value)}
                                  className={`w-full text-center bg-transparent outline-none border-none py-0 px-0.5 font-mono text-slate-800 focus:ring-0 placeholder:text-slate-300 font-bold ${itemNoTextSize}`}
                                  readOnly={isReadOnly}
                                  disabled={isReadOnly}
                                />
                              </div>
                            </td>
                            <td className={`border-r border-slate-300 ${tdPy} px-1`}>
                              <AutoResizeTextarea
                                value={item.description}
                                onChange={(e) => updateItem(idx, 'description', e.target.value)}
                                placeholder="Enter description..."
                                className={`w-full bg-transparent outline-none border-none py-0 px-1 text-slate-800 font-medium placeholder:text-slate-300 focus:ring-0 leading-tight ${descTextSize}`}
                                readOnly={isReadOnly}
                                disabled={isReadOnly}
                              />
                            </td>
                            <td className={`border-r border-slate-300 ${tdPy} px-0.5`}>
                              <input
                                type="text"
                                value={item.quantity === 0 ? '' : item.quantity}
                                onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                                placeholder="0"
                                className={`w-full text-center bg-transparent outline-none border-none py-0 px-0.5 font-mono text-slate-800 focus:ring-0 placeholder:text-slate-300 ${itemNoTextSize}`}
                                readOnly={isReadOnly}
                                disabled={isReadOnly}
                              />
                            </td>
                            <td className={`border-r border-slate-300 ${tdPy} px-0.5`}>
                              <input
                                type="text"
                                value={item.price === 0 ? '' : item.price}
                                onChange={(e) => updateItem(idx, 'price', e.target.value)}
                                placeholder="0"
                                className={`w-full text-right bg-transparent outline-none border-none py-0 px-1 font-mono text-slate-800 focus:ring-0 placeholder:text-slate-300 ${itemNoTextSize}`}
                                readOnly={isReadOnly}
                                disabled={isReadOnly}
                              />
                            </td>
                            <td className={`${tdPy} px-2 text-right font-mono font-bold text-slate-700 ${itemNoTextSize}`}>
                              {itemTotal !== 0 ? itemTotal.toLocaleString() : ''}
                            </td>
                          </tr>
                        );
                      })}
                      
                      {/* Fill up remaining rows to reach a minimum of 5 rows for standard layout (1 row for voucher), making them fully interactive/typable */}
                      {Array.from({ length: Math.max(0, (isVoucher ? 1 : 5) - items.length) }).map((_, idx) => {
                        const placeholderIdx = items.length + idx;
                        const handlePlaceholderChange = (field: string, value: any) => {
                          if (!onChange) return;
                          const updatedItems = [...items];
                          while (updatedItems.length <= placeholderIdx) {
                            updatedItems.push({
                              id: `item-${Date.now()}-${updatedItems.length}`,
                              description: '',
                              quantity: 0,
                              price: 0,
                              taxRate: 0,
                              itemNo: String(updatedItems.length + 1)
                            });
                          }
                          let parsedVal = value;
                          if (field === 'quantity' || field === 'price') {
                            if (value === '' || value === '-') {
                              parsedVal = value;
                            } else {
                              const num = Number(value);
                              parsedVal = isNaN(num) ? value : num;
                            }
                          }
                          updatedItems[placeholderIdx] = {
                            ...updatedItems[placeholderIdx],
                            [field]: parsedVal
                          };
                          recalculateAndChange(updatedItems);
                        };
     
                        return (
                          <tr key={`empty-${idx}`} className={`border-b border-slate-300 relative group ${isCompact ? 'h-6' : 'h-7'}`}>
                            {/* No. Column */}
                            <td className={`border-r border-slate-300 text-center font-mono font-bold text-slate-600 px-1 ${tdPy}`}>
                              <input
                                type="text"
                                value={String(placeholderIdx + 1)}
                                onChange={(e) => handlePlaceholderChange('itemNo', e.target.value)}
                                className={`w-full text-center bg-transparent outline-none border-none py-0 px-0.5 font-mono text-slate-800 focus:ring-0 placeholder:text-slate-300 font-bold ${itemNoTextSize}`}
                                readOnly={isReadOnly}
                                disabled={isReadOnly}
                              />
                            </td>
                            {/* Description Column */}
                            <td className={`border-r border-slate-300 px-1 ${tdPy}`}>
                              <input
                                type="text"
                                value=""
                                onChange={(e) => handlePlaceholderChange('description', e.target.value)}
                                placeholder=""
                                className={`w-full bg-transparent outline-none border-none py-0 px-1 text-slate-800 font-medium placeholder:text-slate-300 focus:ring-0 leading-tight ${descTextSize}`}
                                readOnly={isReadOnly}
                                disabled={isReadOnly}
                              />
                            </td>
                            {/* Quantity Column */}
                            <td className={`border-r border-slate-300 px-0.5 ${tdPy}`}>
                              <input
                                type="text"
                                value=""
                                onChange={(e) => handlePlaceholderChange('quantity', e.target.value)}
                                placeholder="0"
                                className={`w-full text-center bg-transparent outline-none border-none py-0 px-0.5 font-mono text-slate-800 focus:ring-0 placeholder:text-slate-300 ${itemNoTextSize}`}
                                readOnly={isReadOnly}
                                disabled={isReadOnly}
                              />
                            </td>
                            {/* Rate Column */}
                            <td className={`border-r border-slate-300 px-0.5 ${tdPy}`}>
                              <input
                                type="text"
                                value=""
                                onChange={(e) => handlePlaceholderChange('price', e.target.value)}
                                placeholder="0"
                                className={`w-full text-right bg-transparent outline-none border-none py-0 px-1 font-mono text-slate-800 focus:ring-0 placeholder:text-slate-300 ${itemNoTextSize}`}
                                readOnly={isReadOnly}
                                disabled={isReadOnly}
                              />
                            </td>
                            {/* Amount Column */}
                            <td className={`${tdPy} px-2 text-right font-mono font-bold text-slate-700 ${itemNoTextSize}`}>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}
 
            {/* Add Line button */}
            <div className="flex justify-start mt-1 print:hidden">
              <button 
                onClick={addItem}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 border border-dashed border-blue-300 rounded px-2 py-0.5 bg-blue-50/50"
              >
                + Add Line Item
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Date & Serial Number for Receipt on the Right */}
            <div className="flex flex-col items-end gap-2.5 mt-2 text-[14px]">
              {/* Date line with full underline */}
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-600 shrink-0 select-none text-[14.5px]">Date :</span>
                <input
                  type="text"
                  value={meta.issueDate}
                  onChange={(e) => updateMeta('issueDate', e.target.value)}
                  placeholder="30-6-26"
                  className="w-32 text-center font-mono font-bold text-blue-700 bg-transparent border-b border-dotted border-slate-400 focus:border-slate-800 px-1 py-0.5 outline-none text-[14.5px]"
                />
              </div>
              {/* Receipt No line displaying ONLY numbers */}
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-red-600 font-mono text-[15.5px] uppercase">No.</span>
                <input 
                  type="text" 
                  value={meta.invoiceNumber ? meta.invoiceNumber.replace(/\D/g, '') : ''} 
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, '');
                    updateMeta('invoiceNumber', cleaned);
                  }} 
                  className="w-24 text-center font-mono font-black text-red-600 bg-transparent border-b border-dotted border-slate-400 focus:border-slate-800 px-1 py-0.5 outline-none text-[16px]" 
                  placeholder="5555"
                />
              </div>
            </div>

            {/* Traditional Form Fields with dotted underlines for Receipt */}
            <div className="mt-6 sm:mt-8 text-[12.5px] leading-[2.5] font-bold text-slate-600 tracking-wide text-justify">
              <span className="select-none">Received with thanks the sum of </span>
              <span className="border-b border-dotted border-slate-400 pb-0.5 inline-block min-w-[125px] max-w-full break-words whitespace-normal align-bottom text-center">
                <span className="inline-flex items-center align-middle mr-1">
                  {!isReadOnly && (
                    <select
                      value={
                        ['TOTAL:', 'ADV:', 'BALANCE:'].includes((meta.customTotalLabel || 'Total:').toUpperCase().trim().replace(/BAL:/g, 'BALANCE:'))
                          ? (meta.customTotalLabel || 'Total:').toUpperCase().trim().replace(/BAL:/g, 'BALANCE:')
                          : 'CUSTOM'
                      }
                      onChange={(e) => {
                        if (e.target.value !== 'CUSTOM') {
                          updateMeta('customTotalLabel', e.target.value);
                        }
                      }}
                      className="print:hidden export-hidden text-[9.5px] font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded px-1 py-0 mr-1 cursor-pointer outline-none focus:ring-1 focus:ring-blue-500 transition-colors"
                      title="Quick pick label or click text to write manually"
                    >
                      <option value="TOTAL:">TOTAL:</option>
                      <option value="ADV:">ADV:</option>
                      <option value="BALANCE:">BALANCE:</option>
                      <option value="CUSTOM">Custom...</option>
                    </select>
                  )}
                  <InlineEditableSpan
                    value={meta.customTotalLabel !== undefined ? meta.customTotalLabel : 'Total:'}
                    onChange={(val) => updateMeta('customTotalLabel', val)}
                    placeholder="Total:"
                    className={`inline-editable font-bold text-slate-500 text-[11px] uppercase tracking-wide outline-none ${isReadOnly ? 'pointer-events-none' : 'cursor-text hover:bg-slate-100/80 px-0.5 rounded'}`}
                    isReadOnly={isReadOnly}
                  />
                </span>
                <span className="text-blue-700 font-mono font-bold select-none">(</span>
                <InlineEditableSpan
                  value={meta.customTotal !== undefined ? meta.customTotal : (total > 0 ? `${total.toLocaleString(undefined, { minimumFractionDigits: 0 })}/-` : '')}
                  onChange={(val) => updateMeta('customTotal', val)}
                  placeholder="960,000/-"
                  className={`inline-editable font-mono font-black text-blue-700 outline-none px-1 text-[12.5px] ${isReadOnly ? 'pointer-events-none' : 'cursor-text'}`}
                  isReadOnly={isReadOnly}
                />
                <span className="text-blue-700 font-mono font-bold select-none">)</span>
              </span>
              <span className="select-none"> as payment towards </span>
              <span className="border-b border-dotted border-slate-400 pb-0.5 inline-block min-w-[250px] max-w-full break-words whitespace-normal align-bottom">
                <InlineEditableSpan
                  value={meta.re || ''}
                  onChange={(val) => updateMeta('re', val)}
                  placeholder="e.g. GPS VL 141"
                  className={`inline-editable font-mono font-bold text-blue-700 outline-none px-1 text-[12.5px] ${isReadOnly ? 'pointer-events-none' : 'cursor-text'}`}
                  isReadOnly={isReadOnly}
                />
              </span>
              <span className="select-none"> ( </span>
              <span className="border-b border-dotted border-slate-400 pb-0.5 inline-block min-w-[40px] max-w-full break-words whitespace-normal align-bottom text-center">
                <InlineEditableSpan
                  value={meta.customPcs !== undefined ? String(meta.customPcs) : String(items.reduce((sum, item) => sum + item.quantity, 0))}
                  onChange={(val) => updateMeta('customPcs', val)}
                  placeholder="0"
                  className={`inline-editable font-mono font-black text-blue-700 outline-none px-1 text-[13px] ${isReadOnly ? 'pointer-events-none' : 'cursor-text'}`}
                  isReadOnly={isReadOnly}
                />
              </span>
              <span className="select-none"> ) pcs. Sub period ( </span>
              <span className="border-b border-dotted border-slate-400 pb-0.5 inline-block min-w-[120px] max-w-full break-words whitespace-normal align-bottom text-center">
                <InlineEditableSpan
                  value={meta.subPeriod !== undefined ? meta.subPeriod : 'Cash'}
                  onChange={(val) => updateMeta('subPeriod', val)}
                  placeholder="Cash"
                  className={`inline-editable font-bold text-blue-700 outline-none px-1 text-[12.5px] ${isReadOnly ? 'pointer-events-none' : 'cursor-text'}`}
                  isReadOnly={isReadOnly}
                />
              </span>
              <span className="select-none"> ) from </span>
              <span className="border-b border-dotted border-slate-400 pb-0.5 inline-block min-w-[200px] max-w-full break-words whitespace-normal align-bottom">
                <InlineEditableSpan
                  value={client.name}
                  onChange={(val) => updateClient('name', val)}
                  placeholder="Client Name"
                  className={`inline-editable font-serif italic text-blue-700 font-black outline-none px-1 text-[14.5px] ${isReadOnly ? 'pointer-events-none' : 'cursor-text'}`}
                  isReadOnly={isReadOnly}
                />
              </span>
            </div>

            {/* Traditional Invoice No. box for Receipt */}
            <div className="mt-8 sm:mt-10 flex justify-start pl-1">
              <div className="border border-slate-700 rounded-sm px-4 py-1.5 flex items-center bg-white shadow-sm gap-2 text-[14px]">
                <span className="font-bold text-slate-700 select-none">Invoice No.</span>
                <input
                  type="text"
                  value={meta.serialNumber || ''}
                  onChange={(e) => updateMeta('serialNumber', e.target.value)}
                  className="w-20 text-center font-mono font-black text-blue-700 bg-transparent border-b border-dotted border-slate-300 focus:border-slate-800 outline-none text-[15px] p-0"
                  placeholder="8888"
                  readOnly={isReadOnly}
                  disabled={isReadOnly}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {isVoucher ? (
        /* Footer Area with Grand Totals and Signature lines for Voucher */
        <div className="mt-4 grid grid-cols-2 gap-4 items-end">
          {/* Left Side: Signature & Social */}
          <div className="flex flex-col justify-end h-full">
            {/* Signature Line */}
            <div className="flex flex-col items-center">
              <div className="w-4/5 border-t border-dashed border-slate-400 mt-6" />
              <div className="text-center mt-1">
                <div className="text-[11px] font-mono font-bold text-slate-700 leading-none">Received by</div>
              </div>
            </div>

            {/* Facebook Link */}
            <div className="mt-4 flex items-center justify-center gap-1 text-[9.5px] text-slate-500">
              <svg className="w-2.5 h-2.5 text-blue-600 fill-blue-600" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
              <span className="font-mono">facebook.com/DPSMyanmar</span>
            </div>
          </div>

          {/* Right Side: Totals Grid & Thank You */}
          <div className="flex flex-col justify-end">
            {/* Summary Block */}
            <div className="border border-slate-400 rounded overflow-hidden text-[11px]">
              {/* Total */}
              <div className="flex border-b border-slate-300">
                <div className="w-1/2 bg-slate-50 px-2 py-1.5 font-mono font-bold text-slate-700 border-r border-slate-300 flex flex-col justify-center">
                  <div className="uppercase leading-none">Total</div>
                </div>
                <div className="w-1/2 px-2 py-1.5 text-right font-mono font-black text-slate-800 text-[12.5px] self-center">
                  {total.toLocaleString()}/-
                </div>
              </div>
              {/* Advance */}
              <div className="flex border-b border-slate-300">
                <div className="w-1/2 bg-slate-50 px-2 py-1.5 font-mono font-bold text-slate-700 border-r border-slate-300 flex flex-col justify-center">
                  <div className="uppercase leading-none">Advance</div>
                </div>
                <div className="w-1/2 px-2 py-0 text-right flex items-center justify-end">
                  <input 
                    type="text" 
                    value={meta.advance || ''} 
                    onChange={(e) => updateMeta('advance', e.target.value)}
                    placeholder=""
                    readOnly={isReadOnly}
                    disabled={isReadOnly}
                    className="w-full text-right bg-transparent outline-none border-none py-1 px-0 font-mono font-black text-slate-800 focus:ring-0 placeholder:text-slate-300 text-[12.5px] self-center"
                  />
                  <span className="font-mono font-black text-slate-800 text-[12.5px] ml-0.5 select-none self-center">/-</span>
                </div>
              </div>
              {/* Balance */}
              <div className="flex">
                <div className="w-1/2 bg-slate-50 px-2 py-1.5 font-mono font-bold text-slate-700 border-r border-slate-300 flex flex-col justify-center">
                  <div className="uppercase leading-none">Balance</div>
                </div>
                <div className="w-1/2 px-2 py-0 text-right flex items-center justify-end">
                  <input 
                    type="text" 
                    value={meta.balance !== undefined ? meta.balance : defaultBalanceValue} 
                    onChange={(e) => updateMeta('balance', e.target.value)}
                    placeholder=""
                    readOnly={isReadOnly}
                    disabled={isReadOnly}
                    className="w-full text-right bg-transparent outline-none border-none py-1 px-0 font-mono font-black text-blue-700 focus:ring-0 placeholder:text-slate-300 text-[12.5px] self-center"
                  />
                  <span className="font-mono font-black text-blue-700 text-[12.5px] ml-0.5 select-none self-center">/-</span>
                </div>
              </div>
            </div>

            {/* Thank You Note */}
            <div className="text-right mt-3">
              <span className="font-serif italic text-slate-600 font-bold tracking-wide text-[12px]">
                D.P.S Thank you very much
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Footer Area with Signature Blocks for Receipt */
        <div className="mt-12 sm:mt-16 flex flex-col">
          <div className="grid grid-cols-2 gap-6 pt-1">
            {/* PAID BY Signature Block */}
            <div className="flex flex-col items-center text-center relative">
              <div className="h-12 flex items-end justify-center mb-1.5 select-none pointer-events-none" />
              <div className="w-2/3 border-t border-slate-400" />
              <span className="text-[13px] font-black text-slate-600 uppercase tracking-widest mt-1.5">Paid By</span>
            </div>

            {/* RECEIVED BY Signature Block with Rubber Stamp */}
            <div className="flex flex-col items-center text-center relative">
              <div className="h-12 flex items-end justify-center mb-1.5" />
              <div className="w-2/3 border-t border-slate-400" />
              <span className="text-[13px] font-black text-slate-600 uppercase tracking-widest mt-1.5">Received By</span>
              <span className="text-[10.5px] text-slate-400 scale-90 font-medium origin-top tracking-normal leading-none mt-1">
                On behalf of D.P.S
              </span>
            </div>
          </div>

          {/* Facebook Link at the very bottom center of Receipt */}
          <div className="mt-10 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <svg className="w-3.5 h-3.5 text-blue-600 fill-blue-600" viewBox="0 0 24 24">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
            </svg>
            <span className="font-mono font-medium">facebook.com/DPSMyanmar</span>
          </div>
        </div>
      )}
    </div>
  );
}

// Simple fallback logo icon
function BuildingIcon({ color, size }: { color: string; size: number }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke={color} 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <rect width="16" height="20" x="4" y="2" rx="2" ry="2"/>
      <path d="M9 22v-4h6v4"/>
      <path d="M8 6h.01"/>
      <path d="M16 6h.01"/>
      <path d="M12 6h.01"/>
      <path d="M12 10h.01"/>
      <path d="M12 14h.01"/>
      <path d="M16 10h.01"/>
      <path d="M16 14h.01"/>
      <path d="M8 10h.01"/>
      <path d="M8 14h.01"/>
    </svg>
  );
}

// =========================================================
// HELPER COMPONENT: CUSTOM PRINTABLE STICKERS SHEET (21.6cm x 17.4cm)
// =========================================================
interface StickersSheetProps {
  invoice: Invoice;
  onChange?: (updatedInvoice: Invoice) => void;
}

function StickersSheet({ invoice, onChange }: StickersSheetProps) {
  const { client, meta } = invoice;

  const updateSticker = (stickerIdx: number, field: 'name' | 'phone' | 'address' | 'remark', value: string) => {
    if (!onChange) return;
    const currentStickers = [...(meta.stickers || [])];
    while (currentStickers.length < 12) {
      currentStickers.push({
        name: '',
        phone: '',
        address: '',
        remark: ''
      });
    }
    currentStickers[stickerIdx] = {
      ...currentStickers[stickerIdx],
      [field]: value
    };
    onChange({
      ...invoice,
      meta: {
        ...invoice.meta,
        stickers: currentStickers
      }
    });
  };

  const getStickerValue = (stickerIdx: number) => {
    const sticker = meta.stickers?.[stickerIdx];
    if (sticker) {
      return sticker;
    }
    return {
      name: '',
      phone: '',
      address: '',
      remark: ''
    };
  };

  const fillSingleSticker = (stickerIdx: number) => {
    if (!onChange) return;
    const currentStickers = [...(meta.stickers || [])];
    while (currentStickers.length < 12) {
      currentStickers.push({
        name: '',
        phone: '',
        address: '',
        remark: ''
      });
    }
    currentStickers[stickerIdx] = {
      name: client?.name || '',
      phone: client?.phone || '',
      address: client?.address || '',
      remark: client?.attn ? `Attn: ${client.attn}` : ''
    };
    onChange({
      ...invoice,
      meta: {
        ...invoice.meta,
        stickers: currentStickers
      }
    });
  };

  const fillAllWithClient = () => {
    if (!onChange) return;
    const synced = Array.from({ length: 12 }).map(() => ({
      name: client?.name || '',
      phone: client?.phone || '',
      address: client?.address || '',
      remark: client?.attn ? `Attn: ${client.attn}` : ''
    }));
    onChange({
      ...invoice,
      meta: {
        ...invoice.meta,
        stickers: synced
      }
    });
  };

  const clearSingleSticker = (stickerIdx: number) => {
    if (!onChange) return;
    const currentStickers = [...(meta.stickers || [])];
    while (currentStickers.length < 12) {
      currentStickers.push({
        name: '',
        phone: '',
        address: '',
        remark: ''
      });
    }
    currentStickers[stickerIdx] = {
      name: '',
      phone: '',
      address: '',
      remark: ''
    };
    onChange({
      ...invoice,
      meta: {
        ...invoice.meta,
        stickers: currentStickers
      }
    });
  };

  const clearAllStickers = () => {
    if (!onChange) return;
    if (window.confirm('Are you sure you want to clear all text in the 12 stickers?')) {
      const cleared = Array.from({ length: 12 }).map(() => ({
        name: '',
        phone: '',
        address: '',
        remark: ''
      }));
      onChange({
        ...invoice,
        meta: {
          ...invoice.meta,
          stickers: cleared
        }
      });
    }
  };

  return (
    <div className="flex flex-col h-full w-full justify-between select-text relative">
      {/* Floating control buttons inside preview but hidden in print */}
      <div className="absolute top-[-45px] right-2 flex gap-2 print:hidden z-30">
        <button
          type="button"
          onClick={fillAllWithClient}
          className="px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-[#0a4b9b] border border-sky-200 rounded-lg text-[10px] font-extrabold transition-all shadow-sm flex items-center gap-1 cursor-pointer"
          title="Reset all 12 stickers to match current customer information"
        >
          <Sparkles size={11} />
          <span>Sync Customer to All</span>
        </button>
        <button
          type="button"
          onClick={clearAllStickers}
          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-extrabold transition-all shadow-sm flex items-center gap-1 cursor-pointer"
          title="Clear all fields in all stickers"
        >
          <span>Clear All</span>
        </button>
      </div>

      {/* Printer instructions (hidden in print) */}
      <div className="mb-4 p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-[11px] text-slate-600 leading-relaxed print:hidden flex items-start gap-2.5 shadow-sm">
        <div className="p-1.5 bg-blue-100/80 rounded-lg text-[#0a4b9b] mt-0.5 shrink-0">
          <Printer size={13} className="animate-pulse" />
        </div>
        <div>
          <span className="font-extrabold text-[#0a4b9b] block mb-0.5 text-[11px] uppercase tracking-wide">Sticker Paper Settings & Guidelines (A4 Optimized)</span>
          <p className="font-semibold text-slate-700">
            Calibrated for standard <strong className="text-slate-900 font-extrabold">17.4cm x 21.6cm</strong> label sheets (12 stickers, 2 columns x 6 rows). 
            Empty boxes are completely hidden in print & downloads to save sticker paper!
          </p>
          <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-2 text-[10px] font-bold text-slate-500">
            <div>
              <span className="text-[#0a4b9b] block text-[9px] uppercase tracking-wider mb-0.5">1. Paper Size</span>
              Select <span className="text-slate-800 font-extrabold">A4 portrait</span> in your print dialog.
            </div>
            <div>
              <span className="text-[#0a4b9b] block text-[9px] uppercase tracking-wider mb-0.5">2. Scale</span>
              Select <span className="text-slate-800 font-extrabold">Fit to Page / Fit to paper size</span>.
            </div>
            <div>
              <span className="text-[#0a4b9b] block text-[9px] uppercase tracking-wider mb-0.5">3. Margins</span>
              Set Margins to <span className="text-slate-800 font-extrabold">None (0mm)</span> for accurate layout alignment.
            </div>
          </div>
        </div>
      </div>

      {/* 
        Sticker grid:
        Width is scaled into standard A4:
        Width is exactly 210mm, height is exactly 297mm.
        Padding: Top & Bottom = 4.1mm, Left & Right = 7.8mm.
        Columns: 2 columns of 95.4mm each. Column Gap = 3.6mm.
        Rows: 6 rows of 45.4mm each. Row Gap = 3.3mm.
      */}
      <div 
        style={{
          width: '210mm',
          height: '297mm',
          paddingTop: '4.1mm',
          paddingBottom: '4.1mm',
          paddingLeft: '7.8mm',
          paddingRight: '7.8mm',
          display: 'grid',
          gridTemplateColumns: '95.4mm 95.4mm',
          gridTemplateRows: 'repeat(6, 45.4mm)',
          columnGap: '3.6mm',
          rowGap: '3.3mm',
          boxSizing: 'border-box',
        }}
        className="sticker-sheet-grid bg-[#faf7e6] rounded-lg shadow-inner overflow-hidden print:shadow-none print:rounded-none"
      >
        {Array.from({ length: 12 }).map((_, idx) => {
          const stickerData = getStickerValue(idx);
          const isEmpty = !stickerData.name && !stickerData.phone && !stickerData.address && !stickerData.remark;

          return (
            <div
              key={idx}
              style={{
                width: '95.4mm',
                height: '45.4mm',
                padding: '2.5mm 4mm',
                boxSizing: 'border-box',
              }}
              onClick={() => {
                if (isEmpty) {
                  fillSingleSticker(idx);
                }
              }}
              className={`rounded-sm border ${
                isEmpty 
                  ? 'empty-sticker-box border-dashed border-slate-200/80 bg-white/60 hover:bg-sky-50/40 cursor-pointer' 
                  : 'border-slate-200/60 bg-white'
              } shadow-sm print:shadow-none flex flex-col justify-between hover:border-[#0a4b9b]/50 hover:shadow-md transition-all relative group`}
            >
              {/* Sticker sequence index indicator (fades out on hover to show action buttons) */}
              <span className="absolute top-1.5 right-2 text-[8px] font-mono font-bold text-slate-300 print:hidden select-none group-hover:opacity-0 transition-opacity duration-150">
                #{idx + 1}
              </span>

              {/* Action buttons on the top right (visible on hover) */}
              {!isEmpty && (
                <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 flex items-center gap-1 print:hidden z-25 transition-opacity duration-150">
                  {/* Overwrite / Sync with customer details */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fillSingleSticker(idx);
                    }}
                    className="p-1 bg-sky-50 hover:bg-sky-100 text-[#0a4b9b] border border-sky-100 rounded-md shadow-sm cursor-pointer transition-all flex items-center justify-center"
                    title="Overwrite with current customer details"
                  >
                    <Sparkles size={9} />
                  </button>
                  {/* Delete / Clear individual sticker details */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearSingleSticker(idx);
                    }}
                    className="p-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100 rounded-md shadow-sm cursor-pointer transition-all flex items-center justify-center"
                    title="Clear this sticker's text"
                  >
                    <Trash2 size={9} />
                  </button>
                </div>
              )}

              {/* Centered big button for completely empty stickers */}
              {isEmpty && (
                <div className="absolute inset-0 flex items-center justify-center print:hidden pointer-events-none z-20">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation(); // Prevent click bubble
                      fillSingleSticker(idx);
                    }}
                    className="pointer-events-auto px-2 py-1 bg-sky-50 hover:bg-sky-100 text-[#0a4b9b] border border-sky-200 rounded-full text-[9px] font-black shadow-sm flex items-center gap-1 cursor-pointer transition-transform hover:scale-105 active:scale-95"
                  >
                    <Sparkles size={10} />
                    <span>Fill Customer</span>
                  </button>
                </div>
              )}

              {/* Inner inputs wrapper - completely hidden in print when sticker is empty */}
              <div className={`flex flex-col h-full justify-between ${isEmpty ? 'print:hidden' : ''}`}>
                {/* To: Customer Name */}
                <div className="flex items-center gap-1.5 w-full min-w-0">
                  <span className="text-[12px] font-black text-[#0a4b9b] tracking-wider uppercase shrink-0">TO:</span>
                  <input
                    type="text"
                    value={stickerData.name}
                    onChange={(e) => updateSticker(idx, 'name', e.target.value)}
                    placeholder="Customer Name"
                    className="w-full font-black text-slate-900 bg-transparent border-none outline-none p-0 focus:ring-0 leading-none text-[16px] uppercase placeholder:text-slate-200"
                  />
                </div>

                {/* Phone */}
                <div className="flex items-center gap-1.5 w-full min-w-0 -mt-0.5">
                  <span className="text-[11px] font-bold text-slate-400 uppercase shrink-0">TEL:</span>
                  <input
                    type="text"
                    value={stickerData.phone}
                    onChange={(e) => updateSticker(idx, 'phone', e.target.value)}
                    placeholder="Phone Number"
                    className="w-full font-bold text-slate-700 bg-transparent border-none outline-none p-0 focus:ring-0 leading-none text-[13.5px] placeholder:text-slate-200"
                  />
                </div>

                {/* Address with larger text (13.5px) and auto-adapting height */}
                <div className="flex-1 min-h-[1.5em] flex items-start w-full mt-1.5">
                  <textarea
                    value={stickerData.address}
                    onChange={(e) => updateSticker(idx, 'address', e.target.value)}
                    placeholder="Delivery Address..."
                    rows={stickerData.address.includes('\n') || stickerData.address.length > 32 ? 2 : 1}
                    className="w-full text-slate-800 font-bold bg-transparent border-none outline-none p-0 focus:ring-0 text-[13.5px] leading-tight resize-none overflow-hidden placeholder:text-slate-200"
                  />
                </div>

                {/* From / Sender Information (New) */}
                <div className="border-t border-dashed border-slate-200 pt-1 flex items-center justify-between text-[11.5px] font-bold text-slate-500 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-extrabold text-[#0a4b9b] uppercase">From:</span>
                    <span className="text-slate-800 font-extrabold">DPS</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-extrabold text-[#0a4b9b] uppercase">TEL:</span>
                    <span className="text-slate-800 font-extrabold font-mono">(95-9)774204020</span>
                  </div>
                </div>

                {/* Remark (Moved 1 line up, converted to dynamic-line textarea) */}
                <div className="border-t border-dashed border-slate-200 pt-1 flex flex-col w-full min-w-0 shrink-0">
                  <div className="flex items-start gap-1.5 w-full min-w-0">
                    <span className="text-[10.5px] font-bold text-amber-600 shrink-0 uppercase tracking-tight mt-0.5">REMARK:</span>
                    <textarea
                      value={stickerData.remark}
                      onChange={(e) => updateSticker(idx, 'remark', e.target.value)}
                      placeholder="Enter remark (up to 2 lines)..."
                      rows={stickerData.remark.includes('\n') || stickerData.remark.length > 32 ? 2 : 1}
                      className="w-full italic font-bold text-slate-500 bg-transparent border-none outline-none p-0 focus:ring-0 text-[12px] leading-tight resize-none overflow-hidden placeholder:text-slate-300"
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// =========================================================
// HELPER COMPONENT: COMPACT POS RECEIPT SLIP (80mm Continuous Roll)
// =========================================================
interface PosReceiptSlipProps {
  invoice: Invoice;
  onChange?: (updatedInvoice: Invoice) => void;
}

function PosReceiptSlip({ invoice, onChange }: PosReceiptSlipProps) {
  const { meta, business, client, items, payment, total } = invoice;

  const updateMeta = (field: string, value: any) => {
    if (!onChange) return;
    onChange({
      ...invoice,
      meta: { ...invoice.meta, [field]: value }
    });
  };

  const updateClient = (field: string, value: any) => {
    if (!onChange) return;
    onChange({
      ...invoice,
      client: { ...invoice.client, [field]: value }
    });
  };

  const updateBusiness = (field: string, value: any) => {
    if (!onChange) return;
    onChange({
      ...invoice,
      business: { ...invoice.business, [field]: value }
    });
  };

  const updateItem = (index: number, field: string, value: any) => {
    if (!onChange) return;
    const updatedItems = [...items];
    let parsedVal = value;
    if (field === 'quantity' || field === 'price') {
      if (value === '' || value === '-') {
        parsedVal = value;
      } else {
        const num = Number(value);
        parsedVal = isNaN(num) ? value : num;
      }
    }
    
    updatedItems[index] = {
      ...updatedItems[index],
      [field]: parsedVal
    };

    recalculateAndChange(updatedItems);
  };

  const deleteItemIndex = (index: number) => {
    if (!onChange) return;
    const updatedItems = items.filter((_, idx) => idx !== index);
    recalculateAndChange(updatedItems);
  };

  const addItem = () => {
    if (!onChange) return;
    const newItem: InvoiceItem = {
      id: `item-${Date.now()}`,
      description: '',
      quantity: 1,
      price: 0,
      taxRate: 0
    };
    recalculateAndChange([...items, newItem]);
  };

  const recalculateAndChange = (updatedItems: InvoiceItem[]) => {
    if (!onChange) return;
    let subtotalVal = 0;
    updatedItems.forEach(item => {
      const q = parseFloat(item.quantity as any) || 0;
      const p = parseFloat(item.price as any) || 0;
      subtotalVal += q * p;
    });

    const discountVal = subtotalVal * (invoice.globalDiscountRate / 100);
    const taxVal = (subtotalVal - discountVal) * (invoice.globalTaxRate / 100);
    const totalVal = subtotalVal - discountVal + taxVal + (invoice.shipping || 0);

    onChange({
      ...invoice,
      items: updatedItems,
      subtotal: Math.round(subtotalVal * 100) / 100,
      taxAmount: Math.round(taxVal * 100) / 100,
      discountAmount: Math.round(discountVal * 100) / 100,
      total: Math.round(totalVal * 100) / 100
    });
  };

  const currency = invoice.currency || 'Ks';

  return (
    <div className="w-full flex flex-col text-slate-900 font-mono text-[9px] bg-white p-1">
      {/* Centered Logo & Company Details */}
      <div className="text-center space-y-1">
        {business.logoUrl || dpsLogo ? (
          <img 
            src={business.logoUrl || dpsLogo} 
            alt="Logo" 
            className="w-10 h-auto mx-auto object-contain grayscale mix-blend-multiply mb-1" 
            referrerPolicy="no-referrer"
          />
        ) : null}
        
        <input
          type="text"
          value={business.name}
          onChange={(e) => updateBusiness('name', e.target.value)}
          className="w-full text-center font-bold text-[10px] bg-transparent border border-transparent hover:border-slate-200 focus:border-slate-800 focus:bg-slate-50 outline-none uppercase p-0.5"
          placeholder="BUSINESS NAME"
        />

        <textarea
          value={business.address}
          onChange={(e) => updateBusiness('address', e.target.value)}
          rows={2}
          className="w-full text-center text-[7.5px] leading-tight text-slate-600 bg-transparent border border-transparent hover:border-slate-200 focus:border-slate-800 focus:bg-white rounded p-0.5 outline-none resize-none overflow-hidden"
          placeholder="Business Address"
        />

        <div className="text-[7.5px] text-slate-600 flex flex-wrap justify-center gap-0.5">
          <span>Tel:</span>
          <input
            type="text"
            value={business.phone}
            onChange={(e) => updateBusiness('phone', e.target.value)}
            className="w-28 text-center bg-transparent border-b border-transparent hover:border-slate-200 focus:border-slate-800 outline-none text-[7.5px] p-0"
            placeholder="Phone Number"
          />
        </div>
      </div>

      {/* Divider */}
      <div className="text-slate-400 text-center select-none py-1 border-b border-dashed border-slate-300">
        --------------------------------------
      </div>

      {/* Meta Information */}
      <div className="space-y-0.5 py-1 text-[8px] text-slate-700">
        <div className="flex justify-between">
          <span>RECEIPT NO:</span>
          <input
            type="text"
            value={meta.invoiceNumber || ''}
            onChange={(e) => updateMeta('invoiceNumber', e.target.value)}
            className="w-20 text-right bg-transparent border-b border-transparent hover:border-slate-200 focus:border-slate-800 outline-none text-[8px] font-bold p-0"
            placeholder="Receipt #"
          />
        </div>
        <div className="flex justify-between">
          <span>DATE:</span>
          <input
            type="text"
            value={meta.issueDate || ''}
            onChange={(e) => updateMeta('issueDate', e.target.value)}
            className="w-28 text-right bg-transparent border-b border-transparent hover:border-slate-200 focus:border-slate-800 outline-none text-[8px] p-0"
            placeholder="Issue Date"
          />
        </div>
        <div className="flex justify-between items-center">
          <span>CASHIER:</span>
          <input
            type="text"
            value={business.signatureName || ''}
            onChange={(e) => updateBusiness('signatureName', e.target.value)}
            className="w-28 text-right bg-transparent border-b border-transparent hover:border-slate-200 focus:border-slate-800 outline-none text-[8px] p-0"
            placeholder="Cashier name"
          />
        </div>
        <div className="flex justify-between items-center">
          <span>CUSTOMER:</span>
          <input
            type="text"
            value={client.name || ''}
            onChange={(e) => updateClient('name', e.target.value)}
            className="w-28 text-right bg-transparent border-b border-transparent hover:border-slate-200 focus:border-slate-800 outline-none text-[8px] p-0 font-medium"
            placeholder="Walk-in Customer"
          />
        </div>
      </div>

      {/* Divider */}
      <div className="text-slate-400 text-center select-none py-1 border-b border-dashed border-slate-300">
        --------------------------------------
      </div>

      {/* Items Section */}
      <div className="py-1 space-y-1.5">
        <div className="flex justify-between font-bold text-slate-900 uppercase text-[8px]">
          <span>Item / Description</span>
          <span>Amount</span>
        </div>

        <div className="space-y-1.5">
          {items.map((item, idx) => (
            <div key={item.id} className="group relative">
              <div className="flex justify-between items-start gap-1">
                {/* Delete button (hidden in print) */}
                <button
                  type="button"
                  onClick={() => deleteItemIndex(idx)}
                  className="absolute -left-4 top-0.5 text-red-500 hover:text-red-700 font-bold text-xs print:hidden opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Delete Item"
                >
                  ×
                </button>
                <div className="flex-1 min-w-0">
                  <AutoResizeTextarea
                    value={item.description}
                    onChange={(e) => updateItem(idx, 'description', e.target.value)}
                    placeholder="Item description..."
                    className="w-full bg-transparent font-bold text-slate-800 border-none outline-none p-0 focus:ring-0 leading-tight resize-none text-[8.5px]"
                  />
                  
                  <div className="flex items-center gap-1 text-slate-500 text-[7.5px] mt-0.5">
                    <input
                      type="text"
                      value={item.quantity === 0 ? '' : item.quantity}
                      onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                      placeholder="0"
                      className="w-8 bg-transparent border-b border-transparent hover:border-slate-200 focus:border-slate-800 outline-none text-left p-0 text-[7.5px]"
                    />
                    <span>pcs x</span>
                    <input
                      type="text"
                      value={item.price === 0 ? '' : item.price}
                      onChange={(e) => updateItem(idx, 'price', e.target.value)}
                      placeholder="0"
                      className="w-12 bg-transparent border-b border-transparent hover:border-slate-200 focus:border-slate-800 outline-none text-left p-0 text-[7.5px]"
                    />
                  </div>
                </div>

                <div className="text-right font-bold text-slate-800 text-[8.5px] shrink-0 pt-0.5 font-mono">
                  {(item.quantity * item.price).toLocaleString()}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Add Item Trigger button */}
        <button
          type="button"
          onClick={addItem}
          className="w-full flex items-center justify-center gap-1 py-1 mt-1 border border-dashed border-slate-300 rounded hover:bg-slate-50 text-slate-500 text-[7.5px] font-bold cursor-pointer print:hidden"
        >
          <Plus size={8} />
          <span>Add Item</span>
        </button>
      </div>

      {/* Divider */}
      <div className="text-slate-400 text-center select-none py-1 border-b border-dashed border-slate-300">
        --------------------------------------
      </div>

      {/* Calculations & Totals */}
      <div className="py-1 space-y-0.5 text-slate-700 text-[8px] font-mono">
        <div className="flex justify-between">
          <span>Subtotal:</span>
          <span>{currency}{invoice.subtotal.toLocaleString()}</span>
        </div>

        {invoice.discountAmount > 0 && (
          <div className="flex justify-between text-emerald-600 font-bold">
            <span>Discount ({invoice.globalDiscountRate}%):</span>
            <span>-{currency}{invoice.discountAmount.toLocaleString()}</span>
          </div>
        )}

        {invoice.taxAmount > 0 && (
          <div className="flex justify-between">
            <span>Tax ({invoice.globalTaxRate}%):</span>
            <span>+{currency}{invoice.taxAmount.toLocaleString()}</span>
          </div>
        )}

        {invoice.shipping > 0 && (
          <div className="flex justify-between">
            <span>Shipping & Handling:</span>
            <span>+{currency}{invoice.shipping.toLocaleString()}</span>
          </div>
        )}

        {/* Grand Total */}
        <div className="flex justify-between font-extrabold text-slate-900 border-t border-dotted border-slate-300 pt-1 mt-0.5 text-[9.5px]">
          <span>TOTAL DUE:</span>
          <span>{currency}{total.toLocaleString()}</span>
        </div>

        {/* Paid / Cash section */}
        <div className="flex justify-between text-slate-500 text-[7.5px] pt-1">
          <span>Paid via:</span>
          <input
            type="text"
            value={meta.subPeriod !== undefined ? meta.subPeriod : 'Cash'}
            onChange={(e) => updateMeta('subPeriod', e.target.value)}
            placeholder="Cash"
            className="w-16 text-right font-bold text-blue-700 bg-transparent border-b border-transparent hover:border-slate-200 focus:border-slate-800 outline-none p-0 text-[7.5px]"
          />
        </div>
      </div>

      {/* Divider */}
      <div className="text-slate-400 text-center select-none py-1 border-b border-dashed border-slate-300">
        --------------------------------------
      </div>

      {/* Footers and Barcode */}
      <div className="text-center space-y-2 pt-1">
        <textarea
          value={payment.paymentTerms}
          onChange={(e) => {
            if (!onChange) return;
            onChange({
              ...invoice,
              payment: { ...payment, paymentTerms: e.target.value }
            });
          }}
          rows={2}
          className="w-full text-center text-[7.5px] leading-relaxed text-slate-600 bg-transparent border border-transparent hover:border-slate-200 focus:border-slate-800 rounded p-0.5 outline-none resize-none font-semibold overflow-hidden"
          placeholder="Terms & Conditions"
        />

        {/* Interactive Barcode Graphic */}
        <div className="py-1">
          <svg className="w-32 h-6 mx-auto opacity-85" viewBox="0 0 100 24">
            <g fill="#0f172a">
              <rect x="0" y="0" width="2" height="18" />
              <rect x="3" y="0" width="1" height="18" />
              <rect x="5" y="0" width="1" height="18" />
              <rect x="8" y="0" width="3" height="18" />
              <rect x="12" y="0" width="1" height="18" />
              <rect x="15" y="0" width="2" height="18" />
              <rect x="18" y="0" width="1" height="18" />
              <rect x="20" y="0" width="4" height="18" />
              <rect x="25" y="0" width="1" height="18" />
              <rect x="28" y="0" width="2" height="18" />
              <rect x="31" y="0" width="1" height="18" />
              <rect x="34" y="0" width="3" height="18" />
              <rect x="38" y="0" width="1" height="18" />
              <rect x="40" y="0" width="1" height="18" />
              <rect x="43" y="0" width="2" height="18" />
              <rect x="46" y="0" width="4" height="18" />
              <rect x="51" y="0" width="1" height="18" />
              <rect x="54" y="0" width="2" height="18" />
              <rect x="58" y="0" width="1" height="18" />
              <rect x="60" y="0" width="3" height="18" />
              <rect x="64" y="0" width="1" height="18" />
              <rect x="67" y="0" width="2" height="18" />
              <rect x="70" y="0" width="1" height="18" />
              <rect x="73" y="0" width="4" height="18" />
              <rect x="78" y="0" width="2" height="18" />
              <rect x="82" y="0" width="1" height="18" />
              <rect x="84" y="0" width="1" height="18" />
              <rect x="87" y="0" width="3" height="18" />
              <rect x="91" y="0" width="1" height="18" />
              <rect x="94" y="0" width="2" height="18" />
              <rect x="97" y="0" width="3" height="18" />
            </g>
            <text x="50" y="24" fontSize="5.5" textAnchor="middle" fill="#475569" letterSpacing="0.5">
              *{meta.invoiceNumber || 'DPS2026'}*
            </text>
          </svg>
        </div>

        <div className="text-[7.5px] text-slate-400 font-bold uppercase tracking-wider leading-tight">
          *** Thank You! Please Come Again ***
        </div>
      </div>
    </div>
  );
}
