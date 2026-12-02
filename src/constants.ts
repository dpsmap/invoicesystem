import { Invoice, DesignSettings, TemplateId } from './types';

export const TEMPLATES: { id: TemplateId; name: string; desc: string }[] = [
  { id: 'dps', name: 'MAP DPS Corporate Blueprint', desc: 'Custom blueprint matching the physical double-line, bank account grid, and high-fidelity layout.' },
  { id: 'modern', name: 'Professional Modern', desc: 'Sleek layout with colored accents, clean tables, and subtle badges.' },
  { id: 'minimalist', name: 'Minimalist Clean', desc: 'Ultra-thin borders, generous spacing, and sophisticated light design.' },
  { id: 'creative', name: 'Creative Bold', desc: 'A stylish header block, dark side panel features, and artistic typography.' },
  { id: 'monospace', name: 'Retro Monospace', desc: 'Industrial look with typewriter font, dashed guidelines, and retro tables.' },
  { id: 'classic', name: 'Classic Corporate', desc: 'Formal serif typography, traditional borders, and centered branding.' }
];

export const PRESET_COLORS = [
  { name: 'Midnight Navy', primary: '#1e293b', accent: '#3b82f6', text: '#334155' },
  { name: 'Forest Teal', primary: '#0f766e', accent: '#14b8a6', text: '#1e293b' },
  { name: 'Royal Plum', primary: '#581c87', accent: '#a855f7', text: '#1e293b' },
  { name: 'Charcoal Minimal', primary: '#27272a', accent: '#71717a', text: '#18181b' },
  { name: 'Warm Terracotta', primary: '#7c2d12', accent: '#f97316', text: '#292524' },
  { name: 'Electric Berry', primary: '#be185d', accent: '#f43f5e', text: '#1e293b' }
];

export const FONTS = [
  { id: 'font-sans', name: 'Inter (Sans)', class: 'font-sans' },
  { id: 'font-serif', name: 'Playfair (Serif)', class: 'font-serif' },
  { id: 'font-mono', name: 'JetBrains (Mono)', class: 'font-mono' },
  { id: 'font-display', name: 'Outfit (Display)', class: 'font-sans tracking-tight' }
];

export const CURRENCIES = [
  { symbol: 'Kyats', code: 'MMK', name: 'Myanmar Kyats' },
  { symbol: '$', code: 'USD', name: 'US Dollar' },
  { symbol: '€', code: 'EUR', name: 'Euro' },
  { symbol: '£', code: 'GBP', name: 'British Pound' },
  { symbol: '¥', code: 'JPY', name: 'Japanese Yen' },
  { symbol: '₹', code: 'INR', name: 'Indian Rupee' },
  { symbol: 'A$', code: 'AUD', name: 'Australian Dollar' },
  { symbol: 'CA$', code: 'CAD', name: 'Canadian Dollar' },
  { symbol: 'CHF', code: 'CHF', name: 'Swiss Franc' }
];

export const DEFAULT_DESIGN: DesignSettings = {
  templateId: 'dps',
  fontStyle: 'font-sans',
  primaryColor: '#0b3c5d',
  accentColor: '#328cc1',
  textColor: '#1d2731',
  showHeaderWave: false,
  showSignature: true,
  showPaymentDetails: true,
  columnVisibility: {
    description: true,
    quantity: true,
    price: true,
    tax: false,
    total: true
  }
};

export const DEFAULT_INVOICE: Invoice = {
  id: '8887',
  meta: {
    invoiceNumber: '8887',
    poNumber: '',
    issueDate: '2026-06-19',
    dueDate: '2026-06-26',
    re: ''
  },
  business: {
    name: 'DESIGN PRINTING SERVICES CO., LTD.',
    email: 'dpsmap@gmail.com, admin@dpsmap.com',
    phone: '(95-1) 20 40 20, (95-9) 774 20 40 20, 775 20 40 20',
    address: 'Yae Kyaw Complex, Room No.307, 3rd Floor, Yae Kyaw Road, Pazundaung Township, Yangon.',
    website: 'www.dpsmap.com',
    taxId: 'Tel/Fax: (95-1) 245 230, 381 200',
    signatureName: 'For D.P.S Co.,Ltd.'
  },
  client: {
    name: '',
    email: '',
    phone: '',
    address: '',
    attn: ''
  },
  items: [
    {
      id: 'item-1',
      description: '',
      quantity: 0,
      unit: 'pcs',
      price: 0,
      taxRate: 0,
      remark: ''
    }
  ],
  payment: {
    bankName: 'KBZ Bank, CB Bank, AYA Bank',
    accountName: 'U Aye Min Oo',
    accountNumber: 'K pay - 09 5030177\nName - U Aye Min Oo\nAYA Bank A/C No - 20011362671\nName - U Aye Min Oo\nCB Bank A/C No.-2001600100020796\nName - U Aye Min Oo\nKBZ Bank A/C No.-07810100400995701\nName - U Aye Min Oo',
    routingNumber: '',
    swiftCode: '',
    paymentTerms: 'A - All currency in Kyats. We accept Cash, Bank Transfer.\nB - Balance must be paid within 7 days.\nC - Company reserve the right to charge interest of 3% per week if the balance is not paid within 7 days.',
    additionalNotes: 'D.P.S thank you very much.'
  },
  design: DEFAULT_DESIGN,
  currency: 'Kyats',
  globalTaxRate: 0,
  globalDiscountRate: 0,
  shipping: 0,
  subtotal: 0,
  taxAmount: 0,
  discountAmount: 0,
  total: 0,
  createdAt: '2026-07-03'
};
