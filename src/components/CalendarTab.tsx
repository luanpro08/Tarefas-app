import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Copiado de App.tsx
interface Task {
    id: string;
    text: string;
    completed: boolean;
    category: string;
    priority?: 'high' | 'medium' | 'low';
    dueDate?: number;
    notified?: boolean;
}

interface AppSettings {
    darkMode: boolean;
}

interface CalendarTabProps {
    tasks: Task[];
    settings: AppSettings;
    onAddTask: (date: Date) => void;
}

const CalendarTab: React.FC<CalendarTabProps> = ({ tasks, settings, onAddTask }) => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);

    // Navegação
    const prevMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };

    const nextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };

    const goToToday = () => {
        setCurrentDate(new Date());
        setSelectedDate(new Date());
    };

    // Dados do calendário
    const calendarData = useMemo(() => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);

        // Dias do mês anterior
        const startPadding = firstDay.getDay();
        const prevMonthLastDay = new Date(year, month, 0).getDate();

        const days = [];

        // Preencher dias anteriores
        for (let i = startPadding - 1; i >= 0; i--) {
            days.push({
                date: new Date(year, month - 1, prevMonthLastDay - i),
                isCurrentMonth: false
            });
        }

        // Dias do mês atual
        for (let i = 1; i <= lastDay.getDate(); i++) {
            days.push({
                date: new Date(year, month, i),
                isCurrentMonth: true
            });
        }

        // Dias do próximo mês
        const endPadding = 42 - days.length;
        for (let i = 1; i <= endPadding; i++) {
            days.push({
                date: new Date(year, month + 1, i),
                isCurrentMonth: false
            });
        }

        return days;
    }, [currentDate]);

    // Tarefas por data
    const getTasksForDate = (date: Date) => {
        return tasks.filter(task => {
            if (!task.dueDate) return false;
            const taskDate = new Date(task.dueDate);
            return (
                taskDate.getDate() === date.getDate() &&
                taskDate.getMonth() === date.getMonth() &&
                taskDate.getFullYear() === date.getFullYear()
            );
        });
    };

    const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(currentDate);

    const handleDateClick = (date: Date) => {
        setSelectedDate(date);
    };

    return (
        <div className={`h-full flex flex-col ${settings.darkMode ? 'text-slate-100' : 'text-slate-900'}`}>

            {/* Header do Calendário */}
            <div className="flex items-center justify-between p-6 pb-2">
                <h2 className="text-2xl font-bold capitalize flex items-center gap-2">
                    <CalendarIcon className="h-6 w-6" />
                    {monthName}
                </h2>
                <div className="flex gap-2">
                    <button onClick={goToToday} className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition-colors ${settings.darkMode
                        ? 'border-slate-600 bg-slate-700 hover:bg-slate-600 text-white'
                        : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700'
                        }`}>
                        Hoje
                    </button>
                    <div className={`flex rounded-lg border overflow-hidden ${settings.darkMode ? 'border-slate-600' : 'border-slate-300'}`}>
                        <button onClick={prevMonth} className={`p-1.5 transition-colors ${settings.darkMode ? 'hover:bg-slate-600 bg-slate-700 text-white' : 'hover:bg-slate-100 bg-white text-slate-700'
                            }`}>
                            <ChevronLeft className="h-5 w-5" />
                        </button>
                        <div className={`w-[1px] ${settings.darkMode ? 'bg-slate-600' : 'bg-slate-300'}`} />
                        <button onClick={nextMonth} className={`p-1.5 transition-colors ${settings.darkMode ? 'hover:bg-slate-600 bg-slate-700 text-white' : 'hover:bg-slate-100 bg-white text-slate-700'
                            }`}>
                            <ChevronRight className="h-5 w-5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Dias da Semana */}
            <div className="grid grid-cols-7 px-6 py-2">
                {weekDays.map(day => (
                    <div key={day} className={`text-center text-xs font-bold uppercase tracking-wider ${settings.darkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}>
                        {day}
                    </div>
                ))}
            </div>

            {/* Grid de Dias */}
            <div className="flex-1 px-6 pb-6 overflow-y-auto">
                <div className="grid grid-cols-7 gap-2 auto-rows-fr h-full min-h-[400px]">
                    {calendarData.map((dayInfo, index) => {
                        const dayTasks = getTasksForDate(dayInfo.date);
                        const isToday = dayInfo.date.toDateString() === new Date().toDateString();
                        const isSelected = selectedDate?.toDateString() === dayInfo.date.toDateString();

                        // Estilos dinâmicos para melhor contraste
                        let bgClass = '';
                        let borderClass = 'border-transparent';
                        let textClass = '';
                        let opacityClass = 'opacity-100';

                        if (!dayInfo.isCurrentMonth) {
                            opacityClass = 'opacity-40';
                            bgClass = settings.darkMode ? 'bg-slate-800' : 'bg-slate-100';
                            textClass = settings.darkMode ? 'text-slate-500' : 'text-slate-400';
                        } else {
                            bgClass = settings.darkMode ? 'bg-slate-800' : 'bg-white';
                            borderClass = settings.darkMode ? 'border-slate-700 hover:border-slate-500' : 'border-slate-200 hover:border-slate-300';
                            textClass = settings.darkMode ? 'text-slate-200' : 'text-slate-700';
                        }

                        if (isToday) {
                            bgClass = settings.darkMode ? 'bg-slate-700' : 'bg-blue-50';
                            borderClass = 'border-blue-500/50';
                        }

                        if (isSelected) {
                            borderClass = 'border-blue-500 ring-2 ring-blue-500 ring-opacity-50 z-10';
                        }

                        return (
                            <motion.button
                                key={index}
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => handleDateClick(dayInfo.date)}
                                onDoubleClick={() => onAddTask(dayInfo.date)}
                                className={`relative p-2 rounded-xl border flex flex-col items-start justify-start transition-all ${bgClass} ${borderClass} ${textClass} ${opacityClass}`}
                                title="Clique duplo para criar tarefa"
                            >
                                <span className={`text-sm font-medium h-7 w-7 flex items-center justify-center rounded-full mb-1 ${isToday
                                    ? 'bg-blue-600 text-white shadow-sm'
                                    : ''
                                    }`}>
                                    {dayInfo.date.getDate()}
                                </span>

                                {/* Indicadores de Tarefa */}
                                <div className="flex flex-wrap gap-1 w-full content-start mt-1">
                                    {dayTasks.slice(0, 4).map(task => (
                                        <div
                                            key={task.id}
                                            className={`h-1.5 flex-1 rounded-full min-w-[6px] max-w-[20px] shadow-sm ${task.completed
                                                ? settings.darkMode ? 'bg-slate-600' : 'bg-slate-300'
                                                : task.priority === 'high' ? 'bg-red-500'
                                                    : task.priority === 'medium' ? 'bg-orange-500'
                                                        : 'bg-blue-500'
                                                }`}
                                            title={task.text}
                                        />
                                    ))}
                                    {dayTasks.length > 4 && (
                                        <span className="text-[10px] leading-3 opacity-50 font-bold">+</span>
                                    )}
                                </div>
                            </motion.button>
                        );
                    })}
                </div>
            </div>

            {/* Detalhes do Dia Selecionado */}
            <AnimatePresence>
                {selectedDate && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className={`px-6 pb-4 border-t shadow-inner ${settings.darkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}
                    >
                        <div className="pt-4 flex items-center justify-between">
                            <h3 className="font-bold text-sm">
                                {selectedDate.toLocaleDateString('pt-BR', { dateStyle: 'full' })}
                            </h3>
                            <button
                                onClick={() => onAddTask(selectedDate)}
                                className="px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold rounded-lg transition-colors shadow-sm"
                            >
                                + Adicionar Tarefa
                            </button>
                        </div>
                        <div className="mt-3 space-y-1 max-h-32 overflow-y-auto">
                            {getTasksForDate(selectedDate).length === 0 ? (
                                <div className="text-center py-2 opacity-60 text-xs">
                                    Nenhuma tarefa para este dia.
                                </div>
                            ) : (
                                getTasksForDate(selectedDate).map(task => (
                                    <div key={task.id} className={`flex items-center gap-3 p-2 rounded-lg border ${settings.darkMode ? 'bg-slate-700/50 border-slate-600' : 'bg-white border-slate-200'
                                        }`}>
                                        <div className={`w-2 h-2 rounded-full ${task.completed
                                            ? settings.darkMode ? 'bg-slate-500' : 'bg-slate-400'
                                            : task.priority === 'high' ? 'bg-red-500'
                                                : task.priority === 'medium' ? 'bg-orange-500'
                                                    : 'bg-blue-500'
                                            }`} />
                                        <span className={`text-sm ${task.completed ? 'opacity-50 line-through' : ''}`}>{task.text}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CalendarTab;
