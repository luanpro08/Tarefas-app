import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Calendar, Clock, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface MiniCalendarProps {
    value: string;
    onChange: (value: string) => void;
    darkMode: boolean;
}

const MiniCalendar: React.FC<MiniCalendarProps> = ({ value, onChange, darkMode }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [currentMonth, setCurrentMonth] = useState(() => value ? new Date(value) : new Date());
    const [selectedHour, setSelectedHour] = useState('09');
    const [selectedMinute, setSelectedMinute] = useState('00');

    // Fechar ao pressionar ESC
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsOpen(false);
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, []);

    const selectedDate = value ? new Date(value) : null;

    const calendarDays = useMemo(() => {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startPadding = firstDay.getDay();
        const days: (Date | null)[] = [];

        for (let i = 0; i < startPadding; i++) days.push(null);
        for (let i = 1; i <= lastDay.getDate(); i++) days.push(new Date(year, month, i));

        return days;
    }, [currentMonth]);

    const handleDayClick = (date: Date) => {
        const dateStr = date.toISOString().slice(0, 10);
        onChange(`${dateStr}T${selectedHour}:${selectedMinute}`);
    };

    const weekDays = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
    const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(currentMonth);

    const displayText = selectedDate
        ? selectedDate.toLocaleDateString('pt-BR') + ' ' + selectedDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        : 'Selecionar data';

    const textColor = darkMode ? 'text-slate-200' : 'text-slate-800';
    const bgColor = darkMode ? 'bg-slate-800' : 'bg-white';
    const borderColor = darkMode ? 'border-slate-600' : 'border-slate-300';

    const calendarModal = (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={() => setIsOpen(false)} />

            {/* Modal */}
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`relative z-10 p-4 rounded-xl shadow-2xl border ${bgColor} ${borderColor} ${textColor}`}
                style={{ width: '300px' }}
            >
                {/* Header with Close Button */}
                <div className="flex items-center justify-between mb-4">
                    <button type="button" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))} className="p-2 rounded hover:bg-slate-100 dark:hover:bg-slate-700">
                        <ChevronLeft className="h-5 w-5" />
                    </button>
                    <span className="font-bold capitalize">{monthName}</span>
                    <div className="flex items-center gap-1">
                        <button type="button" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))} className="p-2 rounded hover:bg-slate-100 dark:hover:bg-slate-700">
                            <ChevronRight className="h-5 w-5" />
                        </button>
                        <button onClick={() => setIsOpen(false)} className="p-2 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-red-500">
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {/* Week Days */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                    {weekDays.map((day, i) => (
                        <div key={i} className="text-center text-xs font-bold opacity-60">{day}</div>
                    ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-1 mb-4">
                    {calendarDays.map((date, index) => {
                        if (!date) return <div key={index} className="h-8" />;

                        const isToday = date.toDateString() === new Date().toDateString();
                        const isSelected = selectedDate && date.toDateString() === selectedDate.toDateString();

                        return (
                            <button
                                key={index}
                                type="button"
                                onClick={() => handleDayClick(date)}
                                className={`h-8 w-8 text-sm rounded-full flex items-center justify-center transition-all ${isSelected ? 'bg-blue-500 text-white font-bold' :
                                    isToday ? 'bg-blue-100 text-blue-600 font-bold dark:bg-blue-900 dark:text-blue-300' :
                                        `${textColor} hover:bg-slate-100 dark:hover:bg-slate-700`
                                    }`}
                            >
                                {date.getDate()}
                            </button>
                        );
                    })}
                </div>

                {/* Time Selector */}
                <div className={`pt-4 border-t ${borderColor} flex items-center justify-center gap-3`}>
                    <Clock className="h-4 w-4 opacity-60" />
                    <select
                        value={selectedHour}
                        onChange={(e) => {
                            setSelectedHour(e.target.value);
                            if (selectedDate) {
                                const dateStr = selectedDate.toISOString().slice(0, 10);
                                onChange(`${dateStr}T${e.target.value}:${selectedMinute}`);
                            }
                        }}
                        className={`px-2 py-1 rounded border ${borderColor} ${bgColor} ${textColor}`}
                    >
                        {Array.from({ length: 24 }, (_, i) => (
                            <option key={i} value={i.toString().padStart(2, '0')}>{i.toString().padStart(2, '0')}</option>
                        ))}
                    </select>
                    <span className="text-xl font-bold">:</span>
                    <select
                        value={selectedMinute}
                        onChange={(e) => {
                            setSelectedMinute(e.target.value);
                            if (selectedDate) {
                                const dateStr = selectedDate.toISOString().slice(0, 10);
                                onChange(`${dateStr}T${selectedHour}:${e.target.value}`);
                            }
                        }}
                        className={`px-2 py-1 rounded border ${borderColor} ${bgColor} ${textColor}`}
                    >
                        {['00', '15', '30', '45'].map(min => (
                            <option key={min} value={min}>{min}</option>
                        ))}
                    </select>
                </div>

                {/* Confirm Button */}
                <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="w-full mt-4 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-lg"
                >
                    Confirmar
                </button>
            </motion.div>
        </div>
    );

    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center gap-2 px-3 py-1.5 text-xs rounded-lg border ${borderColor} ${bgColor} ${textColor}`}
            >
                <Calendar className="h-3 w-3" />
                <span className={!selectedDate ? 'opacity-50' : ''}>{displayText}</span>
            </button>

            {isOpen && createPortal(
                <AnimatePresence>
                    {calendarModal}
                </AnimatePresence>,
                document.body
            )}
        </>
    );
};

export default MiniCalendar;
