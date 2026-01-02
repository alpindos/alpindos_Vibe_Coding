
import React from 'react';
import { InsightReport } from '../types';

interface DataInsightsProps {
  insights: InsightReport | null;
  isLoading: boolean;
}

export const DataInsights: React.FC<DataInsightsProps> = ({ insights, isLoading }) => {
  if (isLoading) {
    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-1/4 mb-4"></div>
        <div className="space-y-2">
          <div className="h-3 bg-slate-100 rounded w-full"></div>
          <div className="h-3 bg-slate-100 rounded w-5/6"></div>
        </div>
      </div>
    );
  }

  if (!insights) return null;

  return (
    <div className="bg-gradient-to-br from-indigo-50 to-blue-50 p-6 rounded-xl border border-indigo-100 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <span className="p-1 bg-indigo-500 rounded text-white">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </span>
        <h3 className="font-bold text-slate-800">AI Intelligence Report</h3>
      </div>
      <p className="text-slate-700 text-sm mb-4 leading-relaxed">
        {insights.summary}
      </p>
      {insights.trends.length > 0 && (
        <div className="mb-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Key Trends</h4>
          <ul className="space-y-1">
            {insights.trends.map((trend, i) => (
              <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                <span className="text-indigo-400 mt-1">•</span> {trend}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="bg-white p-3 rounded-lg border border-indigo-100">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Recommendation</h4>
        <p className="text-sm text-indigo-700 italic">"{insights.recommendation}"</p>
      </div>
    </div>
  );
};
