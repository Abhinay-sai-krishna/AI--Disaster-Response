

export type SeverityLevel = 'Low' | 'Medium' | 'High' | 'Critical' | 'Error';
export type ReportType = 'Flood' | 'Fire' | 'Medical' | 'Infrastructure' | 'Supply';

export interface Report {
  id: number;
  type: ReportType;
  description: string;
  location: {
    lat: number;
    lng: number;
  };
  timestamp: string;
  severity: SeverityLevel | null;
  justification?: string;
  reporter: string;
  suggestedActions?: string[];
}

export interface Resource {
    name: string;
    count: number;
    total: number;
}

export type TaskPriority = 'Low' | 'Medium' | 'High';

export interface Task {
  id: number;
  text: string;
  completed: boolean;
  priority: TaskPriority;
  dueDate?: string | null;
}
