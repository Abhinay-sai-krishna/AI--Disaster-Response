
import React, { useState, FormEvent } from 'react';
import { Task, TaskPriority } from '../types';
import { ClipboardListIcon, TrashIcon, PencilIcon, CheckIcon, XIcon, CalendarIcon } from './Icons';

interface TaskManagerProps {
    tasks: Task[];
    onAddTask: (text: string, priority: TaskPriority, dueDate: string | null) => void;
    onToggleTask: (taskId: number) => void;
    onDeleteTask: (taskId: number) => void;
    onEditTask: (taskId: number, newText: string, newPriority: TaskPriority, newDueDate: string | null) => void;
    onClearAll: () => void;
    onClearCompleted: () => void;
}


const PRIORITY_STYLES: Record<TaskPriority, string> = {
  High: 'bg-red-500',
  Medium: 'bg-yellow-500',
  Low: 'bg-green-500',
};

// --- Date Helpers ---
// Parses YYYY-MM-DD string as a local date to avoid timezone issues.
const parseDateAsLocal = (dateString: string) => {
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day);
}

const formatDate = (dateString: string): string => {
  const date = parseDateAsLocal(dateString);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

const isOverdue = (dateString: string): boolean => {
  const dueDate = parseDateAsLocal(dateString);
  dueDate.setHours(23, 59, 59, 999); // Task is due at the end of the day.

  const today = new Date();
  return dueDate < today;
};


// --- Sound Effect ---
// Use a global AudioContext to avoid creating a new one on every click
let audioCtx: AudioContext | null = null;
const getAudioContext = () => {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioCtx;
}

const playCompletionSound = () => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(700, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.08);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.08);
  } catch (error) {
    console.error("Could not play sound:", error);
  }
};


