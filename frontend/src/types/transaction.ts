export interface Transaction {
  id: string;
  transactionId: string;
  customerId: string;
  segment: string;
  customerType: string;
  isFraud: number | null;
  transactionAmt: number;
  transactionAmountBin: string;
  avgAmountDeviationSigma: number;
  timestamp: string;
  demoMode: boolean;
}

export interface TransactionDetail extends Transaction { }

export interface TransactionFilter {
  transactionId?: string;
  minAmount?: number;
  maxAmount?: number;
  isFraud?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}
