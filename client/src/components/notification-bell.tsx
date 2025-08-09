import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '@/context/language-context';
import { useLocation } from 'wouter';
import { Bell, Clock, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface Reminder {
  id: string;
  title: string;
  description?: string;
  dueDate: string;
  reminderType: string;
  priority: string;
  status: string;
  playbookId?: string;
  stepId?: number;
}

export default function NotificationBell() {
  const { t } = useLanguage();
  const [, setLocation] = useLocation();

  const { data: reminders = [] } = useQuery<Reminder[]>({
    queryKey: ['/api/reminders', 'active'],
    queryFn: async () => {
      const response = await fetch('/api/reminders?status=active');
      return response.json();
    },
    refetchInterval: 60000, // Refetch every minute
  });

  const { data: dueReminders = [] } = useQuery<Reminder[]>({
    queryKey: ['/api/reminders/due'],
    refetchInterval: 30000, // Check for due reminders every 30 seconds
  });

  // Show browser notification for new due reminders
  useEffect(() => {
    if (dueReminders.length > 0 && 'Notification' in window) {
      // Request permission if not already granted
      if (Notification.permission === 'default') {
        Notification.requestPermission();
      }
      
      if (Notification.permission === 'granted') {
        dueReminders.forEach(reminder => {
          new Notification(`${t('reminderType')}: ${reminder.title}`, {
            body: reminder.description || `Due: ${formatDueDate(reminder.dueDate)}`,
            icon: '/favicon.ico',
            tag: `reminder-${reminder.id}`, // Prevent duplicate notifications
          });
        });
      }
    }
  }, [dueReminders.length, t]);

  const formatDueDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return t('overdue');
    if (diffDays === 0) return t('today');
    if (diffDays === 1) return t('tomorrow');
    if (diffDays <= 7) return t('thisWeek');
    
    return date.toLocaleDateString();
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-100';
      case 'medium': return 'text-orange-600 bg-orange-100';
      case 'low': return 'text-blue-600 bg-blue-100';
      default: return 'text-neutral-600 bg-neutral-100';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return <AlertCircle size={12} />;
      case 'medium': return <Clock size={12} />;
      default: return null;
    }
  };

  const activeRemindersCount = reminders.length;
  const dueCount = dueReminders.length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="relative p-2">
          <Bell size={20} className="text-neutral-600" />
          {(activeRemindersCount > 0 || dueCount > 0) && (
            <span className={`absolute -top-1 -right-1 h-5 w-5 text-xs rounded-full flex items-center justify-center font-semibold ${
              dueCount > 0 ? 'bg-red-500 text-white' : 'bg-primary-500 text-white'
            }`}>
              {dueCount > 0 ? dueCount : activeRemindersCount > 9 ? '9+' : activeRemindersCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          {t('notifications')}
          {activeRemindersCount > 0 && (
            <span className="text-xs text-neutral-500">
              {activeRemindersCount} {t('reminders').toLowerCase()}
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        {dueReminders.length > 0 && (
          <>
            <DropdownMenuLabel className="text-sm text-red-600 font-medium">
              {t('dueReminders')} ({dueCount})
            </DropdownMenuLabel>
            {dueReminders.slice(0, 3).map((reminder) => (
              <DropdownMenuItem key={reminder.id} className="flex flex-col items-start p-3 cursor-pointer">
                <div className="flex items-center justify-between w-full">
                  <span className="font-medium text-sm">{reminder.title}</span>
                  <div className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs ${getPriorityColor(reminder.priority)}`}>
                    {getPriorityIcon(reminder.priority)}
                    <span>{reminder.priority === 'low' ? t('low') : reminder.priority === 'medium' ? t('medium') : reminder.priority === 'high' ? t('high') : reminder.priority}</span>
                  </div>
                </div>
                {reminder.description && (
                  <p className="text-xs text-neutral-600 mt-1">{reminder.description}</p>
                )}
                <div className="flex items-center space-x-2 mt-2 text-xs text-neutral-500">
                  <Clock size={12} />
                  <span>{formatDueDate(reminder.dueDate)}</span>
                </div>
              </DropdownMenuItem>
            ))}
            {dueReminders.length > 3 && (
              <DropdownMenuItem className="text-center text-sm text-primary-600">
                +{dueReminders.length - 3} more due reminders
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
          </>
        )}
        
        {reminders.filter(r => !dueReminders.some(d => d.id === r.id)).slice(0, 3).map((reminder) => (
          <DropdownMenuItem key={reminder.id} className="flex flex-col items-start p-3 cursor-pointer">
            <div className="flex items-center justify-between w-full">
              <span className="font-medium text-sm">{reminder.title}</span>
              <div className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs ${getPriorityColor(reminder.priority)}`}>
                {getPriorityIcon(reminder.priority)}
                <span>{reminder.priority === 'low' ? t('low') : reminder.priority === 'medium' ? t('medium') : reminder.priority === 'high' ? t('high') : reminder.priority}</span>
              </div>
            </div>
            {reminder.description && (
              <p className="text-xs text-neutral-600 mt-1">{reminder.description}</p>
            )}
            <div className="flex items-center space-x-2 mt-2 text-xs text-neutral-500">
              <Clock size={12} />
              <span>{formatDueDate(reminder.dueDate)}</span>
            </div>
          </DropdownMenuItem>
        ))}
        
        {activeRemindersCount === 0 && (
          <DropdownMenuItem className="text-center text-neutral-500 py-4">
            <div className="flex flex-col items-center space-y-2">
              <Bell size={24} className="text-neutral-300" />
              <span className="text-sm">{t('noReminders')}</span>
            </div>
          </DropdownMenuItem>
        )}
        
        <DropdownMenuSeparator />
        <DropdownMenuItem 
          className="text-center text-primary-600 font-medium cursor-pointer"
          onClick={() => setLocation('/reminders')}
        >
          {t('reminders')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}