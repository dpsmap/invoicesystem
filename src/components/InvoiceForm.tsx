import React, { useRef, useState } from 'react';
import { Invoice, InvoiceItem } from '../types';
import { CURRENCIES, PRESET_COLORS, FONTS } from '../constants';
import { 
  Building2, 
  User, 
  Calendar, 
  Plus, 
  Trash2, 
  DollarSign, 
  CreditCard, 
  Upload, 
  Palette, 
  Settings2, 
  Info,
  Check,
  EyeOff,
  Eye
} from 'lucide-react';

interface InvoiceFormProps {
  invoice: Invoice;
  onChange: (updatedInvoice: Invoice) => void;
  onReset: () => void;
}

export default function InvoiceForm({ invoice, onChange, onReset }: InvoiceFormProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'items' | 'payment' | 'design'>('details');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const [logoDragActive, setLogoDragActive] = useState(false);
  const [sigDragActive, setSigDragActive] = useState(false);

  // Helper to update fields
  const updateMeta = (field: string, value: any) => {
    onChange({
      ...invoice,
      meta: { ...invoice.meta, [field]: value }
    });
  };

  const updateBusiness = (field: string, value: any) => {
    onChange({
      ...invoice,
      business: { ...invoice.business, [field]: value }
    });
  };

  const updateClient = (field: string, value: any) => {
    onChange({
      ...invoice,
      client: { ...invoice.client, [field]: value }
    });
  };

  const updatePayment = (field: string, value: any) => {
    onChange({
      ...invoice,
      payment: { ...invoice.payment, [field]: value }
    });
  };

  const updateDesign = (field: string, value: any) => {
    onChange({
      ...invoice,
      design: { ...invoice.design, [field]: value }
    });
  };

  const updateColumnVisibility = (col: string, val: boolean) => {
    onChange({
      ...invoice,
      design: {
        ...invoice.design,
        columnVisibility: {
          ...invoice.design.columnVisibility,
          [col]: val
        }
      }
    });
  };

  // Items manipulation
  const handleItemChange = (index: number, field: keyof InvoiceItem, value: any) => {
    const updatedItems = [...invoice.items];
    const parsedVal = (field === 'quantity' || field === 'price' || field === 'taxRate') 
      ? Number(value) || 0 
      : value;
    
    updatedItems[index] = {
      ...updatedItems[index],
      [field]: parsedVal
    };
    
    recalculateInvoice(updatedItems, invoice.currency, invoice.globalTaxRate, invoice.globalDiscountRate, invoice.shipping);
  };

  const addItem = () => {
    const newItem: InvoiceItem = {
      id: `item-${Date.now()}`,
      description: '',
      quantity: 1,
      price: 0,
      taxRate: 0
    };
    const updatedItems = [...invoice.items, newItem];
    recalculateInvoice(updatedItems, invoice.currency, invoice.globalTaxRate, invoice.globalDiscountRate, invoice.shipping);
  };

  const removeItem = (id: string) => {
    const updatedItems = invoice.items.filter(item => item.id !== id);
    recalculateInvoice(updatedItems, invoice.currency, invoice.globalTaxRate, invoice.globalDiscountRate, invoice.shipping);
  };

  // Perform invoice recalculation on state changes
  const recalculateInvoice = (
    items: InvoiceItem[], 
    currency: string,
    globalTax: number, 
    globalDiscount: number, 
    shipping: number
  ) => {
    let subtotal = 0;
    let itemsTaxAmount = 0;

    items.forEach(item => {
      const lineTotal = item.quantity * item.price;
      subtotal += lineTotal;
      if (item.taxRate > 0) {
        itemsTaxAmount += lineTotal * (item.taxRate / 100);
      }
    });

    const discountAmount = subtotal * (globalDiscount / 100);
    const taxableAmount = subtotal - discountAmount;
    const globalTaxAmount = taxableAmount * (globalTax / 100);
    const taxAmount = itemsTaxAmount + globalTaxAmount;
    
    const total = subtotal - discountAmount + taxAmount + shipping;

    onChange({
      ...invoice,
      items,
      currency,
      globalTaxRate: globalTax,
      globalDiscountRate: globalDiscount,
      shipping,
      subtotal: Math.round(subtotal * 100) / 100,
      taxAmount: Math.round(taxAmount * 100) / 100,
      discountAmount: Math.round(discountAmount * 100) / 100,
      total: Math.round(total * 100) / 100
    });
  };

  // Convert uploaded image file to Base64
  const handleImageFile = (file: File, type: 'logo' | 'signature') => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (type === 'logo') {
        updateBusiness('logoUrl', result);
      } else {
        updateBusiness('signatureUrl', result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Drag & drop handlers
  const handleDrag = (e: React.DragEvent, target: 'logo' | 'signature', status: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    if (target === 'logo') {
      setLogoDragActive(status);
    } else {
      setSigDragActive(status);
    }
  };

  const handleDrop = (e: React.DragEvent, target: 'logo' | 'signature') => {
    e.preventDefault();
    e.stopPropagation();
    if (target === 'logo') {
      setLogoDragActive(false);
    } else {
      setSigDragActive(false);
    }

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageFile(e.dataTransfer.files[0], target);
    }
  };

  return (
    <div id="invoice-editor-container" className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col h-full hover:shadow-md/50 transition-all duration-300">
      {/* Editor Headers / Navigation */}
      <div className="flex border-b border-slate-100 bg-slate-50/50 p-2 gap-1 overflow-x-auto scrollbar-none">
        <button
          id="tab-details"
          onClick={() => setActiveTab('details')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold text-[11px] uppercase tracking-wider transition-all duration-200 whitespace-nowrap cursor-pointer ${
            activeTab === 'details'
              ? 'bg-slate-900 text-white shadow-sm border border-slate-900'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100/60 border border-transparent'
          }`}
        >
          <Building2 size={13} className="stroke-[2.2]" />
          <span>Profiles & Meta</span>
        </button>
        <button
          id="tab-items"
          onClick={() => setActiveTab('items')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold text-[11px] uppercase tracking-wider transition-all duration-200 whitespace-nowrap cursor-pointer ${
            activeTab === 'items'
              ? 'bg-slate-900 text-white shadow-sm border border-slate-900'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100/60 border border-transparent'
          }`}
        >
          <Plus size={13} className="stroke-[2.2]" />
          <span>Line Items</span>
        </button>
        <button
          id="tab-payment"
          onClick={() => setActiveTab('payment')}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold text-[11px] uppercase tracking-wider transition-all duration-200 whitespace-nowrap cursor-pointer ${
            activeTab === 'payment'
              ? 'bg-slate-900 text-white shadow-sm border border-slate-900'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100/60 border border-transparent'
          }`}
        >
          <CreditCard size={13} className="stroke-[2.2]" />
          <span>Payment & Notes</span>
        </button>
      </div>

      {/* Editor Scrollable Body */}
      <div className="p-6 overflow-y-auto flex-1 space-y-6">
        
        {/* TAB 1: DETAILS & META */}
        {activeTab === 'details' && (
          <div className="space-y-6 animate-fade-in">
            {/* Invoice Meta Section */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Calendar size={18} />
                </div>
                <h3 className="font-semibold text-slate-800 text-base">Invoice Details</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="inv-no" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Invoice Number</label>
                  <input
                    id="inv-no"
                    type="text"
                    value={invoice.meta.invoiceNumber}
                    onChange={(e) => updateMeta('invoiceNumber', e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                    placeholder="e.g. INV-2026-001"
                  />
                </div>
                <div>
                  <label htmlFor="po-no" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">P.O. / Ref Number</label>
                  <input
                    id="po-no"
                    type="text"
                    value={invoice.meta.poNumber}
                    onChange={(e) => updateMeta('poNumber', e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                    placeholder="e.g. PO-8832"
                  />
                </div>
                <div>
                  <label htmlFor="meta-re" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Re : Subject</label>
                  <input
                    id="meta-re"
                    type="text"
                    value={invoice.meta.re || ''}
                    onChange={(e) => updateMeta('re', e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                    placeholder="e.g. Invoice for Map Plotting."
                  />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label htmlFor="issue-date" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Issue Date</label>
                    <button
                      type="button"
                      onClick={() => {
                        const now = new Date();
                        const yyyy = now.getFullYear();
                        const mm = String(now.getMonth() + 1).padStart(2, '0');
                        const dd = String(now.getDate()).padStart(2, '0');
                        const hh = String(now.getHours()).padStart(2, '0');
                        const min = String(now.getMinutes()).padStart(2, '0');
                        updateMeta('issueDate', `${yyyy}-${mm}-${dd} ${hh}:${min}`);
                      }}
                      className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-0.5"
                    >
                      Set to Now
                    </button>
                  </div>
                  <input
                    id="issue-date"
                    type="text"
                    value={invoice.meta.issueDate}
                    onChange={(e) => updateMeta('issueDate', e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                    placeholder="YYYY-MM-DD HH:mm"
                  />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label htmlFor="due-date" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Due Date</label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const now = new Date();
                          const yyyy = now.getFullYear();
                          const mm = String(now.getMonth() + 1).padStart(2, '0');
                          const dd = String(now.getDate()).padStart(2, '0');
                          const hh = String(now.getHours()).padStart(2, '0');
                          const min = String(now.getMinutes()).padStart(2, '0');
                          updateMeta('dueDate', `${yyyy}-${mm}-${dd} ${hh}:${min}`);
                        }}
                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
                      >
                        Set to Now
                      </button>
                      <span className="text-[10px] text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => {
                          const now = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
                          const yyyy = now.getFullYear();
                          const mm = String(now.getMonth() + 1).padStart(2, '0');
                          const dd = String(now.getDate()).padStart(2, '0');
                          const hh = String(now.getHours()).padStart(2, '0');
                          const min = String(now.getMinutes()).padStart(2, '0');
                          updateMeta('dueDate', `${yyyy}-${mm}-${dd} ${hh}:${min}`);
                        }}
                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
                      >
                        +7 Days
                      </button>
                    </div>
                  </div>
                  <input
                    id="due-date"
                    type="text"
                    value={invoice.meta.dueDate}
                    onChange={(e) => updateMeta('dueDate', e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                    placeholder="YYYY-MM-DD HH:mm"
                  />
                </div>
                <div>
                  <label htmlFor="currency-select" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Currency</label>
                  <select
                    id="currency-select"
                    value={invoice.currency}
                    onChange={(e) => recalculateInvoice(invoice.items, e.target.value, invoice.globalTaxRate, invoice.globalDiscountRate, invoice.shipping)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                  >
                    {CURRENCIES.map((curr) => (
                      <option key={curr.code} value={curr.symbol}>
                        {curr.code} ({curr.symbol}) - {curr.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <hr className="border-slate-100" />

            {/* Business Info Section */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
                  <Building2 size={18} />
                </div>
                <h3 className="font-semibold text-slate-800 text-base">Your Business Profile</h3>
              </div>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="biz-name" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Company Name</label>
                    <input
                      id="biz-name"
                      type="text"
                      value={invoice.business.name}
                      onChange={(e) => updateBusiness('name', e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                      placeholder="Your Business Name"
                    />
                  </div>
                  <div>
                    <label htmlFor="biz-web" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Website</label>
                    <input
                      id="biz-web"
                      type="text"
                      value={invoice.business.website}
                      onChange={(e) => updateBusiness('website', e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                      placeholder="www.mybusiness.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="biz-email" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Business Email</label>
                    <input
                      id="biz-email"
                      type="email"
                      value={invoice.business.email}
                      onChange={(e) => updateBusiness('email', e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                      placeholder="billing@mybusiness.com"
                    />
                  </div>
                  <div>
                    <label htmlFor="biz-phone" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Phone Number</label>
                    <input
                      id="biz-phone"
                      type="text"
                      value={invoice.business.phone}
                      onChange={(e) => updateBusiness('phone', e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>
                  <div>
                    <label htmlFor="biz-tax" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Tax ID / VAT No</label>
                    <input
                      id="biz-tax"
                      type="text"
                      value={invoice.business.taxId}
                      onChange={(e) => updateBusiness('taxId', e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                      placeholder="VAT-1234567"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="biz-address" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Business Address</label>
                  <textarea
                    id="biz-address"
                    value={invoice.business.address}
                    onChange={(e) => updateBusiness('address', e.target.value)}
                    rows={3}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all resize-y"
                    placeholder="123 Business Lane&#10;Suite 500&#10;City, State, Zip"
                  />
                </div>

                {/* Logo Drag-and-Drop and Click-to-Upload Uploader */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Company Logo</label>
                  <div
                    id="logo-dropzone"
                    onDragOver={(e) => handleDrag(e, 'logo', true)}
                    onDragLeave={(e) => handleDrag(e, 'logo', false)}
                    onDrop={(e) => handleDrop(e, 'logo')}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition-all ${
                      logoDragActive 
                        ? 'border-indigo-500 bg-indigo-50/40' 
                        : invoice.business.logoUrl 
                          ? 'border-slate-200 bg-slate-50/20 hover:bg-slate-50/50' 
                          : 'border-slate-300 hover:border-slate-400 bg-slate-50/50 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      id="logo-file-input"
                      type="file"
                      ref={fileInputRef}
                      onChange={(e) => e.target.files && handleImageFile(e.target.files[0], 'logo')}
                      accept="image/*"
                      className="hidden"
                    />
                    {invoice.business.logoUrl ? (
                      <div className="flex items-center gap-4 w-full">
                        <img 
                          src={invoice.business.logoUrl} 
                          alt="Company Logo Preview" 
                          className="h-12 w-auto max-w-[120px] object-contain rounded border border-slate-200 p-1 bg-white"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-slate-700 truncate">Logo Active</p>
                          <p className="text-[10px] text-slate-400">Click or drag & drop to change</p>
                        </div>
                        <button
                          type="button"
                          id="btn-remove-logo"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateBusiness('logoUrl', undefined);
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                          title="Remove logo"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ) : (
                      <div className="text-center space-y-1">
                        <Upload className="mx-auto text-slate-400 mb-1" size={20} />
                        <p className="text-xs font-medium text-slate-600">Drag & drop logo here, or <span className="text-indigo-600 underline">browse</span></p>
                        <p className="text-[10px] text-slate-400">Supports PNG, JPG, or SVG (Max 1MB)</p>
                      </div>
                    )}
                  </div>
                  
                  {/* Manual Input for Logo URL / Source Code */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60 space-y-1.5">
                    <label htmlFor="biz-logo-url-input" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Or Paste Logo Image URL / Source Code (Base64)
                    </label>
                    <input
                      id="biz-logo-url-input"
                      type="text"
                      value={invoice.business.logoUrl || ''}
                      onChange={(e) => updateBusiness('logoUrl', e.target.value || undefined)}
                      className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all font-mono"
                      placeholder="e.g. https://domain.com/logo.png or data:image/png;base64,..."
                    />
                    <p className="text-[9px] text-slate-400 leading-normal">
                      Pasting an image link or standard Base64 string will instantly update the letterhead image on the invoice sheet.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <hr className="border-slate-100" />

            {/* Client Info Section */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
                  <User size={18} />
                </div>
                <h3 className="font-semibold text-slate-800 text-base">Client Billing Information</h3>
              </div>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="client-name" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Client Company / Name</label>
                    <input
                      id="client-name"
                      type="text"
                      value={invoice.client.name}
                      onChange={(e) => updateClient('name', e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                      placeholder="Client Name or Business"
                    />
                  </div>
                  <div>
                    <label htmlFor="client-attn" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Attention Person (Attn)</label>
                    <input
                      id="client-attn"
                      type="text"
                      value={invoice.client.attn || ''}
                      onChange={(e) => updateClient('attn', e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                      placeholder="e.g. Wint War Oo"
                    />
                  </div>
                  <div>
                    <label htmlFor="client-id" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Client ID (Optional)</label>
                    <input
                      id="client-id"
                      type="text"
                      value={invoice.client.clientId || ''}
                      onChange={(e) => updateClient('clientId', e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                      placeholder="e.g. CUST-9024"
                    />
                  </div>
                  <div>
                    <label htmlFor="client-email" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Client Email</label>
                    <input
                      id="client-email"
                      type="email"
                      value={invoice.client.email}
                      onChange={(e) => updateClient('email', e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                      placeholder="billing@clientcompany.com"
                    />
                  </div>
                  <div>
                    <label htmlFor="client-phone" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Client Phone</label>
                    <input
                      id="client-phone"
                      type="text"
                      value={invoice.client.phone}
                      onChange={(e) => updateClient('phone', e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="client-address" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Client Billing Address</label>
                  <textarea
                    id="client-address"
                    value={invoice.client.address}
                    onChange={(e) => updateClient('address', e.target.value)}
                    rows={3}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all resize-y"
                    placeholder="456 Client Boulevard&#10;Suite A&#10;City, State, Zip"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LINE ITEMS */}
        {activeTab === 'items' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
                  <Plus size={18} />
                </div>
                <h3 className="font-semibold text-slate-800 text-base">Invoice Line Items</h3>
              </div>
              <button
                type="button"
                id="btn-add-item-top"
                onClick={addItem}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-all shadow-sm"
              >
                <Plus size={14} /> Add Item
              </button>
            </div>

            {/* Dynamic Items Table Form */}
            <div className="space-y-4">
              {invoice.items.length === 0 ? (
                <div className="border border-dashed border-slate-200 rounded-xl p-8 text-center space-y-2 bg-slate-50/40">
                  <p className="text-sm font-medium text-slate-500">No line items added yet.</p>
                  <p className="text-xs text-slate-400">Click the add button below to include products or services in your invoice.</p>
                  <button
                    type="button"
                    id="btn-add-item-empty"
                    onClick={addItem}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold transition-all shadow-sm"
                  >
                    <Plus size={14} /> Add First Item
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {invoice.items.map((item, index) => (
                    <div 
                      key={item.id} 
                      id={`editor-item-${index}`}
                      className="p-4 border border-slate-200 rounded-xl bg-slate-50/20 hover:bg-slate-50/40 transition-all relative group"
                    >
                      <div className="absolute top-4 right-4 flex items-center gap-2">
                        <span className="text-[10px] font-mono text-slate-400 select-none bg-slate-100 px-1.5 py-0.5 rounded">Item #{index + 1}</span>
                        <button
                          type="button"
                          id={`btn-remove-item-${index}`}
                          onClick={() => removeItem(item.id)}
                          className="p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-md transition-all"
                          title="Delete item"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <div className="space-y-3">
                        {/* Description field */}
                        <div className="max-w-[85%]">
                          <label htmlFor={`item-desc-${index}`} className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Description / Product / Service Name</label>
                          <textarea
                            id={`item-desc-${index}`}
                            value={item.description}
                            onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                            rows={2}
                            className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-transparent transition-all resize-y"
                            placeholder="e.g. Web Development - Professional Stage 1 deliverables and layout templates"
                          />
                        </div>

                        {/* Calculations row */}
                        <div className="grid grid-cols-1 sm:grid-cols-6 gap-3 pt-1">
                          <div>
                            <label htmlFor={`item-qty-${index}`} className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Quantity</label>
                            <input
                              id={`item-qty-${index}`}
                              type="number"
                              min="0.01"
                              step="any"
                              value={item.quantity}
                              onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
                            />
                          </div>
                          <div>
                            <label htmlFor={`item-unit-${index}`} className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Unit</label>
                            <input
                              id={`item-unit-${index}`}
                              type="text"
                              value={item.unit || ''}
                              onChange={(e) => handleItemChange(index, 'unit', e.target.value)}
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
                              placeholder="e.g. pcs"
                            />
                          </div>
                          <div>
                            <label htmlFor={`item-rate-${index}`} className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Unit Price ({invoice.currency})</label>
                            <input
                              id={`item-rate-${index}`}
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.price}
                              onChange={(e) => handleItemChange(index, 'price', e.target.value)}
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
                            />
                          </div>
                          <div>
                            <label htmlFor={`item-remark-${index}`} className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Remark (Optional)</label>
                            <input
                              id={`item-remark-${index}`}
                              type="text"
                              value={item.remark || ''}
                              onChange={(e) => handleItemChange(index, 'remark', e.target.value)}
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
                              placeholder="e.g. Urgent"
                            />
                          </div>
                          <div>
                            <label htmlFor={`item-tax-${index}`} className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Tax Rate %</label>
                            <input
                              id={`item-tax-${index}`}
                              type="number"
                              min="0"
                              max="100"
                              step="0.1"
                              value={item.taxRate}
                              onChange={(e) => handleItemChange(index, 'taxRate', e.target.value)}
                              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
                              placeholder="0 %"
                            />
                          </div>
                          <div className="flex flex-col justify-end pb-1.5 pl-1">
                            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Total Amount</span>
                            <span className="text-sm font-semibold text-slate-700 font-mono">
                              {invoice.currency}{(item.quantity * item.price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    id="btn-add-item-bottom"
                    onClick={addItem}
                    className="w-full py-2.5 border-2 border-dashed border-slate-200 hover:border-slate-300 rounded-xl flex items-center justify-center gap-1.5 text-slate-500 hover:text-slate-700 font-medium text-xs transition-all bg-slate-50/20"
                  >
                    <Plus size={14} /> Add Another Line Item
                  </button>
                </div>
              )}
            </div>

            <hr className="border-slate-100" />

            {/* Calculations and Global Adjustments */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-rose-50 text-rose-600 rounded-lg">
                  <DollarSign size={18} />
                </div>
                <h3 className="font-semibold text-slate-800 text-base">Global Adjustments & Extra Charges</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="global-tax" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Global Tax Rate %</label>
                  <input
                    id="global-tax"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={invoice.globalTaxRate}
                    onChange={(e) => recalculateInvoice(invoice.items, invoice.currency, Number(e.target.value) || 0, invoice.globalDiscountRate, invoice.shipping)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    placeholder="e.g. 10%"
                  />
                </div>
                <div>
                  <label htmlFor="global-discount" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Global Discount %</label>
                  <input
                    id="global-discount"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={invoice.globalDiscountRate}
                    onChange={(e) => recalculateInvoice(invoice.items, invoice.currency, invoice.globalTaxRate, Number(e.target.value) || 0, invoice.shipping)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    placeholder="e.g. 5%"
                  />
                </div>
                <div>
                  <label htmlFor="shipping-fee" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Shipping / Handling Fee ({invoice.currency})</label>
                  <input
                    id="shipping-fee"
                    type="number"
                    min="0"
                    step="0.01"
                    value={invoice.shipping}
                    onChange={(e) => recalculateInvoice(invoice.items, invoice.currency, invoice.globalTaxRate, invoice.globalDiscountRate, Number(e.target.value) || 0)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    placeholder="0.00"
                  />
                </div>
              </div>

              {/* Subtotal Breakout Card */}
              <div className="mt-6 bg-slate-50/60 rounded-xl p-4 border border-slate-100 flex flex-col gap-2 font-mono text-sm">
                <div className="flex justify-between items-center text-slate-500">
                  <span>Subtotal:</span>
                  <span>{invoice.currency}{invoice.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                {invoice.discountAmount > 0 && (
                  <div className="flex justify-between items-center text-emerald-600 font-medium">
                    <span>Discount ({invoice.globalDiscountRate}%):</span>
                    <span>-{invoice.currency}{invoice.discountAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                )}
                {invoice.taxAmount > 0 && (
                  <div className="flex justify-between items-center text-slate-500">
                    <span>Taxes & VAT:</span>
                    <span>+{invoice.currency}{invoice.taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                )}
                {invoice.shipping > 0 && (
                  <div className="flex justify-between items-center text-slate-500">
                    <span>Shipping:</span>
                    <span>+{invoice.currency}{invoice.shipping.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                )}
                <div className="border-t border-slate-200/60 my-1 pt-2 flex justify-between items-center text-base font-bold text-slate-800 font-sans">
                  <span>Grand Total:</span>
                  <span>{invoice.currency}{invoice.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PAYMENT & NOTES */}
        {activeTab === 'payment' && (
          <div className="space-y-6 animate-fade-in">
            {/* Direct Bank Payment details */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                    <CreditCard size={18} />
                  </div>
                  <h3 className="font-semibold text-slate-800 text-base">Direct Payment Details</h3>
                </div>
                {/* Visual toggle to show/hide payment details */}
                <button
                  type="button"
                  id="btn-toggle-payment-details"
                  onClick={() => updateDesign('showPaymentDetails', !invoice.design.showPaymentDetails)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
                    invoice.design.showPaymentDetails
                      ? 'bg-indigo-50 text-indigo-600 border-indigo-200 hover:bg-indigo-100'
                      : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {invoice.design.showPaymentDetails ? <Eye size={12} /> : <EyeOff size={12} />}
                  <span>{invoice.design.showPaymentDetails ? 'Visible' : 'Hidden'}</span>
                </button>
              </div>

              {invoice.design.showPaymentDetails && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                  <div>
                    <label htmlFor="bank-name" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Bank Name</label>
                    <input
                      id="bank-name"
                      type="text"
                      value={invoice.payment.bankName}
                      onChange={(e) => updatePayment('bankName', e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                      placeholder="e.g. JPMorgan Chase"
                    />
                  </div>
                  <div>
                    <label htmlFor="bank-holder" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Account Holder Name</label>
                    <input
                      id="bank-holder"
                      type="text"
                      value={invoice.payment.accountName}
                      onChange={(e) => updatePayment('accountName', e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                      placeholder="Business or Personal Name"
                    />
                  </div>
                  <div>
                    <label htmlFor="bank-acct" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Account Number / IBAN</label>
                    <input
                      id="bank-acct"
                      type="text"
                      value={invoice.payment.accountNumber}
                      onChange={(e) => updatePayment('accountNumber', e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                      placeholder="e.g. US1298403982031"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="bank-routing" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Routing Transit</label>
                      <input
                        id="bank-routing"
                        type="text"
                        value={invoice.payment.routingNumber}
                        onChange={(e) => updatePayment('routingNumber', e.target.value)}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                        placeholder="Routing #"
                      />
                    </div>
                    <div>
                      <label htmlFor="bank-swift" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">BIC / SWIFT Code</label>
                      <input
                        id="bank-swift"
                        type="text"
                        value={invoice.payment.swiftCode}
                        onChange={(e) => updatePayment('swiftCode', e.target.value)}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                        placeholder="SWIFT BIC"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <hr className="border-slate-100" />

            {/* Terms and Notes */}
            <div className="space-y-4">
              <div>
                <label htmlFor="payment-terms" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Invoice Terms & Agreement</label>
                <textarea
                  id="payment-terms"
                  value={invoice.payment.paymentTerms}
                  onChange={(e) => updatePayment('paymentTerms', e.target.value)}
                  rows={3}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 resize-y"
                  placeholder="e.g. Payment is due within 15 days. Lateness results in automatic 2% surcharge."
                />
              </div>

              <div>
                <label htmlFor="additional-notes" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Notes to Client / Custom Greeting</label>
                <textarea
                  id="additional-notes"
                  value={invoice.payment.additionalNotes}
                  onChange={(e) => updatePayment('additionalNotes', e.target.value)}
                  rows={3}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 resize-y"
                  placeholder="e.g. Thank you for your support, looking forward to working with you again!"
                />
              </div>
            </div>

            <hr className="border-slate-100" />

            {/* Signature Draw / Base64 upload */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-purple-50 text-purple-600 rounded-lg">
                    <Check size={18} />
                  </div>
                  <h3 className="font-semibold text-slate-800 text-base">Signature Authentication</h3>
                </div>
                <button
                  type="button"
                  id="btn-toggle-sig"
                  onClick={() => updateDesign('showSignature', !invoice.design.showSignature)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
                    invoice.design.showSignature
                      ? 'bg-purple-50 text-purple-600 border-purple-200 hover:bg-purple-100'
                      : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {invoice.design.showSignature ? <Eye size={12} /> : <EyeOff size={12} />}
                  <span>{invoice.design.showSignature ? 'Visible' : 'Hidden'}</span>
                </button>
              </div>

              {invoice.design.showSignature && (
                <div className="space-y-4 animate-fade-in">
                  <div>
                    <label htmlFor="sig-name" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Signatory Name / Title</label>
                    <input
                      id="sig-name"
                      type="text"
                      value={invoice.business.signatureName || ''}
                      onChange={(e) => updateBusiness('signatureName', e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                      placeholder="e.g. Elena Vance, CEO"
                    />
                  </div>

                  {/* Signature drag and drop area */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Signature Seal or Image Upload</label>
                    <div
                      id="signature-dropzone"
                      onDragOver={(e) => handleDrag(e, 'signature', true)}
                      onDragLeave={(e) => handleDrag(e, 'signature', false)}
                      onDrop={(e) => handleDrop(e, 'signature')}
                      onClick={() => signatureInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition-all ${
                        sigDragActive 
                          ? 'border-purple-500 bg-purple-50/40' 
                          : invoice.business.signatureUrl 
                            ? 'border-slate-200 bg-slate-50/20 hover:bg-slate-50/50' 
                            : 'border-slate-300 hover:border-slate-400 bg-slate-50/50 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        id="signature-file-input"
                        type="file"
                        ref={signatureInputRef}
                        onChange={(e) => e.target.files && handleImageFile(e.target.files[0], 'signature')}
                        accept="image/*"
                        className="hidden"
                      />
                      {invoice.business.signatureUrl ? (
                        <div className="flex items-center gap-4 w-full">
                          <img 
                            src={invoice.business.signatureUrl} 
                            alt="Signature Preview" 
                            className="h-10 w-auto max-w-[120px] object-contain rounded border border-slate-200 p-1 bg-white"
                            referrerPolicy="no-referrer"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-slate-700 truncate">Signature Uploaded</p>
                            <p className="text-[10px] text-slate-400">Click or drag & drop to change</p>
                          </div>
                          <button
                            type="button"
                            id="btn-remove-signature"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateBusiness('signatureUrl', undefined);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                            title="Remove signature"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ) : (
                        <div className="text-center space-y-1">
                          <Upload className="mx-auto text-slate-400 mb-1" size={20} />
                          <p className="text-xs font-medium text-slate-600">Drag & drop signature file, or <span className="text-purple-600 underline">browse</span></p>
                          <p className="text-[10px] text-slate-400">Supports PNG with transparent backgrounds (Max 1MB)</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: TEMPLATE DESIGN */}
        {activeTab === 'design' && (
          <div className="space-y-6 animate-fade-in">
            {/* Design & Typography settings */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-pink-50 text-pink-600 rounded-lg">
                  <Palette size={18} />
                </div>
                <h3 className="font-semibold text-slate-800 text-base">Styling & Colors</h3>
              </div>

              {/* Presets Grid */}
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2.5">Preset Theme Color Palettes</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {PRESET_COLORS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        id={`btn-preset-color-${preset.name.replace(/\s+/g, '-').toLowerCase()}`}
                        onClick={() => {
                          onChange({
                            ...invoice,
                            design: {
                              ...invoice.design,
                              primaryColor: preset.primary,
                              accentColor: preset.accent,
                              textColor: preset.text
                            }
                          });
                        }}
                        className={`p-2 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                          invoice.design.primaryColor === preset.primary
                            ? 'border-slate-800 bg-slate-50 ring-1 ring-slate-800'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="flex flex-col gap-0.5">
                          <div className="flex gap-1 h-4 w-10 rounded overflow-hidden border border-slate-100">
                            <span className="w-1/2 h-full block" style={{ backgroundColor: preset.primary }} />
                            <span className="w-1/2 h-full block" style={{ backgroundColor: preset.accent }} />
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-slate-700 truncate">{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Color Overrides */}
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2.5">Custom Color Specifications</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-center gap-3 p-3 bg-slate-50/50 rounded-xl border border-slate-100">
                      <input
                        id="primary-color-picker"
                        type="color"
                        value={invoice.design.primaryColor}
                        onChange={(e) => updateDesign('primaryColor', e.target.value)}
                        className="w-10 h-10 rounded-lg cursor-pointer border border-slate-200 p-0"
                      />
                      <div className="min-w-0">
                        <label htmlFor="primary-color-picker" className="block text-xs font-semibold text-slate-600 mb-0.5">Primary Theme Color</label>
                        <span className="text-[10px] font-mono text-slate-400 uppercase">{invoice.design.primaryColor}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-slate-50/50 rounded-xl border border-slate-100">
                      <input
                        id="accent-color-picker"
                        type="color"
                        value={invoice.design.accentColor}
                        onChange={(e) => updateDesign('accentColor', e.target.value)}
                        className="w-10 h-10 rounded-lg cursor-pointer border border-slate-200 p-0"
                      />
                      <div className="min-w-0">
                        <label htmlFor="accent-color-picker" className="block text-xs font-semibold text-slate-600 mb-0.5">Accent Accent Color</label>
                        <span className="text-[10px] font-mono text-slate-400 uppercase">{invoice.design.accentColor}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Font Family Selector */}
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2.5">Document Typography</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {FONTS.map((font) => (
                      <button
                        key={font.id}
                        type="button"
                        id={`btn-font-${font.id}`}
                        onClick={() => updateDesign('fontStyle', font.id)}
                        className={`p-3 rounded-xl border text-center transition-all ${
                          invoice.design.fontStyle === font.id
                            ? 'border-slate-800 bg-slate-50 ring-1 ring-slate-800 font-semibold'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <p className={`text-sm ${font.class}`}>Aa</p>
                        <p className="text-[10px] text-slate-500 mt-1 truncate">{font.name}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <hr className="border-slate-100" />

                {/* Extras & Header details */}
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2.5">Visual Enhancements & Extras</h4>
                  <div className="space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer p-3 rounded-xl border border-slate-100 hover:bg-slate-50/50 transition-all">
                      <input
                        id="chk-show-wave"
                        type="checkbox"
                        checked={invoice.design.showHeaderWave}
                        onChange={(e) => updateDesign('showHeaderWave', e.target.checked)}
                        className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                      />
                      <div>
                        <span className="block text-xs font-semibold text-slate-700">Display Header Wave Graphic</span>
                        <span className="block text-[10px] text-slate-400">Adds an elegant, wavy aesthetic pattern background inside the Modern/Creative header</span>
                      </div>
                    </label>
                  </div>
                </div>

                <hr className="border-slate-100" />

                {/* Column Visibility Options */}
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2.5">Table Columns Visibility</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <label className="flex items-center gap-2 p-2.5 border border-slate-100 rounded-lg cursor-pointer bg-white">
                      <input
                        id="col-chk-qty"
                        type="checkbox"
                        checked={invoice.design.columnVisibility.quantity}
                        onChange={(e) => updateColumnVisibility('quantity', e.target.checked)}
                        className="rounded border-slate-300 text-slate-900"
                      />
                      <span className="text-xs text-slate-600">Quantity</span>
                    </label>
                    <label className="flex items-center gap-2 p-2.5 border border-slate-100 rounded-lg cursor-pointer bg-white">
                      <input
                        id="col-chk-price"
                        type="checkbox"
                        checked={invoice.design.columnVisibility.price}
                        onChange={(e) => updateColumnVisibility('price', e.target.checked)}
                        className="rounded border-slate-300 text-slate-900"
                      />
                      <span className="text-xs text-slate-600">Unit Price</span>
                    </label>
                    <label className="flex items-center gap-2 p-2.5 border border-slate-100 rounded-lg cursor-pointer bg-white">
                      <input
                        id="col-chk-tax"
                        type="checkbox"
                        checked={invoice.design.columnVisibility.tax}
                        onChange={(e) => updateColumnVisibility('tax', e.target.checked)}
                        className="rounded border-slate-300 text-slate-900"
                      />
                      <span className="text-xs text-slate-600">Item Tax Rate</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Editor Footer / Action Buttons */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center">
        <button
          type="button"
          id="btn-reset-invoice"
          onClick={onReset}
          className="px-3.5 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-semibold transition-all hover:text-slate-800"
        >
          Reset to Default
        </button>
        <div className="flex gap-2">
          {/* Quick status indicator */}
          <span className="text-[10px] text-slate-400 font-mono self-center pr-1.5">Auto-saves locally</span>
        </div>
      </div>
    </div>
  );
}
