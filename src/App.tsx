/**
 * ============================================
 * APLICATIVO DE TAREFAS DESKTOP - VERSÃO COMPLETA
 * ============================================
 * 
 * Funcionalidades Implementadas:
 * ✅ Modo Claro/Escuro com toggle
 * ✅ Sistema de Categorias (tags coloridas)
 * ✅ Sistema de Prioridades (Alta/Média/Baixa)
 * ✅ Controle de Opacidade (slider)
 * ✅ Always on Top (toggle)
 * ✅ Notificações com agendamento
 * ✅ Backup/Restore (exportar/importar JSON)
 * ✅ Persistência completa
 * ✅ Integração Electron
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Trash2, Edit2, Check, X, CheckCircle2,
  Moon, Sun, Settings, Download, Upload, Bell,
  Pin, PinOff, Sliders, Tag, AlertCircle,
  Save, CheckSquare, Calendar, Minus, Timer
} from 'lucide-react';
import CalendarTab from './components/CalendarTab';
import TimerTab from './components/TimerTab';
import MiniCalendar from './components/MiniCalendar';
import logoL from './assets/logo-l.png';

// Declaração de tipo para electronAPI
declare global {
  interface Window {
    electronAPI?: {
      isElectron: boolean;
      minimizeWindow: () => void;
      closeWindow: () => void;
      setAlwaysOnTop: (value: boolean) => void;
      toggleAlwaysOnTop: (value: boolean) => void;
      setOpacity: (value: number) => void;
      getSystemTheme: () => Promise<string>;
      onThemeChange: (callback: (theme: string) => void) => void;
      showNotification: (title: string, body: string) => void;
    };
  }
}

// ============================================
// INTERFACES E TIPOS
// ============================================

type Priority = 'high' | 'medium' | 'low';
type Category = 'work' | 'personal' | 'urgent' | 'shopping' | 'health' | 'other';

interface CustomTag {
  id: string;
  name: string;
  color: string;
  value: string;
  isDefault: boolean;
}

interface Task {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
  category?: Category | string; // Agora aceita tags customizadas
  priority?: Priority;
  dueDate?: number;
  notified?: boolean;
}

interface AppSettings {
  darkMode: boolean;
  alwaysOnTop: boolean;
  opacity: number;
  notificationsEnabled: boolean;
}

// ============================================
// CONSTANTES
// ============================================

const STORAGE_KEY = 'minimalist-tasks';
const SETTINGS_KEY = 'app-settings';
const CUSTOM_TAGS_KEY = 'custom-tags';

const DEFAULT_CATEGORIES: CustomTag[] = [
  { id: '1', value: 'work', name: 'Trabalho', color: 'bg-neutral-700', isDefault: true },
  { id: '2', value: 'personal', name: 'Pessoal', color: 'bg-red-800', isDefault: true },
  { id: '3', value: 'urgent', name: 'Urgente', color: 'bg-red-600', isDefault: true },
  { id: '4', value: 'shopping', name: 'Compras', color: 'bg-neutral-600', isDefault: true },
  { id: '5', value: 'health', name: 'Saúde', color: 'bg-red-700', isDefault: true },
  { id: '6', value: 'other', name: 'Outros', color: 'bg-neutral-800', isDefault: true }
];

const PRIORITIES: { value: Priority; label: string; color: string; icon: string }[] = [
  { value: 'high', label: 'Alta', color: 'text-red-500 dark:text-red-400', icon: '🔴' },
  { value: 'medium', label: 'Média', color: 'text-orange-500 dark:text-orange-400', icon: '🟠' },
  { value: 'low', label: 'Baixa', color: 'text-neutral-500 dark:text-neutral-400', icon: '⚪' }
];

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

const App: React.FC = () => {
  // ============================================
  // ESTADO
  // ============================================

  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTaskText, setNewTaskText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editCategory, setEditCategory] = useState<string>('other');
  const [editPriority, setEditPriority] = useState<Priority>('medium');
  const [editDueDate, setEditDueDate] = useState('');

  // ConfiguraÃ§Ãµes
  const [settings, setSettings] = useState<AppSettings>({
    darkMode: false,
    alwaysOnTop: true,
    opacity: 0.95,
    notificationsEnabled: true
  });

  // UI State
  const [activeTab, setActiveTab] = useState<'tasks' | 'calendar' | 'timer'>('tasks');
  const [showSettings, setShowSettings] = useState(false);
  const [showTagManager, setShowTagManager] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | 'all'>('all');
  const [selectedPriority] = useState<Priority | undefined>();
  const [newTaskCategory, setNewTaskCategory] = useState<string>('other');
  const [newTaskPriority, setNewTaskPriority] = useState<Priority>('medium');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');

  // Custom Tags
  const [customTags, setCustomTags] = useState<CustomTag[]>(DEFAULT_CATEGORIES);
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('bg-neutral-700');

  const isInitialMount = React.useRef(true);
  const isElectron = typeof window !== 'undefined' && window.electronAPI?.isElectron;

  // ============================================
  // PERSISTÊNCIA
  // ============================================

  // Carregar dados
  useEffect(() => {
    try {
      const savedTasks = localStorage.getItem(STORAGE_KEY);
      const savedSettings = localStorage.getItem(SETTINGS_KEY);

      if (savedTasks) setTasks(JSON.parse(savedTasks));
      if (savedSettings) {
        const loadedSettings = JSON.parse(savedSettings);
        setSettings(loadedSettings);

        // Aplicar configuraÃ§Ãµes do Electron
        if (isElectron && window.electronAPI) {
          window.electronAPI.toggleAlwaysOnTop(loadedSettings.alwaysOnTop);
          window.electronAPI.setOpacity(loadedSettings.opacity);
        }
      }

      // Detectar tema do sistema
      if (isElectron && window.electronAPI) {
        window.electronAPI.getSystemTheme().then(theme => {
          if (!savedSettings) {
            setSettings(prev => ({ ...prev, darkMode: theme === 'dark' }));
          }
        });
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    }
  }, [isElectron]);

  // Salvar tarefas
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
      console.error('Erro ao salvar tarefas:', error);
    }
  }, [tasks]);

  // Salvar configuraÃ§Ãµes
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (error) {
      console.error('Erro ao salvar configuraÃ§Ãµes:', error);
    }
  }, [settings]);

  // Salvar tags customizadas
  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_TAGS_KEY, JSON.stringify(customTags));
    } catch (error) {
      console.error('Erro ao salvar tags:', error);
    }
  }, [customTags]);

  // Carregar tags customizadas
  useEffect(() => {
    try {
      const savedTags = localStorage.getItem(CUSTOM_TAGS_KEY);
      if (savedTags) {
        setCustomTags(JSON.parse(savedTags));
      }
    } catch (error) {
      console.error('Erro ao carregar tags:', error);
    }
  }, []);

  // ============================================
  // NOTIFICAÇÕES
  // ============================================

  useEffect(() => {
    if (!settings.notificationsEnabled) return;

    const checkNotifications = setInterval(() => {
      const now = Date.now();

      tasks.forEach(task => {
        if (task.dueDate && !task.completed && !task.notified && task.dueDate <= now) {
          // Marcar como notificado
          setTasks(prev => prev.map(t =>
            t.id === task.id ? { ...t, notified: true } : t
          ));

          // Enviar notificaÃ§Ã£o
          if (isElectron && window.electronAPI) {
            window.electronAPI.showNotification(
              'â° Lembrete de Tarefa',
              `${task.text} ${task.priority === 'high' ? 'ðŸ”´' : ''}`
            );
          } else if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('â° Lembrete de Tarefa', {
              body: task.text,
              icon: '/icon.png'
            });
          }
        }
      });
    }, 10000); // Verifica a cada 10 segundos

    return () => clearInterval(checkNotifications);
  }, [tasks, settings.notificationsEnabled, isElectron]);

  // Solicitar permissÃ£o para notificaÃ§Ãµes (web)
  useEffect(() => {
    if (!isElectron && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [isElectron]);

  // ============================================
  // FUNÇÕES DE GERENCIAMENTO
  // ============================================

  /* const addTaskFromCalendar = useCallback((date: Date) => {
    const newTask: Task = {
      id: Date.now().toString(),
      text: '', // Start empty to force user to type
      completed: false,
      createdAt: Date.now(),
      category: 'other',
      priority: 'medium',
      dueDate: date.getTime(),
      notified: false
    };

    setTasks(prev => [...prev, newTask]);

    // Switch tab and start editing immediately
    setActiveTab('tasks');
    // Small timeout to ensure render
    setTimeout(() => {
      startEditing(newTask);
    }, 50);
  }, [startEditing]); */

  const addTask = useCallback(() => {
    const trimmedText = newTaskText.trim();
    if (!trimmedText) return;

    const newTask: Task = {
      id: Date.now().toString(),
      text: trimmedText,
      completed: false,
      createdAt: Date.now(),
      category: newTaskCategory,
      priority: newTaskPriority,
      dueDate: newTaskDueDate ? new Date(newTaskDueDate).getTime() : undefined,
      notified: false
    };

    setTasks(prev => [...prev, newTask]);
    setNewTaskText('');
    setNewTaskDueDate('');
  }, [newTaskText, newTaskCategory, newTaskPriority, newTaskDueDate]);

  const deleteTask = useCallback((id: string) => {
    setTasks(prev => prev.filter(task => task.id !== id));
  }, []);

  const toggleTask = useCallback((id: string) => {
    setTasks(prev => prev.map(task =>
      task.id === id ? { ...task, completed: !task.completed } : task
    ));
  }, []);

  const startEditing = useCallback((task: Task) => {
    setEditingId(task.id);
    setEditText(task.text);
    setEditCategory(task.category as string || 'other');
    setEditPriority(task.priority || 'medium');
    setEditDueDate(task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : '');
  }, []);

  const saveEdit = useCallback(() => {
    const trimmedText = editText.trim();
    if (!trimmedText || !editingId) return;

    setTasks(prev => prev.map(task =>
      task.id === editingId ? {
        ...task,
        text: trimmedText,
        category: editCategory,
        priority: editPriority,
        dueDate: editDueDate ? new Date(editDueDate).getTime() : undefined,
        notified: false // Reset notification if date changed
      } : task
    ));

    setEditingId(null);
    setEditText('');
    setEditCategory('other');
    setEditPriority('medium');
    setEditDueDate('');
  }, [editText, editingId, editCategory, editPriority, editDueDate]);

  const cancelEdit = useCallback(() => {
    setEditingId(null);
    setEditText('');
    setEditCategory('other');
    setEditPriority('medium');
    setEditDueDate('');
  }, []);

  const addTaskFromCalendar = useCallback((date: Date) => {
    const newTask: Task = {
      id: Date.now().toString(),
      text: '', // Start empty to force user to type
      completed: false,
      createdAt: Date.now(),
      category: 'other',
      priority: 'medium',
      dueDate: date.getTime(),
      notified: false
    };

    setTasks(prev => [...prev, newTask]);

    // Switch tab and start editing immediately
    setActiveTab('tasks');
    // Small timeout to ensure render
    setTimeout(() => {
      startEditing(newTask);
    }, 50);
  }, [startEditing]);

  // ============================================
  // CONFIGURAÇÕES
  // ============================================

  const toggleDarkMode = useCallback(() => {
    setSettings(prev => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const toggleAlwaysOnTop = useCallback(async () => {
    const newValue = !settings.alwaysOnTop;
    setSettings(prev => ({ ...prev, alwaysOnTop: newValue }));

    if (isElectron && window.electronAPI) {
      await window.electronAPI.toggleAlwaysOnTop(newValue);
    }
  }, [settings.alwaysOnTop, isElectron]);

  const handleOpacityChange = useCallback(async (value: number) => {
    setSettings(prev => ({ ...prev, opacity: value }));

    if (isElectron && window.electronAPI) {
      await window.electronAPI.setOpacity(value);
    }
  }, [isElectron]);

  const toggleNotifications = useCallback(() => {
    setSettings(prev => ({ ...prev, notificationsEnabled: !prev.notificationsEnabled }));
  }, []);

  // ============================================
  // GERENCIAMENTO DE TAGS
  // ============================================

  const addTag = useCallback(() => {
    const trimmedName = newTagName.trim();
    if (!trimmedName) return;

    const newTag: CustomTag = {
      id: Date.now().toString(),
      value: trimmedName.toLowerCase().replace(/\s+/g, '-'),
      name: trimmedName,
      color: newTagColor,
      isDefault: false
    };

    setCustomTags(prev => [...prev, newTag]);
    setNewTagName('');
    setNewTagColor('bg-neutral-700');
  }, [newTagName, newTagColor]);

  const editTag = useCallback((id: string, name: string, color: string) => {
    setCustomTags(prev => prev.map(tag =>
      tag.id === id ? { ...tag, name, color } : tag
    ));
    setEditingTagId(null);
  }, []);

  const deleteTag = useCallback((id: string) => {
    setCustomTags(prev => prev.filter(tag => tag.id !== id));
  }, []);

  const startEditingTag = useCallback((tag: CustomTag) => {
    setEditingTagId(tag.id);
    setNewTagName(tag.name);
    setNewTagColor(tag.color);
  }, []);

  // ============================================
  // BACKUP/RESTORE
  // ============================================

  const exportData = useCallback(() => {
    const data = {
      tasks,
      settings,
      exportDate: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `minhas-tarefas-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [tasks, settings]);

  const importData = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (data.tasks) setTasks(data.tasks);
        if (data.settings) setSettings(data.settings);
        alert('Dados importados com sucesso!');
      } catch (error) {
        alert('Erro ao importar dados. Verifique o arquivo.');
      }
    };
    reader.readAsText(file);
  }, []);

  // ============================================
  // FILTROS
  // ============================================

  const filteredTasks = tasks.filter(task => {
    if (selectedCategory !== 'all' && task.category !== selectedCategory) return false;
    if (selectedPriority && task.priority !== selectedPriority) return false;
    return true;
  });

  // ============================================
  // ESTATÃSTICAS
  // ============================================

  const completedCount = filteredTasks.filter(t => t.completed).length;
  const totalCount = filteredTasks.length;
  const hasActiveTasks = totalCount > 0;

  // ============================================
  // HANDLERS
  // ============================================

  const handleKeyPress = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      action();
    }
  };

  // ============================================
  // RENDERIZAÇÃO
  // ============================================

  const darkModeClass = settings.darkMode ? 'dark' : '';

  return (
    <div className={`${darkModeClass} bg-transparent`}>
      <style>{`
        /* ForÃ§ar transparÃªncia total nos containers externos para eliminar bordas de canto */
        html, body, #root {
          background: transparent !important;
          margin: 0;
          padding: 0;
          overflow: hidden;
        }

        /* Esconder apenas scrollbar VERTICAL - Chrome, Safari, Edge */
        .hide-scrollbar::-webkit-scrollbar {
          width: 0px !important;
        }
        
        .hide-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        
        /* Firefox - esconder apenas vertical */
        .hide-scrollbar {
          scrollbar-width: none !important;
        }
        
        /* Manter scroll horizontal visÃ­vel em outros elementos */
        div:not(.hide-scrollbar)::-webkit-scrollbar {
          height: 6px;
        }
        
        div:not(.hide-scrollbar)::-webkit-scrollbar-thumb {
          background: ${settings.darkMode ? '#475569' : '#cbd5e1'};
          border-radius: 10px;
        }
        
        div:not(.hide-scrollbar)::-webkit-scrollbar-thumb:hover {
          background: ${settings.darkMode ? '#64748b' : '#94a3b8'};
        }
      `}</style>
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className={`flex flex-col h-screen w-full overflow-hidden transition-colors duration-300 ${settings.darkMode ? 'bg-slate-900' : 'bg-white'
          }`}
      >

        {/* ============================================ */}
        {/* CABEÇALHO */}
        {/* ============================================ */}
        <div className={`px-6 py-5 ${settings.darkMode
          ? 'bg-gradient-to-r from-black via-neutral-900 to-black'
          : 'bg-gradient-to-r from-neutral-900 via-red-900 to-neutral-900'
          }`} style={{ WebkitAppRegion: 'drag' } as any}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src={logoL} alt="TarefasL" className="h-5 w-5 object-contain" />
              <div>
                <h1 className="text-lg font-semibold text-white tracking-tight">
                  Tarefas
                </h1>
              </div>
            </div>

            {/* Controles do Header */}
            <div className="flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' } as any}>
              {/* Always on Top */}
              {isElectron && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={toggleAlwaysOnTop}
                  className={`p-2 rounded-lg transition-colors ${settings.alwaysOnTop
                    ? 'bg-white/30 text-white'
                    : 'bg-white/10 text-white/60'
                    }`}
                  title={settings.alwaysOnTop ? 'Desativar Always on Top' : 'Ativar Always on Top'}
                >
                  {settings.alwaysOnTop ? <Pin className="h-4 w-4" /> : <PinOff className="h-4 w-4" />}
                </motion.button>
              )}

              {/* Dark Mode Toggle */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleDarkMode}
                className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
                title={settings.darkMode ? 'Modo Claro' : 'Modo Escuro'}
              >
                {settings.darkMode ? <Sun className="h-4 w-4 text-white" /> : <Moon className="h-4 w-4 text-white" />}
              </motion.button>


              {/* Settings */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowSettings(!showSettings)}
                className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
                title="ConfiguraÃ§Ãµes"
              >
                <Settings className="h-4 w-4 text-white" />
              </motion.button>

              {isElectron && (
                <>
                  <div className="w-[1px] h-4 bg-white/20 mx-1" />

                  <motion.button
                    whileHover={{ scale: 1.05, backgroundColor: 'rgba(255, 255, 255, 0.3)' }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => (window as any).electronAPI.minimizeWindow()}
                    className="p-2 bg-white/10 rounded-lg transition-colors"
                    title="Minimizar"
                  >
                    <Minus className="h-4 w-4 text-white" />
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.05, backgroundColor: 'rgba(239, 68, 68, 0.8)' }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => (window as any).electronAPI.closeWindow()}
                    className="p-2 bg-white/10 rounded-lg transition-colors"
                    title="Fechar"
                  >
                    <X className="h-4 w-4 text-white" />
                  </motion.button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ============================================ */}
        {/* BARRA DE NAVEGAÇÃO POR ABAS */}
        {/* ============================================ */}
        <div className={`flex border-b ${settings.darkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50/50 border-slate-200'}`}>
          <button
            onClick={() => setActiveTab('tasks')}
            className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 font-medium transition-all ${activeTab === 'tasks'
              ? settings.darkMode ? 'bg-slate-700 text-white border-b-2 border-blue-500' : 'bg-white text-slate-900 border-b-2 border-blue-600'
              : settings.darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
          >
            <CheckSquare className="h-4 w-4" />
            <span>Tarefas</span>
          </button>
          <button
            onClick={() => setActiveTab('calendar')}
            className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 font-medium transition-all ${activeTab === 'calendar'
              ? settings.darkMode ? 'bg-slate-700 text-white border-b-2 border-blue-500' : 'bg-white text-slate-900 border-b-2 border-blue-600'
              : settings.darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
          >
            <Calendar className="h-4 w-4" />
            <span>Calendário</span>
          </button>
          <button
            onClick={() => setActiveTab('timer')}
            className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 font-medium transition-all ${activeTab === 'timer'
              ? settings.darkMode ? 'bg-slate-700 text-white border-b-2 border-blue-500' : 'bg-white text-slate-900 border-b-2 border-blue-600'
              : settings.darkMode ? 'text-slate-300 hover:text-white hover:bg-slate-700/50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
          >
            <Timer className="h-4 w-4" />
            <span>Foco</span>
          </button>
        </div>

        {/* ============================================ */}
        {/* PAINEL DE CONFIGURAÇÕES */}
        {/* ============================================ */}
        <AnimatePresence>
          {showSettings && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className={`border-b overflow-y-auto max-h-80 ${settings.darkMode ? 'border-slate-700/50 bg-slate-800/50' : 'border-slate-200/50 bg-slate-50/50'
                }`}
            >
              <div className="p-5 space-y-4">
                {/* Opacidade */}
                {isElectron && (
                  <div>
                    <label className={`text-xs font-medium mb-2 flex items-center gap-2 ${settings.darkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}>
                      <Sliders className="h-3.5 w-3.5" />
                      Opacidade: {Math.round(settings.opacity * 100)}%
                    </label>
                    <input
                      type="range"
                      min="0.5"
                      max="1"
                      step="0.05"
                      value={settings.opacity}
                      onChange={(e) => handleOpacityChange(parseFloat(e.target.value))}
                      className="w-full h-2 bg-slate-300 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                )}

                {/* NotificaÃ§Ãµes */}
                <div className="flex items-center justify-between">
                  <label className={`text-xs font-medium flex items-center gap-2 ${settings.darkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}>
                    <Bell className="h-3.5 w-3.5" />
                    Notificações
                  </label>
                  <button
                    onClick={toggleNotifications}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.notificationsEnabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`} />
                  </button>
                </div>

                {/* Backup/Restore */}
                <div className="flex gap-2">
                  <button
                    onClick={exportData}
                    className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${settings.darkMode
                      ? 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                      : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                      }`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Exportar
                  </button>
                  <label className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${settings.darkMode
                    ? 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                    : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                    }`}>
                    <Upload className="h-3.5 w-3.5" />
                    Importar
                    <input
                      type="file"
                      accept=".json"
                      onChange={importData}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Gerenciar Tags */}
                <button
                  onClick={() => setShowTagManager(true)}
                  className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${settings.darkMode
                    ? 'bg-red-900/50 hover:bg-red-800/50 text-red-200'
                    : 'bg-red-100 hover:bg-red-200 text-red-700'
                    }`}
                >
                  <Tag className="h-3.5 w-3.5" />
                  Gerenciar Tags
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ============================================ */}
        {/* MODAL GERENCIADOR DE TAGS */}
        {/* ============================================ */}
        <AnimatePresence>
          {showTagManager && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={() => setShowTagManager(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-md rounded-2xl shadow-2xl ${settings.darkMode ? 'bg-slate-800' : 'bg-white'
                  }`}
              >
                {/* Header */}
                <div className={`p-4 border-b flex items-center justify-between ${settings.darkMode ? 'border-slate-700' : 'border-slate-200'
                  }`}>
                  <h3 className={`font-semibold ${settings.darkMode ? 'text-white' : 'text-slate-900'}`}>
                    Gerenciar Tags
                  </h3>
                  <button
                    onClick={() => setShowTagManager(false)}
                    className={`p-1 rounded-lg transition-colors ${settings.darkMode ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
                      }`}
                  >
                    <X className={`h-5 w-5 ${settings.darkMode ? 'text-slate-400' : 'text-slate-600'}`} />
                  </button>
                </div>

                {/* Content */}
                <div className="p-4 space-y-4 max-h-96 overflow-y-auto">
                  {/* Add New Tag Form */}
                  <div className={`p-3 rounded-lg ${settings.darkMode ? 'bg-slate-700/50' : 'bg-slate-50'}`}>
                    <label className={`text-xs font-medium mb-2 block ${settings.darkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}>
                      {editingTagId ? 'Editar Tag' : 'Nova Tag'}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newTagName}
                        onChange={(e) => setNewTagName(e.target.value)}
                        placeholder="Nome da tag..."
                        className={`flex-1 px-3 py-2 text-sm rounded-lg border ${settings.darkMode
                          ? 'bg-slate-800 border-slate-600 text-white'
                          : 'bg-white border-slate-300 text-slate-900'
                          } focus:outline-none focus:ring-2 focus:ring-red-500`}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            if (editingTagId) {
                              editTag(editingTagId, newTagName, newTagColor);
                            } else {
                              addTag();
                            }
                          }
                        }}
                      />
                      <select
                        value={newTagColor}
                        onChange={(e) => setNewTagColor(e.target.value)}
                        className={`px-3 py-2 text-sm rounded-lg border ${settings.darkMode
                          ? 'bg-slate-800 border-slate-600 text-white'
                          : 'bg-white border-slate-300 text-slate-900'
                          } focus:outline-none focus:ring-2 focus:ring-red-500`}
                      >
                        <option value="bg-neutral-700">Cinza Escuro</option>
                        <option value="bg-neutral-600">Cinza</option>
                        <option value="bg-neutral-800">Preto</option>
                        <option value="bg-red-600">Vermelho</option>
                        <option value="bg-red-700">Vermelho Escuro</option>
                        <option value="bg-red-800">Vermelho Intenso</option>
                        <option value="bg-red-900">BordÃ´</option>
                        <option value="bg-orange-600">Laranja</option>
                        <option value="bg-yellow-600">Amarelo</option>
                        <option value="bg-green-600">Verde</option>
                        <option value="bg-blue-600">Azul</option>
                        <option value="bg-purple-600">Roxo</option>
                        <option value="bg-pink-600">Rosa</option>
                      </select>
                      <button
                        onClick={() => {
                          if (editingTagId) {
                            editTag(editingTagId, newTagName, newTagColor);
                          } else {
                            addTag();
                          }
                        }}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors"
                      >
                        {editingTagId ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Tags List */}
                  <div className="space-y-2">
                    <label className={`text-xs font-medium ${settings.darkMode ? 'text-slate-400' : 'text-slate-600'
                      }`}>
                      Tags Existentes
                    </label>
                    {customTags.map((tag) => (
                      <div
                        key={tag.id}
                        className={`flex items-center gap-2 p-2 rounded-lg ${settings.darkMode ? 'bg-slate-700/30' : 'bg-slate-50'
                          }`}
                      >
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium text-white ${tag.color}`}>
                          {tag.name}
                        </span>
                        <div className="flex-1" />
                        {!tag.isDefault && (
                          <>
                            <button
                              onClick={() => startEditingTag(tag)}
                              className={`p-1.5 rounded-lg transition-colors ${settings.darkMode ? 'hover:bg-slate-600' : 'hover:bg-slate-200'
                                }`}
                              title="Editar"
                            >
                              <Edit2 className={`h-3.5 w-3.5 ${settings.darkMode ? 'text-slate-400' : 'text-slate-600'
                                }`} />
                            </button>
                            <button
                              onClick={() => deleteTag(tag.id)}
                              className={`p-1.5 rounded-lg transition-colors ${settings.darkMode ? 'hover:bg-red-900/30' : 'hover:bg-red-100'
                                }`}
                              title="Deletar"
                            >
                              <Trash2 className={`h-3.5 w-3.5 ${settings.darkMode ? 'text-red-400' : 'text-red-600'
                                }`} />
                            </button>
                          </>
                        )}
                        {tag.isDefault && (
                          <span className={`text-xs ${settings.darkMode ? 'text-slate-500' : 'text-slate-400'
                            }`}>
                            Padrão
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* CONTEÚDO DAS ABAS */}
        {activeTab === 'tasks' && (
          <>
            {/* ============================================ */}
            {/* FILTROS */}
            {/* ============================================ */}
            <div className={`p-4 border-b ${settings.darkMode ? 'border-slate-700/50 bg-slate-800/30' : 'border-slate-200/50 bg-slate-50/30'
              }`}>
              <div className="flex gap-2 overflow-x-auto pb-2">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${selectedCategory === 'all'
                    ? 'bg-slate-700 text-white'
                    : settings.darkMode
                      ? 'bg-slate-700/50 text-slate-300 hover:bg-slate-700/70'
                      : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                >
                  Todas
                </button>
                {customTags.map(cat => (
                  <button
                    key={cat.value}
                    onClick={() => setSelectedCategory(cat.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${selectedCategory === cat.value
                      ? `${cat.color} text-white`
                      : settings.darkMode
                        ? 'bg-slate-700/50 text-slate-300 hover:bg-slate-700/70'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* ============================================ */}
            {/* NOVA TAREFA */}
            {/* ============================================ */}
            <div className={`p-5 border-b ${settings.darkMode ? 'border-slate-700/50 bg-slate-800/30' : 'border-slate-200/50 bg-slate-50/30'
              }`}>
              <div className="space-y-3">
                {/* Input de texto */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newTaskText}
                    onChange={(e) => setNewTaskText(e.target.value)}
                    onKeyPress={(e) => handleKeyPress(e, addTask)}
                    placeholder="Nova tarefa..."
                    className={`flex-1 px-4 py-2.5 text-sm rounded-xl border transition-all shadow-sm ${settings.darkMode
                      ? 'border-slate-600/50 bg-slate-700/50 text-slate-200 placeholder:text-slate-500 focus:ring-slate-500'
                      : 'border-slate-300/50 bg-white/90 text-slate-700 placeholder:text-slate-400 focus:ring-slate-400'
                      } focus:outline-none focus:ring-2 focus:border-transparent`}
                  />
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={addTask}
                    className="px-5 py-2.5 bg-slate-700 hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-700 text-white rounded-xl shadow-md hover:shadow-lg transition-all flex items-center gap-2 text-sm font-medium"
                  >
                    <Plus className="h-4 w-4" />
                    <span className="hidden sm:inline">Adicionar</span>
                  </motion.button>
                </div>

                {/* Categoria, Prioridade e Data */}
                <div className="flex gap-2 flex-wrap">
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value as Category)}
                    className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${settings.darkMode
                      ? 'border-slate-600 bg-slate-700 text-slate-200'
                      : 'border-slate-300 bg-white text-slate-700'
                      } focus:outline-none focus:ring-2 focus:ring-slate-400`}
                  >
                    {customTags.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.name}</option>
                    ))}
                  </select>

                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as Priority)}
                    className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${settings.darkMode
                      ? 'border-slate-600 bg-slate-700 text-slate-200'
                      : 'border-slate-300 bg-white text-slate-700'
                      } focus:outline-none focus:ring-2 focus:ring-slate-400`}
                  >
                    {PRIORITIES.map(pri => (
                      <option key={pri.value} value={pri.value}>{pri.icon} {pri.label}</option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1">
                    <input
                      type="datetime-local"
                      value={newTaskDueDate}
                      onChange={(e) => setNewTaskDueDate(e.target.value)}
                      className={`px-2 py-1.5 text-xs rounded-lg border transition-colors w-[140px] ${settings.darkMode
                        ? 'border-slate-600 bg-slate-700 text-slate-200'
                        : 'border-slate-300 bg-white text-slate-700'
                        } focus:outline-none focus:ring-2 focus:ring-slate-400`}
                    />
                    <MiniCalendar
                      value={newTaskDueDate}
                      onChange={setNewTaskDueDate}
                      darkMode={settings.darkMode}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* ============================================ */}
            {/* LISTA DE TAREFAS */}
            {/* ============================================ */}
            <div className="flex-1 p-5 overflow-y-auto custom-scrollbar min-h-0">
              <AnimatePresence mode="popLayout">
                {!hasActiveTasks ? (
                  <motion.div
                    key="empty-state"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="text-center py-12"
                  >
                    <div className={`inline-flex p-4 rounded-full mb-4 ${settings.darkMode ? 'bg-slate-700' : 'bg-slate-100'
                      }`}>
                      <CheckCircle2 className={`h-8 w-8 ${settings.darkMode ? 'text-slate-500' : 'text-slate-400'
                        }`} />
                    </div>
                    <p className={`text-sm font-medium ${settings.darkMode ? 'text-slate-400' : 'text-slate-500'
                      }`}>
                      Nenhuma tarefa ainda
                    </p>
                    <p className={`text-xs mt-1 ${settings.darkMode ? 'text-slate-500' : 'text-slate-400'
                      }`}>
                      Adicione uma tarefa para começar
                    </p>
                  </motion.div>
                ) : (
                  <div className="space-y-2">
                    {filteredTasks.map((task) => {
                      const category = customTags.find(c => c.value === task.category);
                      const priority = PRIORITIES.find(p => p.value === task.priority);
                      const isOverdue = task.dueDate && task.dueDate < Date.now() && !task.completed;

                      return (
                        <motion.div
                          key={task.id}
                          initial={{ opacity: 0, x: -20, scale: 0.95 }}
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          exit={{ opacity: 0, x: 20, scale: 0.95 }}
                          transition={{ duration: 0.2 }}
                          layout
                        >
                          {editingId === task.id ? (
                            // MODO DE EDIÇÃO
                            <div className={`flex gap-2 p-3 rounded-xl border shadow-sm ${settings.darkMode
                              ? 'bg-blue-900/30 border-blue-700/50'
                              : 'bg-blue-50/50 border-blue-200/50'
                              }`}>
                              <input
                                type="text"
                                value={editText}
                                onChange={(e) => setEditText(e.target.value)}
                                onKeyPress={(e) => handleKeyPress(e, saveEdit)}
                                className={`flex-1 px-3 py-1.5 text-sm rounded-lg border transition-colors ${settings.darkMode
                                  ? 'border-slate-600 bg-slate-700 text-slate-200'
                                  : 'border-slate-300 bg-white text-slate-700'
                                  } focus:outline-none focus:ring-2 focus:ring-blue-400`}
                                autoFocus
                              />
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={saveEdit}
                                className="p-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors shadow-sm"
                                title="Salvar"
                              >
                                <Check className="h-4 w-4" />
                              </motion.button>
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={cancelEdit}
                                className={`p-2 text-white rounded-lg transition-colors shadow-sm ${settings.darkMode ? 'bg-slate-600 hover:bg-slate-700' : 'bg-slate-400 hover:bg-slate-500'
                                  }`}
                                title="Cancelar"
                              >
                                <X className="h-4 w-4" />
                              </motion.button>
                            </div>
                          ) : (
                            // MODO DE VISUALIZAÇÃO
                            <div className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all group ${task.completed
                              ? settings.darkMode
                                ? 'bg-slate-800/50 border-slate-700/50'
                                : 'bg-slate-50/50 border-slate-200/50'
                              : settings.darkMode
                                ? 'bg-slate-800/60 border-slate-700/60 hover:bg-slate-700/70 hover:border-slate-600/60 hover:shadow-lg'
                                : 'bg-white/60 border-slate-200/60 hover:bg-white/90 hover:border-slate-300/60 hover:shadow-md'
                              } ${isOverdue ? 'ring-2 ring-red-500/50' : ''}`}>
                              {/* Checkbox */}
                              <motion.div
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                className="flex-shrink-0"
                              >
                                <input
                                  type="checkbox"
                                  checked={task.completed}
                                  onChange={() => toggleTask(task.id)}
                                  className={`h-5 w-5 rounded-md border-2 cursor-pointer transition-all ${settings.darkMode
                                    ? 'border-slate-500 text-slate-600 focus:ring-slate-500'
                                    : 'border-slate-300 text-slate-700 focus:ring-slate-400'
                                    } focus:ring-2 focus:ring-offset-0`}
                                />
                              </motion.div>

                              {/* ConteÃºdo */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  {/* Prioridade */}
                                  {priority && (
                                    <span className="text-xs">{priority.icon}</span>
                                  )}

                                  {/* Texto */}
                                  <span className={`text-sm leading-relaxed transition-all ${task.completed
                                    ? settings.darkMode ? 'line-through text-slate-500' : 'line-through text-slate-400'
                                    : settings.darkMode ? 'text-slate-200' : 'text-slate-700'
                                    }`}>
                                    {task.text}
                                  </span>
                                </div>

                                {/* Metadados */}
                                <div className="flex items-center gap-2 flex-wrap">
                                  {/* Categoria */}
                                  {category && (
                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${category.color} text-white`}>
                                      <Tag className="h-2.5 w-2.5" />
                                      {category.name}
                                    </span>
                                  )}

                                  {/* Data de vencimento */}
                                  {task.dueDate && (
                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${isOverdue
                                      ? 'bg-red-500/20 text-red-600 dark:text-red-400'
                                      : settings.darkMode
                                        ? 'bg-slate-700 text-slate-300'
                                        : 'bg-slate-200 text-slate-600'
                                      }`}>
                                      {isOverdue && <AlertCircle className="h-2.5 w-2.5" />}
                                      {new Date(task.dueDate).toLocaleString('pt-BR', {
                                        day: '2-digit',
                                        month: '2-digit',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Botões de ação */}
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={() => startEditing(task)}
                                  className="p-1.5 bg-blue-500/90 hover:bg-blue-600 text-white rounded-lg transition-colors shadow-sm"
                                  title="Editar"
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </motion.button>
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={() => deleteTask(task.id)}
                                  className="p-1.5 bg-red-500/90 hover:bg-red-600 text-white rounded-lg transition-colors shadow-sm"
                                  title="Excluir"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </motion.button>
                              </div>
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </AnimatePresence>
            </div>
          </>
        )}

        {activeTab === 'calendar' && (
          <CalendarTab
            tasks={tasks}
            settings={settings}
            onAddTask={addTaskFromCalendar}
          />
        )}

        {activeTab === 'timer' && (
          <TimerTab settings={settings} />
        )}

        {/* ============================================ */}
        {/* RODAPÃ‰ E ESTATÃSTICAS */}
        {/* ============================================ */}
        <div className={`px-6 py-4 border-t flex flex-col gap-2 ${settings.darkMode
          ? 'bg-slate-800/50 border-slate-700/50'
          : 'bg-slate-50/50 border-slate-200/50'
          }`}>
          <div className="flex items-center justify-between text-xs font-bold tracking-tight">
            <span className={settings.darkMode ? 'text-slate-400' : 'text-slate-500'}>
              {completedCount} DE {totalCount} CONCLUÍDAS
            </span>
            <div className="flex items-center gap-2">
              <Save className="h-3 w-3" />
              <span className="uppercase text-[10px]">
                {isElectron ? 'Salvo automaticamente' : 'Salvo no navegador'}
              </span>
            </div>
          </div>

          <div className="h-2 w-full rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%` }}
              transition={{ duration: 0.5 }}
              className="h-full bg-red-600 rounded-full"
            />
          </div>
        </div>
      </motion.div>
      {/* MODAL DE EDIÇÃO */}
      {
        editingId && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={cancelEdit}>
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} onClick={(e) => e.stopPropagation()} className={`w-full max-w-md mx-4 rounded-2xl shadow-2xl border p-6 ${settings.darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <h2 className={`text-xl font-bold mb-4 ${settings.darkMode ? 'text-slate-100' : 'text-slate-900'}`}>Editar Tarefa</h2>
              <div className="mb-4"><label className={`block text-sm font-medium mb-2 ${settings.darkMode ? 'text-slate-300' : 'text-slate-700'}`}>Descrição</label><input type="text" value={editText} onChange={(e) => setEditText(e.target.value)} className={`w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 ${settings.darkMode ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`} autoFocus /></div>
              <div className="mb-4"><label className={`block text-sm font-medium mb-2 ${settings.darkMode ? 'text-slate-300' : 'text-slate-700'}`}>Categoria</label><select value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className={`w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 ${settings.darkMode ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`}>{customTags.map(tag => (<option key={tag.id} value={tag.value}>{tag.name}</option>))}</select></div>
              <div className="mb-4"><label className={`block text-sm font-medium mb-2 ${settings.darkMode ? 'text-slate-300' : 'text-slate-700'}`}>Prioridade</label><div className="flex gap-2">{PRIORITIES.map(priority => (<button key={priority.value} onClick={() => setEditPriority(priority.value)} className={`flex-1 px-3 py-2 rounded-lg border transition-all ${editPriority === priority.value ? 'border-blue-500 bg-blue-500/20' : settings.darkMode ? 'border-slate-600 hover:border-slate-500' : 'border-slate-300 hover:border-slate-400'}`}><span className="text-lg">{priority.icon}</span><span className={`text-xs block ${priority.color}`}>{priority.label}</span></button>))}</div></div>
              <div className="mb-6"><label className={`block text-sm font-medium mb-2 ${settings.darkMode ? 'text-slate-300' : 'text-slate-700'}`}>Data e Hora</label><input type="datetime-local" value={editDueDate} onChange={(e) => setEditDueDate(e.target.value)} className={`w-full px-4 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 ${settings.darkMode ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'}`} /></div>
              <div className="flex gap-3"><button onClick={cancelEdit} className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${settings.darkMode ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'}`}>Cancelar</button><button onClick={saveEdit} className="flex-1 px-4 py-2 rounded-lg font-medium bg-blue-500 hover:bg-blue-600 text-white transition-colors">Salvar</button></div>
            </motion.div>
          </div>
        )
      }

      {/* Resize Grips for Frameless Window */}
      {isElectron && (
        <>
          <div className="resize-grip resize-grip-right" />
          <div className="resize-grip resize-grip-bottom" />
          <div className="resize-grip resize-grip-corner" />
        </>
      )}
    </div >
  );
};

export default App;

