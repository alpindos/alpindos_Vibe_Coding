
export interface CSVData {
  headers: string[];
  rows: Record<string, string>[];
  filename: string;
}

export interface FilterState {
  column: string;
  value: string;
}

export interface InsightReport {
  summary: string;
  trends: string[];
  recommendation: string;
}
