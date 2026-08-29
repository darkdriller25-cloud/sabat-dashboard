'use client';

import React, { useState, useEffect } from 'react';
import { AlertCircle, Clock } from 'lucide-react';

interface DeadlineProgressBarProps {
  dueDate: string | Date;
  createdAt?: string | Date;
  status?: 'not_started' | 'in_progress' | 'completed' | 'cancelled';
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isOverdue: boolean;
  totalSeconds: number;
}

export default function DeadlineProgressBar({
  dueDate,
  createdAt,
  status = 'in_progress',
  showLabel = true,
  size = 'md',
}: DeadlineProgressBarProps) {
  const [timeRemaining, setTimeRemaining] = useState<TimeRemaining>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isOverdue: false,
    totalSeconds: 0,
  });

  const [progressPercentage, setProgressPercentage] = useState(0);

  useEffect(() => {
    const calculateTime = () => {
      const now = new Date();
      const due = new Date(dueDate);
      const created = createdAt ? new Date(createdAt) : now;

      const totalDuration = due.getTime() - created.getTime();
      const elapsed = now.getTime() - created.getTime();
      const remaining = due.getTime() - now.getTime();

      if (remaining <= 0) {
        setTimeRemaining({
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          isOverdue: true,
          totalSeconds: 0,
        });
        setProgressPercentage(100);
        return;
      }

      const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
      const hours = Math.floor((remaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((remaining % (1000 * 60)) / 1000);

      const progress = totalDuration > 0 ? (elapsed / totalDuration) * 100 : 0;

      setTimeRemaining({
        days,
        hours,
        minutes,
        seconds,
        isOverdue: false,
        totalSeconds: Math.floor(remaining / 1000),
      });

      setProgressPercentage(Math.min(progress, 100));
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);

    return () => clearInterval(interval);
  }, [dueDate, createdAt]);

  if (status === 'completed') {
    return (
      <div className="flex items-center gap-2">
        <div className="flex-1 h-2 rounded-full bg-green-200" />
        <span className="text-xs font-medium text-green-700">Completed</span>
      </div>
    );
  }

  if (status === 'cancelled') {
    return (
      <div className="flex items-center gap-2">
        <div className="flex-1 h-2 rounded-full bg-slate-200" />
        <span className="text-xs font-medium text-slate-600">Cancelled</span>
      </div>
    );
  }

  const isUrgent = timeRemaining.days === 0 && timeRemaining.totalSeconds > 0;
  const barColor =
    timeRemaining.isOverdue || status === 'not_started'
      ? 'bg-red-600'
      : isUrgent
      ? 'bg-orange-500'
      : progressPercentage > 75
      ? 'bg-yellow-500'
      : 'bg-cyan-600';

  const bgColor =
    timeRemaining.isOverdue || status === 'not_started'
      ? 'bg-red-100'
      : isUrgent
      ? 'bg-orange-100'
      : progressPercentage > 75
      ? 'bg-yellow-100'
      : 'bg-cyan-100';

  const textColor =
    timeRemaining.isOverdue || status === 'not_started'
      ? 'text-red-700'
      : isUrgent
      ? 'text-orange-700'
      : progressPercentage > 75
      ? 'text-yellow-700'
      : 'text-cyan-700';

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return {
          height: 'h-1.5',
          text: 'text-xs',
          padding: 'px-2 py-1',
          icon: 'w-3 h-3',
        };
      case 'lg':
        return {
          height: 'h-3',
          text: 'text-sm',
          padding: 'px-4 py-2',
          icon: 'w-5 h-5',
        };
      default:
        return {
          height: 'h-2',
          text: 'text-xs',
          padding: 'px-3 py-1.5',
          icon: 'w-4 h-4',
        };
    }
  };

  const sizeClasses = getSizeClasses();

  return (
    <div className="space-y-2">
      {/* Progress Bar */}
      <div className="space-y-1">
        <div className={`w-full ${sizeClasses.height} rounded-full ${bgColor} overflow-hidden`}>
          <div
            className={`${sizeClasses.height} ${barColor} rounded-full transition-all duration-300`}
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        {/* Status Text */}
        {showLabel && (
          <div className="flex items-center justify-between">
            <span className={`${sizeClasses.text} font-medium ${textColor}`}>
              {timeRemaining.isOverdue ? (
                <span className="flex items-center gap-1">
                  <AlertCircle className={sizeClasses.icon} />
                  Overdue
                </span>
              ) : status === 'not_started' ? (
                <span className="flex items-center gap-1">
                  <AlertCircle className={sizeClasses.icon} />
                  Not Started
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <Clock className={sizeClasses.icon} />
                  Time Left
                </span>
              )}
            </span>

            {/* Countdown */}
            <span className={`${sizeClasses.text} font-mono font-semibold ${textColor}`}>
              {timeRemaining.isOverdue ? (
                <span>Overdue</span>
              ) : (
                <>
                  {timeRemaining.days > 0 && (
                    <>
                      {timeRemaining.days}d{' '}
                    </>
                  )}
                  {timeRemaining.hours.toString().padStart(2, '0')}h{' '}
                  {timeRemaining.minutes.toString().padStart(2, '0')}m{' '}
                  {timeRemaining.seconds.toString().padStart(2, '0')}s
                </>
              )}
            </span>
          </div>
        )}
      </div>

      {/* Progress Percentage */}
      <div className={`${sizeClasses.text} text-slate-600 text-center`}>
        {progressPercentage.toFixed(0)}% Complete
      </div>
    </div>
  );
}
