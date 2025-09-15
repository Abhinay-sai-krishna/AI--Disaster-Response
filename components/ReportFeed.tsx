
import React, { useState } from 'react';
import { Report, TaskPriority } from '../types';
import { ReportCard } from './ReportCard';
import { InboxIcon } from './Icons';

interface ReportFeedProps {
  reports: Report[];
  onAnalyze: (id: number) => void;
  analyzingId: number | null;
  onClearReports: () => void;
  onAddTask: (text: string, priority: TaskPriority) => void;
}

export const ReportFeed: React.FC<ReportFeedProps> = ({ reports, onAnalyze, analyzingId, onClearReports, onAddTask }) => {
  const [expandedReportId, setExpandedReportId] = useState<number | null>(null);

  const handleToggleExpand = (id: number) => {
    setExpandedReportId(prevId => (prevId === id ? null : id));
  };
  
  const sortedReports = [...reports].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700 flex flex-col flex-grow min-h-0">
       <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <InboxIcon className="w-6 h-6 text-cyan-400" />
          <h2 className="text-lg font-semibold text-white">Incoming Reports</h2>
        </div>
        {reports.length > 0 && (
            <button
                onClick={onClearReports}
                className="text-xs text-slate-400 hover:text-red-400 hover:bg-red-900/50 rounded-md px-2 py-1 transition-colors"
                title="Clear all reports"
                aria-label="Clear all reports"
            >
                Clear All
            </button>
        )}
      </div>
      <div className="overflow-y-auto pr-2 flex-grow">
        {sortedReports.length > 0 ? (
          <div className="flex flex-col gap-3">
            {sortedReports.map(report => (
              <ReportCard 
                key={report.id} 
                report={report} 
                onAnalyze={onAnalyze} 
                isAnalyzing={analyzingId === report.id}
                isExpanded={expandedReportId === report.id}
                onToggleExpand={() => handleToggleExpand(report.id)}
                onAddTask={onAddTask}
              />
            ))}
          </div>
        ) : (
           <div className="text-center text-slate-500 pt-8">
            <p>No reports yet.</p>
            <p className="text-xs">New reports will appear here live.</p>
          </div>
        )}
      </div>
    </div>
  );
};
