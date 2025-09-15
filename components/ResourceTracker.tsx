
import React from 'react';
import { Resource } from '../types';
import { AmbulanceIcon, UsersIcon, TentIcon, DropletIcon } from './Icons';

const MOCK_RESOURCES: Resource[] = [
  { name: 'Rescue Teams', count: 18, total: 25 },
  { name: 'Medical Units', count: 12, total: 20 },
  { name: 'Shelters Capacity', count: 450, total: 1200 },
  { name: 'Water Supply (L)', count: 8500, total: 20000 },
];

const ICON_MAP: Record<string, React.ElementType> = {
    'Rescue Teams': UsersIcon,
    'Medical Units': AmbulanceIcon,
    'Shelters Capacity': TentIcon,
    'Water Supply (L)': DropletIcon,
};


const ResourceCard: React.FC<{ resource: Resource }> = ({ resource }) => {
  const percentage = (resource.count / resource.total) * 100;
  const Icon = ICON_MAP[resource.name];

  let progressBarColor = 'bg-cyan-500';
  if (percentage < 25) {
      progressBarColor = 'bg-red-500';
  } else if (percentage < 50) {
      progressBarColor = 'bg-yellow-500';
  }

  return (
    <div className="bg-slate-800 p-4 rounded-lg flex-1 border border-slate-700">
      <div className="flex items-center gap-3">
        {Icon && <Icon className="w-6 h-6 text-slate-400" />}
        <p className="text-sm text-slate-400">{resource.name}</p>
      </div>
      <p className="text-2xl font-bold text-white my-1">{resource.count.toLocaleString()} / <span className="text-lg text-slate-300">{resource.total.toLocaleString()}</span></p>
      <div className="w-full bg-slate-700 rounded-full h-2">
        <div className={progressBarColor + " h-2 rounded-full transition-all duration-500"} style={{ width: `${percentage}%` }}></div>
      </div>
    </div>
  );
};


export const ResourceTracker: React.FC = () => {
  return (
    <div className="w-full">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {MOCK_RESOURCES.map(resource => (
          <ResourceCard key={resource.name} resource={resource} />
        ))}
      </div>
    </div>
  );
};
