import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Timer, Watch } from 'lucide-react';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';

interface AppSettings {
    darkMode: boolean;
    notificationsEnabled: boolean;
}

interface TimerTabProps {
    settings: AppSettings;
}

type TimerMode = 'pomodoro' | 'stopwatch';

const TimerTab: React.FC<TimerTabProps> = ({ settings }) => {
    const [mode, setMode] = useState<TimerMode>('pomodoro');
    const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes in seconds
    const [isActive, setIsActive] = useState(false);
    const [duration, setDuration] = useState(25 * 60); // Total duration for progress calculation
    const [stopwatchTime, setStopwatchTime] = useState(0);

    const timerRef = useRef<NodeJS.Timeout | null>(null);

    // Sound effect (optional, browser native beep or just silent notification)
    const playNotificationSound = () => {
        if (settings.notificationsEnabled) {
            // Simple beep using Web Audio API or just reliance on system notification
            // For now, we rely on the system notification triggered by App.tsx logic or here
            if ('Notification' in window && Notification.permission === 'granted') {
                new Notification('Tempo esgotado!', {
                    body: 'O ciclo de foco terminou.',
                    icon: '/icon.png'
                });
            }
        }
    };

    useEffect(() => {
        if (isActive) {
            timerRef.current = setInterval(() => {
                if (mode === 'pomodoro') {
                    setTimeLeft((prev) => {
                        if (prev <= 1) {
                            clearInterval(timerRef.current!);
                            setIsActive(false);
                            playNotificationSound();
                            return 0;
                        }
                        return prev - 1;
                    });
                } else {
                    setStopwatchTime((prev) => prev + 1);
                }
            }, 1000);
        } else if (timerRef.current) {
            clearInterval(timerRef.current);
        }

        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [isActive, mode, settings.notificationsEnabled]);

    const toggleTimer = () => {
        setIsActive(!isActive);
    };

    const resetTimer = () => {
        setIsActive(false);
        if (mode === 'pomodoro') {
            setTimeLeft(25 * 60);
            setDuration(25 * 60);
        } else {
            setStopwatchTime(0);
        }
    };

    const setPomodoroDuration = (minutes: number) => {
        setIsActive(false);
        setTimeLeft(minutes * 60);
        setDuration(minutes * 60);
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const progress = mode === 'pomodoro'
        ? ((duration - timeLeft) / duration) * 100
        : 100; // Stopwatch always full or creating a spinner effect? circular is better for countdown.

    return (
        <div className={`h-full flex flex-col items-center justify-center p-6 ${settings.darkMode ? 'text-slate-100' : 'text-slate-900'}`}>

            {/* Mode Selector */}
            <div className={`flex p-1 rounded-xl mb-8 ${settings.darkMode ? 'bg-slate-800' : 'bg-slate-100'}`}>
                <button
                    onClick={() => { setMode('pomodoro'); setIsActive(false); }}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'pomodoro'
                            ? settings.darkMode ? 'bg-slate-700 text-white shadow-sm' : 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                >
                    <Timer className="h-4 w-4" />
                    Pomodoro
                </button>
                <button
                    onClick={() => { setMode('stopwatch'); setIsActive(false); }}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'stopwatch'
                            ? settings.darkMode ? 'bg-slate-700 text-white shadow-sm' : 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                >
                    <Watch className="h-4 w-4" />
                    Cronômetro
                </button>
            </div>

            {/* Timer Display */}
            <div className="w-64 h-64 mb-8 relative">
                {mode === 'pomodoro' ? (
                    <CircularProgressbar
                        value={timeLeft}
                        maxValue={duration}
                        text={formatTime(timeLeft)}
                        styles={buildStyles({
                            textSize: '16px',
                            pathColor: settings.darkMode ? '#3b82f6' : '#2563eb',
                            textColor: settings.darkMode ? '#f1f5f9' : '#0f172a',
                            trailColor: settings.darkMode ? '#1e293b' : '#e2e8f0',
                            pathTransitionDuration: 0.5,
                        })}
                    />
                ) : (
                    <div className={`w-full h-full rounded-full border-4 flex items-center justify-center text-5xl font-mono ${settings.darkMode ? 'border-slate-800 text-slate-100' : 'border-slate-200 text-slate-900'
                        }`}>
                        {formatTime(stopwatchTime)}
                    </div>
                )}
            </div>

            {/* Controls */}
            <div className="flex items-center gap-4">
                <button
                    onClick={toggleTimer}
                    className={`p-4 rounded-full transition-all transform hover:scale-105 active:scale-95 shadow-lg ${isActive
                            ? 'bg-amber-500 hover:bg-amber-600 text-white'
                            : 'bg-blue-600 hover:bg-blue-700 text-white'
                        }`}
                >
                    {isActive ? <Pause className="h-8 w-8 fill-current" /> : <Play className="h-8 w-8 fill-current" />}
                </button>

                <button
                    onClick={resetTimer}
                    className={`p-4 rounded-full transition-all transform hover:scale-105 active:scale-95 ${settings.darkMode
                            ? 'bg-slate-800 hover:bg-slate-700 text-slate-400'
                            : 'bg-slate-200 hover:bg-slate-300 text-slate-600'
                        }`}
                >
                    <RotateCcw className="h-6 w-6" />
                </button>
            </div>

            {/* Quick Presets (Pomodoro Only) */}
            {mode === 'pomodoro' && (
                <div className="mt-8 flex gap-2">
                    {[15, 25, 45, 60].map(min => (
                        <button
                            key={min}
                            onClick={() => setPomodoroDuration(min)}
                            className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors ${duration === min * 60
                                    ? 'bg-blue-500 border-blue-500 text-white'
                                    : settings.darkMode
                                        ? 'border-slate-700 text-slate-400 hover:border-slate-600'
                                        : 'border-slate-300 text-slate-600 hover:border-slate-400'
                                }`}
                        >
                            {min}m
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default TimerTab;
