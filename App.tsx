
import React, { useState, useMemo, useEffect } from 'react';
import { CSVData, FilterState, InsightReport } from './types';
import { parseCSV } from './utils/csvParser';
import { FileUpload } from './components/FileUpload';
import { DataInsights } from './components/DataInsights';
import { getCSVInsights } from './services/geminiService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const App: React.FC = () => {
  const [data, setData] = useState<CSVData | null>(null);
  const [filter, setFilter] = useState<FilterState>({ column: '', value: '' });
  const [insights, setInsights] = useState<InsightReport | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);

  const handleUpload = (content: string, filename: string) => {
    try {
      const parsed = parseCSV(content);
      setData({ ...parsed, filename });
      setFilter({ column: parsed.headers[0], value: '' });
      setInsights(null);
    } catch (err) {
      alert("Error parsing CSV: " + (err instanceof Error ? err.message : "Unknown error"));
    }
  };

  const uniqueValues = useMemo(() => {
    if (!data || !filter.column) return [];
    const values = data.rows.map(row => row[filter.column]);
    return Array.from(new Set(values)).sort();
  }, [data, filter.column]);

  const filteredRows = useMemo(() => {
    if (!data) return [];
    if (!filter.column || !filter.value) return data.rows;
    return data.rows.filter(row => row[filter.column] === filter.value);
  }, [data, filter]);

  // Percentage Calculation
  const statsSummary = useMemo(() => {
    if (!data || !filter.column || !filter.value) return null;
    const total = data.rows.length;
    const count = data.rows.filter(row => row[filter.column] === filter.value).length;
    const percentage = ((count / total) * 100).toFixed(2);
    return { total, count, percentage };
  }, [data, filter]);

  const stats = useMemo(() => {
    if (!data || !filter.column) return [];
    const counts: Record<string, number> = {};
    data.rows.forEach(row => {
      const val = row[filter.column];
      counts[val] = (counts[val] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10 for chart
  }, [data, filter.column]);

  useEffect(() => {
    if (data && !insights && !loadingInsights) {
      setLoadingInsights(true);
      getCSVInsights(data.headers, data.rows.slice(0, 5))
        .then(res => setInsights(res))
        .finally(() => setLoadingInsights(false));
    }
  }, [data]);

  const reset = () => {
    setData(null);
    setFilter({ column: '', value: '' });
    setInsights(null);
  };

  const exportCSV = () => {
    if (!data || filteredRows.length === 0) return;

    const headers = data.headers.join(',');
    const rows = filteredRows.map(row => 
      data.headers.map(header => {
        const val = row[header] || '';
        return val.includes(',') ? `"${val}"` : val;
      }).join(',')
    ).join('\n');

    const csvContent = `${headers}\n${rows}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const timestamp = new Date().toISOString().split('T')[0];
    const exportName = `filtered_${data.filename || 'export'}_${timestamp}.csv`;
    
    link.setAttribute('href', url);
    link.setAttribute('download', exportName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 md:py-12">
      <header className="mb-10 text-center">
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
          CSV <span className="text-indigo-600">Smart Filter</span>
        </h1>
        <p className="text-slate-500 max-w-2xl mx-auto">
          Professional data filtering and analysis. Upload your files, apply precision filters, and get instant AI intelligence.
        </p>
      </header>

      {!data ? (
        <div className="max-w-xl mx-auto">
          <FileUpload onUpload={handleUpload} />
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-white rounded-lg border border-slate-200 flex items-center gap-3">
              <div className="bg-blue-100 p-2 rounded text-blue-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              </div>
              <p className="text-sm font-medium">Automatic Delimiter Detection</p>
            </div>
            <div className="p-4 bg-white rounded-lg border border-slate-200 flex items-center gap-3">
              <div className="bg-amber-100 p-2 rounded text-amber-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
              <p className="text-sm font-medium">AI Powered Statistics</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="sticky top-4 z-20 bg-white p-4 rounded-xl shadow-lg border border-slate-200 flex flex-col md:flex-row items-center gap-4">
            <div className="flex-1 w-full grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400 ml-1">Parameter to filter</label>
                <select 
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none appearance-none cursor-pointer"
                  value={filter.column}
                  onChange={(e) => setFilter({ ...filter, column: e.target.value, value: '' })}
                >
                  {data.headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400 ml-1">Value to match</label>
                <select 
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none appearance-none cursor-pointer"
                  value={filter.value}
                  onChange={(e) => setFilter({ ...filter, value: e.target.value })}
                >
                  <option value="">Show All Values</option>
                  {uniqueValues.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <button 
                onClick={reset}
                className="flex-1 md:flex-none bg-slate-100 text-slate-600 hover:bg-slate-200 px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
              >
                Upload New
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2 text-base">
                  <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                  Distribution of "{filter.column}"
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        cursor={{ fill: '#f8fafc' }}
                      />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {stats.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.name === filter.value ? '#6366f1' : '#e2e8f0'} 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                  <h3 className="font-bold text-slate-800 text-sm">
                    Filtered Results ({filteredRows.length} rows)
                  </h3>
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={exportCSV}
                      disabled={filteredRows.length === 0}
                      className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      Export CSV
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50">
                        {data.headers.map(h => (
                          <th key={h} className="px-4 py-3 font-semibold text-slate-600 border-b border-slate-100 whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {filteredRows.slice(0, 100).map((row, i) => (
                        <tr key={i} className="hover:bg-slate-50 transition-colors">
                          {data.headers.map(h => (
                            <td key={h} className="px-4 py-3 text-slate-600 whitespace-nowrap">
                              {row[h] || "-"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <DataInsights insights={insights} isLoading={loadingInsights} />
              
              {/* Distribution Analysis Card */}
              {statsSummary && (
                <div className="bg-indigo-600 p-6 rounded-xl border border-indigo-700 shadow-lg text-white">
                  <h4 className="font-bold mb-4 text-xs uppercase tracking-widest opacity-80">Distribution Analysis</h4>
                  <div className="flex flex-col gap-1 mb-4">
                    <span className="text-4xl font-black">{statsSummary.percentage}%</span>
                    <span className="text-sm opacity-90 italic">of total dataset</span>
                  </div>
                  <div className="w-full bg-indigo-900/30 rounded-full h-2 mb-4">
                    <div 
                      className="bg-white h-2 rounded-full transition-all duration-1000 ease-out" 
                      style={{ width: `${statsSummary.percentage}%` }}
                    />
                  </div>
                  <div className="text-xs space-y-2 opacity-80">
                    <p>• Value: <span className="font-bold">{filter.value}</span></p>
                    <p>• Matches: <span className="font-bold">{statsSummary.count}</span></p>
                    <p>• Total Rows: <span className="font-bold">{statsSummary.total}</span></p>
                  </div>
                </div>
              )}

              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h4 className="font-bold text-slate-800 mb-4 text-sm uppercase tracking-wider">Active Filters</h4>
                <div className="space-y-4">
                  <div className="flex justify-between items-center text-sm p-3 bg-slate-50 rounded-lg">
                    <span className="text-slate-500">Column</span>
                    <span className="font-semibold text-slate-700">{filter.column}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm p-3 bg-slate-50 rounded-lg">
                    <span className="text-slate-500">Value</span>
                    <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-md font-bold truncate max-w-[120px]" title={filter.value || "All"}>
                      {filter.value || "All"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
