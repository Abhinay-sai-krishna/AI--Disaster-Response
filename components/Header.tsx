
import React from 'react';
import { ShieldAlertIcon } from './Icons';

export const Header: React.FC = () => {
  return (
    <header className="bg-slate-800/50 rounded-lg p-4 flex items-center justify-between border border-slate-700">
      <div className="flex items-center gap-3">
        <ShieldAlertIcon className="h-8 w-8 text-cyan-400" />
        <div>
          <h1 className="text-xl font-bold text-white">AI Disaster Response Dashboard</h1>
          <p className="text-sm text-slate-400">Real-time Monitoring & AI-Powered Prioritization</p>
        </div>
      </div>
      <div className="text-sm text-slate-400">
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
        </span>
        <span className="ml-2">LIVE</span>
      </div>
    </header>
  );
};
