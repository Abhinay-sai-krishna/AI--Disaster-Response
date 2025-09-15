
import React, { useState } from 'react';
import { Report, SeverityLevel, TaskPriority } from '../types';
import { FireIcon, FloodIcon, MedicalIcon, SupplyIcon, InfrastructureIcon, PlusCircleIcon, CheckIcon } from './Icons';
import { MAP_BOUNDS } from './MapVisualization';

interface ReportCardProps {
  report: Report;
  onAnalyze: (id: number) => void;
  isAnalyzing: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onAddTask: (text: string, priority: TaskPriority) => void;
}

const SEVERITY_STYLES: Record<SeverityLevel, { badge: string; border: string; text: string }> = {
  Low: { badge: 'bg-green-500', border: 'border-green-500', text: 'text-green-300' },
  Medium: { badge: 'bg-yellow-500', border: 'border-yellow-500', text: 'text-yellow-300' },
  High: { badge: 'bg-orange-500', border: 'border-orange-500', text: 'text-orange-300' },
  Critical: { badge: 'bg-red-500', border: 'border-red-500', text: 'text-red-300' },
  Error: { badge: 'bg-gray-500', border: 'border-gray-500', text: 'text-gray-300' },
};

const REPORT_ICON_MAP: Record<Report['type'], React.ElementType> = {
    'Fire': FireIcon,
    'Flood': FloodIcon,
    'Medical': MedicalIcon,
    'Supply': SupplyIcon,
    'Infrastructure': InfrastructureIcon,
};

const timeSince = (dateString: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(dateString).getTime()) / 1000);
    if (seconds < 5) return "just now";
    if (seconds < 60) return `${seconds} seconds ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes === 1) return "1 minute ago";
    if (minutes < 60) return `${minutes} minutes ago`;
    const hours = Math.floor(minutes / 60);
    if (hours === 1) return "1 hour ago";
    return `${hours} hours ago`;
}

const MapSnippet: React.FC<{ report: Report }> = ({ report }) => {
  const left = ((report.location.lng - MAP_BOUNDS.lngMin) / (MAP_BOUNDS.lngMax - MAP_BOUNDS.lngMin)) * 100;
  const top = ((MAP_BOUNDS.latMax - report.location.lat) / (MAP_BOUNDS.latMax - MAP_BOUNDS.latMin)) * 100;

  const IconComponent = REPORT_ICON_MAP[report.type] || InfrastructureIcon;
  const severityStyles = report.severity ? SEVERITY_STYLES[report.severity] : null;

  return (
    <div className="h-32 w-full bg-slate-900 rounded-md overflow-hidden relative border border-slate-600">
       <div
        className="w-full h-full bg-cover bg-no-repeat opacity-30"
        style={{
          backgroundImage: "url('https://i.imgur.com/gK6J7fV.png')",
          backgroundPosition: `${left}% ${top}%`,
          transform: 'scale(2.5)',
        }}
       />
       <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" aria-label={`Map location of ${report.type} report`}>
         <div className="relative w-6 h-6">
            <div className={`absolute inset-0 rounded-full animate-ping opacity-75 ${severityStyles?.badge}`}></div>
            <div className={`relative w-6 h-6 rounded-full flex items-center justify-center shadow-lg border-2 border-white ${severityStyles?.badge || 'bg-cyan-500'}`}>
                <IconComponent className="w-4 h-4 text-white" />
            </div>
         </div>
       </div>
    </div>
  );
};


export const ReportCard: React.FC<ReportCardProps> = ({ report, onAnalyze, isAnalyzing, isExpanded, onToggleExpand, onAddTask }) => {
  const [addedActions, setAddedActions] = useState<Set<string>>(new Set());
  const IconComponent = REPORT_ICON_MAP[report.type] || InfrastructureIcon;
  const severityStyles = report.severity ? SEVERITY_STYLES[report.severity] : null;

  const handleAnalyzeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAnalyze(report.id);
  };

  const handleAddSuggestionAsTask = (e: React.MouseEvent, suggestion: string) => {
    e.stopPropagation();
    // Automatically set priority based on report severity
    const priority: TaskPriority = (report.severity === 'Critical' || report.severity === 'High') ? 'High' : 'Medium';
    onAddTask(suggestion, priority);
    setAddedActions(prev => new Set(prev).add(suggestion));
  };

  return (
    <div 
        onClick={onToggleExpand}
        className={`bg-slate-800 rounded-lg p-3 border ${severityStyles ? severityStyles.border : 'border-slate-700'} transition-all duration-300 cursor-pointer hover:border-cyan-500/50`}
        aria-expanded={isExpanded}
    >
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <IconComponent className="w-6 h-6 text-slate-400 flex-shrink-0"/>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-white truncate">{report.type} Report</p>
            <p className="text-xs text-slate-400">from {report.reporter} &bull; {timeSince(report.timestamp)}</p>
          </div>
        </div>
        {report.severity && (
            <span className={`ml-2 px-2.5 py-1 rounded-full text-xs font-bold text-white ${severityStyles?.badge}`}>
                {report.severity}
            </span>
        )}
      </div>
      <p className={`text-sm text-slate-300 my-2 ${!isExpanded ? 'truncate' : ''}`}>{report.description}</p>
      
      {isExpanded && report.severity && report.justification && (
          <div className="p-2 rounded-md text-sm bg-slate-900/50 mt-2">
                <p className="text-xs text-slate-400"><span className={`font-bold ${severityStyles?.text}`}>AI Justification:</span> {report.justification}</p>
          </div>
      )}

      {!report.severity && (
        <button
          onClick={handleAnalyzeClick}
          disabled={isAnalyzing}
          className="w-full mt-2 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-md text-sm transition-colors duration-200 flex items-center justify-center gap-2"
        >
          {isAnalyzing ? (
             <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Analyzing...
            </>
          ) : 'Analyze with AI'}
        </button>
      )}

      {isExpanded && report.suggestedActions && report.suggestedActions.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-700/50">
          <h4 className="text-xs font-bold text-slate-400 mb-2 uppercase tracking-wider">AI-Suggested Actions</h4>
          <ul className="space-y-2">
            {report.suggestedActions.map((action, index) => {
              const isAdded = addedActions.has(action);
              return (
                <li key={index} className="flex items-center justify-between text-sm text-slate-300">
                  <span>{action}</span>
                  <button 
                    onClick={(e) => handleAddSuggestionAsTask(e, action)}
                    disabled={isAdded}
                    className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-md transition-colors ${
                      isAdded 
                        ? 'text-green-400 cursor-default' 
                        : 'text-cyan-400 hover:bg-cyan-900/50 hover:text-cyan-300'
                    }`}
                    aria-label={isAdded ? `Action "${action}" has been added` : `Add action "${action}" to tasks`}
                  >
                    {isAdded ? <CheckIcon className="w-4 h-4" /> : <PlusCircleIcon className="w-4 h-4" />}
                    {isAdded ? 'Added' : 'Add Task'}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className={`transition-all duration-500 ease-in-out overflow-hidden ${(isExpanded && report.location) ? 'max-h-48 mt-3' : 'max-h-0 mt-0'}`}>
         <div>
            <p className="text-xs font-bold text-slate-400 mb-1 uppercase tracking-wider">Location Snippet</p>
            <MapSnippet report={report} />
          </div>
      </div>
    </div>
  );
};
