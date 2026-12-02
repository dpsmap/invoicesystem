export interface BusinessInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  taxId: string;
  logoUrl?: string;
  signatureUrl?: string;
  signatureName?: string;
}

export interface ClientInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
  clientId?: string;
  attn?: string; // e.g. Wint War Oo
}

export interface InvoiceMeta {
  invoiceNumber: string;
  poNumber: string;
  issueDate: string;
  dueDate: string;
  re?: string; // e.g. Invoice for Map Plotting.
  serialNumber?: string;
  subPeriod?: string;
  customTotal?: string;
  customTotalLabel?: string;
  customAmountInWords?: string;
  customPcs?: string | number;
  advance?: string;
  balance?: string;
  advanceLabel?: string;
  advanceValue?: string;
  remarkTotal?: string;
  remarkMiddle?: string;
  remarkTotalDue?: string;
  customTotalValue?: string;
  remarkTotalDueValue?: string;
  dpsBankDetails?: string;
  stickers?: { name: string; phone: string; address: string; remark: string; }[];
}

export interface InvoiceItem {
  id: string;
  itemNo?: string; // custom index/no. field
  description: string;
  quantity: number;
  unit?: string; // e.g. pcs
  price: number;
  taxRate: number; // Item-specific tax rate %
  discount?: number; // Item-specific discount % (optional)
  remark?: string; // e.g. Map plot or notes
}

export interface PaymentDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
  routingNumber: string;
  swiftCode: string;
  paymentTerms: string;
  additionalNotes: string;
}

export type TemplateId = 'modern' | 'minimalist' | 'creative' | 'monospace' | 'classic' | 'dps';

export type FontStyle = 'font-sans' | 'font-serif' | 'font-mono' | 'font-display';

export interface DesignSettings {
  templateId: TemplateId;
  fontStyle: FontStyle;
  primaryColor: string; // Hex code
  accentColor: string; // Hex code
  textColor: string; // Hex code
  showHeaderWave: boolean;
  showSignature: boolean;
  showPaymentDetails: boolean;
  columnVisibility: {
    description: boolean;
    quantity: boolean;
    price: boolean;
    tax: boolean;
    total: boolean;
  };
}

export interface Invoice {
  id: string;
  meta: InvoiceMeta;
  business: BusinessInfo;
  client: ClientInfo;
  items: InvoiceItem[];
  payment: PaymentDetails;
  design: DesignSettings;
  currency: string;
  globalTaxRate: number;
  globalDiscountRate: number;
  shipping: number;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  createdAt: string;
}