export const TaskManager: React.FC<TaskManagerProps> = ({ tasks, onAddTask, onToggleTask, onDeleteTask, onEditTask, onClearAll, onClearCompleted }) => {
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('Medium');
  const [newDueDate, setNewDueDate] = useState('');

  // Editing state
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('Medium');
  const [editDueDate, setEditDueDate] = useState<string | null>(null);

  const handleAddTaskSubmit = (e: FormEvent) => {
    e.preventDefault();
    onAddTask(newTaskText, newTaskPriority, newDueDate);
    setNewTaskText('');
    setNewTaskPriority('Medium');
    setNewDueDate('');
  };

  const handleToggleCompletion = (taskId: number) => {
    const taskToToggle = tasks.find(t => t.id === taskId);
    if (taskToToggle && !taskToToggle.completed) {
      playCompletionSound();
    }
    onToggleTask(taskId);
  };
  
  const handleDelete = (taskId: number) => {
    if (window.confirm('Are you sure you want to permanently delete this task?')) {
        onDeleteTask(taskId);
    }
  };

  const handleStartEdit = (task: Task) => {
    setEditingTaskId(task.id);
    setEditText(task.text);
    setEditPriority(task.priority);
    setEditDueDate(task.dueDate || '');
  };

  const handleCancelEdit = () => {
    setEditingTaskId(null);
  };

  const handleSaveEdit = (e: FormEvent) => {
    e.preventDefault();
    if (!editingTaskId || editText.trim() === '') return;
    onEditTask(editingTaskId, editText, editPriority, editDueDate);
    setEditingTaskId(null);
  };
  
  const completedTasksCount = tasks.filter(task => task.completed).length;
  const hasCompletedTasks = completedTasksCount > 0;
  
  const priorityOrder: Record<TaskPriority, number> = { High: 3, Medium: 2, Low: 1 };
  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    return priorityOrder[b.priority] - priorityOrder[a.priority];
  });


  return (
    <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700 flex flex-col flex-grow min-h-0">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
            <ClipboardListIcon className="w-6 h-6 text-cyan-400" />
            <h2 className="text-lg font-semibold text-white">Action Items</h2>
        </div>
        <div className="flex items-center gap-2">
            {hasCompletedTasks && (
                 <button
                    onClick={onClearCompleted}
                    className="text-xs text-slate-400 hover:text-yellow-400 hover:bg-yellow-900/50 rounded-md px-2 py-1 transition-colors"
                    title="Clear completed tasks"
                    aria-label={`Clear ${completedTasksCount} completed tasks`}
                >
                    Clear ({completedTasksCount}) Completed
                </button>
            )}
            {tasks.length > 0 && (
                <button
                    onClick={onClearAll}
                    className="text-xs text-slate-400 hover:text-red-400 hover:bg-red-900/50 rounded-md px-2 py-1 transition-colors"
                    title="Clear all tasks"
                    aria-label="Clear all tasks"
                >
                    Clear All
                </button>
            )}
        </div>
      </div>
      
      <form onSubmit={handleAddTaskSubmit} className="flex flex-col sm:flex-row gap-2 mb-4">
        <input
          type="text"
          value={newTaskText}
          onChange={(e) => setNewTaskText(e.target.value)}
          placeholder="Add a new task..."
          className="flex-grow bg-slate-900 border border-slate-600 rounded-md p-2 text-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition text-sm"
          aria-label="New task description"
        />
        <div className="flex gap-2">
            <div className="relative">
                <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className={`bg-slate-900 border border-slate-600 rounded-md p-2 pl-8 text-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition text-sm appearance-none w-full ${!newDueDate ? 'text-slate-500' : 'text-white'}`}
                    aria-label="New task due date"
                />
                 <CalendarIcon className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
            <select
                value={newTaskPriority}
                onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
                className="bg-slate-900 border border-slate-600 rounded-md p-2 text-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition text-sm"
                aria-label="New task priority"
            >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
            </select>
            <button
              type="submit"
              className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-2 px-4 rounded-md text-sm transition-colors disabled:bg-slate-600"
              disabled={!newTaskText.trim()}
              aria-label="Add new task"
            >
              Add
            </button>
        </div>
      </form>
      
      <div className="overflow-y-auto pr-2 flex-grow">
        {tasks.length > 0 ? (
          <ul className="space-y-2">
            {sortedTasks.map(task => (
              <li
                key={task.id}
                className="group flex items-center gap-3 bg-slate-800 p-2 rounded-md border border-slate-700 hover:bg-slate-700/50 transition-colors"
              >
                {editingTaskId === task.id ? (
                    <form onSubmit={handleSaveEdit} className="flex items-center gap-2 w-full">
                        <input
                            type="text"
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            className="flex-grow bg-slate-900 border border-slate-600 rounded-md px-2 py-1 text-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition text-sm"
                            autoFocus
                            onKeyDown={(e) => { if (e.key === 'Escape') handleCancelEdit(); }}
                            aria-label="Edit task description"
                        />
                         <input
                            type="date"
                            value={editDueDate || ''}
                            onChange={(e) => setEditDueDate(e.target.value)}
                            className={`bg-slate-900 border border-slate-600 rounded-md py-1 px-2 appearance-none ${!editDueDate ? 'text-slate-500' : 'text-white'} focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition text-sm`}
                            aria-label="Edit task due date"
                        />
                        <select
                            value={editPriority}
                            onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                            className="bg-slate-900 border border-slate-600 rounded-md py-1 px-2 text-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition text-sm"
                            aria-label="Edit task priority"
                        >
                            <option value="High">High</option>
                            <option value="Medium">Medium</option>
                            <option value="Low">Low</option>
                        </select>
                        <button type="submit" className="p-1 text-slate-400 hover:text-green-400" aria-label="Save changes">
                            <CheckIcon className="w-5 h-5" />
                        </button>
                        <button type="button" onClick={handleCancelEdit} className="p-1 text-slate-400 hover:text-red-400" aria-label="Cancel editing">
                            <XIcon className="w-5 h-5" />
                        </button>
                    </form>
                ) : (
                    <>
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={() => handleToggleCompletion(task.id)}
                          className="form-checkbox h-5 w-5 rounded bg-slate-900 border-slate-600 text-cyan-600 focus:ring-cyan-500 cursor-pointer flex-shrink-0"
                          aria-labelledby={`task-text-${task.id}`}
                        />
                        <div className="flex items-center gap-2 flex-grow min-w-0">
                            <span 
                                className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${PRIORITY_STYLES[task.priority]}`}
                                title={`Priority: ${task.priority}`}
                            ></span>
                            <div className="flex-grow min-w-0">
                                <p
                                id={`task-text-${task.id}`}
                                className={`text-sm truncate ${task.completed ? 'line-through text-slate-500' : 'text-slate-300'}`}
                                >
                                {task.text}
                                </p>
                                {task.dueDate && (
                                    <p className={`flex items-center gap-1.5 text-xs mt-0.5 ${
                                        !task.completed && isOverdue(task.dueDate)
                                            ? 'text-red-400 font-semibold'
                                            : 'text-slate-400'
                                    }`}>
                                        <CalendarIcon className="w-3 h-3" />
                                        {formatDate(task.dueDate)}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                            <button
                              onClick={() => handleStartEdit(task)}
                              className="text-slate-500 hover:text-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed"
                              aria-label={`Edit task: ${task.text}`}
                              disabled={!!editingTaskId}
                            >
                              <PencilIcon className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(task.id)}
                              className="text-slate-500 hover:text-red-400"
                              aria-label={`Delete task: ${task.text}`}
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                        </div>
                    </>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-center text-slate-500 pt-8">
            <p>No tasks yet.</p>
            <p className="text-xs">Add one above to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
};
