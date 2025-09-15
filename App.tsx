
import React, { useState, useCallback, FormEvent, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { MapVisualization } from './components/MapVisualization';
import { ReportFeed } from './components/ReportFeed';
import { ResourceTracker } from './components/ResourceTracker';
import { Report, SeverityLevel, ReportType, Task, TaskPriority } from './types';
import { analyzeReportSeverity } from './services/geminiService';
import { PlusIcon, XIcon } from './components/Icons';
import { TaskManager } from './components/TaskManager';

const MOCK_REPORTS: Report[] = [
  {
    id: 1,
    type: 'Flood',
    description: 'Village near Godavari river is completely submerged. Water level is rising fast. Many families trapped on rooftops.',
    location: { lat: 16.9891, lng: 82.2475 },
    timestamp: '2024-07-21T08:05:00Z',
    severity: null,
    reporter: 'Ramesh K.',
  },
  {
    id: 2,
    type: 'Medical',
    description: 'An old woman is having breathing problems after the cyclone. Needs immediate medical attention.',
    location: { lat: 17.1, lng: 82.4 },
    timestamp: '2024-07-21T08:15:00Z',
    severity: null,
    reporter: 'Sunita M.',
  },
  {
    id: 3,
    type: 'Infrastructure',
    description: 'The main bridge connecting us to the highway has collapsed due to heavy rains.',
    location: { lat: 16.9, lng: 82.1 },
    timestamp: '2024-07-21T07:30:00Z',
    severity: null,
    reporter: 'Anil P.',
  },
  {
    id: 4,
    type: 'Fire',
    description: 'A transformer sparked and now several huts are on fire. It is spreading quickly because of the wind.',
    location: { lat: 17.05, lng: 82.3 },
    timestamp: '2024-07-21T08:20:00Z',
    severity: null,
    reporter: 'Priya S.',
  },
  {
    id: 5,
    type: 'Supply',
    description: 'Our village has run out of drinking water. The well is contaminated.',
    location: { lat: 16.95, lng: 82.35 },
    timestamp: '2024-07-21T06:45:00Z',
    severity: null,
    reporter: 'Vijay B.',
  },
];

const SIMULATION_DATA = {
  types: ['Flood', 'Fire', 'Medical', 'Infrastructure', 'Supply'] as ReportType[],
  reporters: ['Suresh', 'Priya', 'Amit', 'Sunita', 'Rajesh', 'Kavita', 'Deepak'],
  descriptions: {
    Flood: [
      "Water levels rising rapidly in the low-lying areas near the river.",
      "Our village is cut off due to flash floods. Need immediate evacuation.",
      "The dam nearby is overflowing, causing widespread flooding in paddy fields.",
      "Requesting boats to rescue people stranded on higher ground.",
    ],
    Fire: [
      "A dry field has caught fire and it's spreading towards the houses due to strong winds.",
      "Gas cylinder exploded in a kitchen, fire is out of control and spreading to adjacent huts.",
      "Forest fire approaching the village perimeter from the western hills.",
      "Electrical short circuit in the market area has started a large fire.",
    ],
    Medical: [
        "Multiple cases of high fever and dehydration reported. Need doctors and medicine.",
        "An elderly person collapsed and is unconscious. Needs urgent medical help.",
        "A child was injured during the storm and is bleeding heavily.",
        "Requesting a medical camp as many people are falling sick after drinking contaminated water."
    ],
    Infrastructure: [
        "The only road connecting our village to the main town is blocked by a landslide.",
        "A major electricity pole has fallen, cutting power to the entire area.",
        "The village's communication tower has been damaged in the cyclone.",
        "The primary school building's roof has collapsed.",
    ],
    Supply: [
        "We are running out of baby food and essential medicines.",
        "The local water pump is broken, and there is no access to clean drinking water.",
        "Requesting urgent supply of food packets and blankets for displaced families.",
        "All our food grains have been destroyed in the flood.",
    ]
  }
};

const MAP_BOUNDS = {
    latMin: 16.8,
    latMax: 17.2,
    lngMin: 82.0,
    lngMax: 82.5,
};

const LOCAL_STORAGE_KEY = 'disaster-dashboard-tasks';

const generateRandomReport = (): Report => {
    const type = SIMULATION_DATA.types[Math.floor(Math.random() * SIMULATION_DATA.types.length)];
    const descriptionOptions = SIMULATION_DATA.descriptions[type];
    const description = descriptionOptions[Math.floor(Math.random() * descriptionOptions.length)];
    const reporter = SIMULATION_DATA.reporters[Math.floor(Math.random() * SIMULATION_DATA.reporters.length)];
    
    const lat = MAP_BOUNDS.latMin + Math.random() * (MAP_BOUNDS.latMax - MAP_BOUNDS.latMin);
    const lng = MAP_BOUNDS.lngMin + Math.random() * (MAP_BOUNDS.lngMax - MAP_BOUNDS.lngMin);
  
    return {
      id: Date.now(),
      type,
      description,
      location: { lat: parseFloat(lat.toFixed(4)), lng: parseFloat(lng.toFixed(4)) },
      timestamp: new Date().toISOString(),
      severity: null,
      reporter: `${reporter} (Live Feed)`,
    };
};


const App: React.FC = () => {
  const [reports, setReports] = useState<Report[]>(MOCK_REPORTS);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const simulationIntervalRef = useRef<number | null>(null);

  // Form state for new manual report
  const [reportType, setReportType] = useState<ReportType>('Flood');
  const [description, setDescription] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [reporter, setReporter] = useState('');

  // Report Simulation Effect
  useEffect(() => {
    simulationIntervalRef.current = window.setInterval(() => {
        const newReport = generateRandomReport();
        setReports(prevReports => [newReport, ...prevReports]);
    }, 8000); // Add a new report every 8 seconds

    return () => {
      if (simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current);
      }
    }; // Cleanup on component unmount
  }, []);
  
  // --- Task Management Logic ---
  // Load tasks from localStorage on initial render
  useEffect(() => {
    try {
      const storedTasks = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (storedTasks) {
        const parsedTasks: Task[] = JSON.parse(storedTasks);
        const tasksWithDefaults = parsedTasks.map(task => ({
          ...task,
          priority: task.priority || 'Medium',
          dueDate: task.dueDate || null,
        }));
        setTasks(tasksWithDefaults);
      }
    } catch (error) {
      console.error("Failed to parse tasks from localStorage", error);
    }
  }, []);

  // Save tasks to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
      console.error("Failed to save tasks to localStorage", error);
    }
  }, [tasks]);
  
  const handleAddTask = (text: string, priority: TaskPriority, dueDate: string | null) => {
    if (text.trim() === '') return;
    const newTask: Task = {
      id: Date.now(),
      text: text.trim(),
      completed: false,
      priority: priority,
      dueDate: dueDate || null,
    };
    setTasks(prevTasks => [newTask, ...prevTasks]);
  };

  const handleToggleTask = (taskId: number) => {
    setTasks(prevTasks =>
      prevTasks.map(task =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const handleDeleteTask = (taskId: number) => {
    setTasks(prevTasks => prevTasks.filter(task => task.id !== taskId));
  };

  const handleEditTask = (taskId: number, newText: string, newPriority: TaskPriority, newDueDate: string | null) => {
    setTasks(prevTasks =>
      prevTasks.map(task =>
        task.id === taskId
          ? { ...task, text: newText.trim(), priority: newPriority, dueDate: newDueDate || null }
          : task
      )
    );
  };

  const handleClearAllTasks = () => {
    if (window.confirm("Are you sure you want to delete all tasks? This action cannot be undone.")) {
      setTasks([]);
    }
  };

  const handleClearCompletedTasks = () => {
    if (window.confirm("Are you sure you want to delete all completed tasks?")) {
      setTasks(prevTasks => prevTasks.filter(task => !task.completed));
    }
  };


  // --- Report Handling Logic ---
  const handleAnalyzeSeverity = useCallback(async (reportId: number) => {
    const reportToAnalyze = reports.find(r => r.id === reportId);
    if (!reportToAnalyze) return;

    setAnalyzingId(reportId);
    try {
      const result = await analyzeReportSeverity(reportToAnalyze.description);
      setReports(prevReports =>
        prevReports.map(r =>
          r.id === reportId
            ? { ...r, severity: result.severity as SeverityLevel, justification: result.justification, suggestedActions: result.suggestedActions }
            : r
        )
      );
    } catch (error) {
      console.error("Failed to analyze report severity:", error);
       setReports(prevReports =>
        prevReports.map(r =>
          r.id === reportId
            ? { ...r, severity: 'Error', justification: 'Failed to analyze.' }
            : r
        )
      );
    } finally {
      setAnalyzingId(null);
    }
  }, [reports]);

  const resetForm = () => {
    setReportType('Flood');
    setDescription('');
    setLat('');
    setLng('');
    setReporter('');
  };

  const handleSubmitNewReport = (e: FormEvent) => {
    e.preventDefault();
    if (!reportType || !description || !lat || !lng || !reporter) {
      alert("Please fill out all fields.");
      return;
    }
    const newReport: Report = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      severity: null,
      type: reportType,
      description,
      location: { lat: parseFloat(lat), lng: parseFloat(lng) },
      reporter,
    };
    setReports(prevReports => [newReport, ...prevReports]);
    resetForm();
    setIsModalOpen(false);
  };

  const handleClearReports = () => {
    if (window.confirm("Are you sure you want to clear all incoming reports? This action will also stop the live feed simulation.")) {
      if (simulationIntervalRef.current) {
        clearInterval(simulationIntervalRef.current);
        simulationIntervalRef.current = null;
      }
      setReports([]);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 font-sans p-4 flex flex-col gap-4">
      <Header />
      <main className="flex-grow grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 flex flex-col gap-4">
          <MapVisualization reports={reports} />
          <ResourceTracker />
        </div>
        <div className="lg:col-span-1 flex flex-col gap-4 overflow-hidden">
          <ReportFeed 
            reports={reports} 
            onAnalyze={handleAnalyzeSeverity} 
            analyzingId={analyzingId} 
            onClearReports={handleClearReports}
            onAddTask={(text, priority) => handleAddTask(text, priority, null)}
          />
          <TaskManager 
            tasks={tasks}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
            onEditTask={handleEditTask}
            onClearAll={handleClearAllTasks}
            onClearCompleted={handleClearCompletedTasks}
          />
        </div>
      </main>

      {/* Floating Action Button */}
      <button
        onClick={() => setIsModalOpen(true)}
        className="fixed bottom-6 right-6 bg-cyan-600 hover:bg-cyan-500 text-white rounded-full p-4 shadow-lg z-40 transition-transform hover:scale-110"
        aria-label="Submit new report"
      >
        <PlusIcon className="w-6 h-6" />
      </button>

      {/* New Report Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}>
          <div className="bg-slate-800 border border-slate-700 rounded-lg shadow-xl w-full max-w-lg p-6 relative" onClick={e => e.stopPropagation()}>
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors" aria-label="Close modal">
              <XIcon className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-bold text-white mb-4">Submit New Report</h2>
            <form onSubmit={handleSubmitNewReport} className="space-y-4">
              <div>
                <label htmlFor="reportType" className="block text-sm font-medium text-slate-300 mb-1">Report Type</label>
                <select
                  id="reportType"
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value as ReportType)}
                  className="w-full bg-slate-900 border border-slate-600 rounded-md p-2 text-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition"
                  required
                >
                  <option>Flood</option>
                  <option>Fire</option>
                  <option>Medical</option>
                  <option>Infrastructure</option>
                  <option>Supply</option>
                </select>
              </div>
              <div>
                <label htmlFor="description" className="block text-sm font-medium text-slate-300 mb-1">Description</label>
                <textarea
                  id="description"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-600 rounded-md p-2 text-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition"
                  placeholder="Describe the situation..."
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="lat" className="block text-sm font-medium text-slate-300 mb-1">Latitude</label>
                  <input
                    type="number"
                    id="lat"
                    step="any"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded-md p-2 text-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition"
                    placeholder="e.g., 16.9891"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="lng" className="block text-sm font-medium text-slate-300 mb-1">Longitude</label>
                  <input
                    type="number"
                    id="lng"
                    step="any"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded-md p-2 text-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition"
                    placeholder="e.g., 82.2475"
                    required
                  />
                </div>
              </div>
              <div>
                <label htmlFor="reporter" className="block text-sm font-medium text-slate-300 mb-1">Reporter Name</label>
                <input
                  type="text"
                  id="reporter"
                  value={reporter}
                  onChange={(e) => setReporter(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-600 rounded-md p-2 text-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition"
                  placeholder="Your name"
                  required
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded-md text-sm transition-colors">Cancel</button>
                <button type="submit" className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-2 px-4 rounded-md text-sm transition-colors">Submit Report</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
