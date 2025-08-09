import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useLanguage } from "@/context/language-context";
import { Clock, Bell, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PlaybookData, UserProgressData } from "@/lib/types";

interface Reminder {
  id: string;
  title: string;
  description?: string;
  dueDate: string;
  priority: string;
  status: string;
  reminderType: string;
}

interface UserData {
  id: string;
  name: string;
  daysProgress: number;
  overallProgress: number;
}

export default function Dashboard() {
  const { language, t } = useLanguage();
  
  const { data: user, isLoading: userLoading } = useQuery<UserData>({
    queryKey: ["/api/user"],
  });

  const { data: playbooks = [], isLoading: playbooksLoading } = useQuery<PlaybookData[]>({
    queryKey: ["/api/playbooks", language],
    queryFn: async () => {
      const response = await fetch(`/api/playbooks?lang=${language}`);
      return response.json();
    }
  });

  const { data: progressData = {} } = useQuery<Record<string, UserProgressData>>({
    queryKey: ["/api/progress"],
    queryFn: async () => {
      const progressPromises = playbooks.map(async (playbook) => {
        const response = await fetch(`/api/progress/${playbook.id}`);
        const data = await response.json();
        return [playbook.id, data];
      });
      const results = await Promise.all(progressPromises);
      return Object.fromEntries(results);
    },
    enabled: playbooks.length > 0,
  });

  const { data: upcomingReminders = [] } = useQuery<Reminder[]>({
    queryKey: ['/api/reminders', 'active'],
    queryFn: async () => {
      const response = await fetch('/api/reminders?status=active');
      return response.json();
    },
  });

  const { data: dueReminders = [] } = useQuery<Reminder[]>({
    queryKey: ['/api/reminders/due'],
  });

  if (userLoading || playbooksLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-8">
          <div className="h-8 bg-neutral-200 rounded w-1/3"></div>
          <div className="h-4 bg-neutral-200 rounded w-2/3"></div>
          <div className="grid md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl p-6 space-y-4">
                <div className="h-6 bg-neutral-200 rounded"></div>
                <div className="h-4 bg-neutral-200 rounded w-3/4"></div>
                <div className="h-10 bg-neutral-200 rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const getPlaybookProgress = (playbookId: string) => {
    const progress = progressData[playbookId];
    const playbook = playbooks.find(p => p.id === playbookId);
    if (!progress || !playbook) return { completed: 0, total: 0, percentage: 0 };
    
    return {
      completed: progress.completedSteps.length,
      total: playbook.steps.length,
      percentage: progress.progressPercentage,
    };
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 70) return "success";
    if (percentage > 0) return "primary";
    return "neutral";
  };

  const getButtonStyle = (percentage: number) => {
    if (percentage > 0) {
      return "bg-primary-500 text-white hover:bg-primary-600";
    }
    return "bg-neutral-200 text-neutral-600 hover:bg-neutral-300";
  };

  const getButtonText = (percentage: number) => {
    return percentage > 0 ? "Continue Playbook" : "Start Playbook";
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Welcome Section */}
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-neutral-800 mb-3">
          Welcome back, <span>{user?.name || "User"}!</span>
        </h2>
        <p className="text-lg text-neutral-600 mb-4">
          You're <strong>{user?.daysProgress || 0} days</strong> into your 90-day reentry journey. 
          Keep up the great progress!
        </p>
        
        {/* Overall Progress Bar */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-neutral-100">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-neutral-700">Overall Progress</span>
            <span className="text-sm font-semibold text-primary-500">
              {user?.overallProgress || 0}%
            </span>
          </div>
          <div className="w-full bg-neutral-200 rounded-full h-3">
            <div 
              className="bg-gradient-to-r from-primary-500 to-success-500 h-3 rounded-full transition-all duration-500"
              style={{ width: `${user?.overallProgress || 0}%` }}
            ></div>
          </div>
          <p className="text-xs text-neutral-500 mt-2">
            Great momentum! You've completed key steps in your journey.
          </p>
        </div>
      </div>

      {/* Playbooks Grid */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {playbooks.map((playbook) => {
          const progress = getPlaybookProgress(playbook.id);
          const progressColor = getProgressColor(progress.percentage);
          
          return (
            <div 
              key={playbook.id}
              className="bg-white rounded-xl shadow-sm border border-neutral-100 overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="p-6">
                <div className="flex items-center mb-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mr-4 ${
                    playbook.id === 'ids-benefits' ? 'bg-primary-100' :
                    playbook.id === 'transitional-housing' ? 'bg-orange-100' :
                    'bg-success-100'
                  }`}>
                    <i className={`${playbook.icon} text-xl ${
                      playbook.id === 'ids-benefits' ? 'text-primary-500' :
                      playbook.id === 'transitional-housing' ? 'text-orange-500' :
                      'text-success-500'
                    }`}></i>
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-neutral-800">{playbook.title}</h3>
                    <p className="text-sm text-neutral-500">{playbook.description}</p>
                  </div>
                </div>
                
                {/* Progress Stats */}
                <div className="flex items-center mb-4">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-neutral-600">Progress</span>
                      <span className={`text-xs font-semibold ${
                        progressColor === 'success' ? 'text-success-600' :
                        progressColor === 'primary' ? 'text-primary-600' :
                        'text-neutral-400'
                      }`}>
                        {progress.completed}/{progress.total} steps
                      </span>
                    </div>
                    <div className="w-full bg-neutral-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${
                          progressColor === 'success' ? 'bg-success-500' :
                          progressColor === 'primary' ? 'bg-primary-500' :
                          'bg-neutral-300'
                        }`}
                        style={{ width: `${progress.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
                
                <p className="text-sm text-neutral-600 mb-6">{playbook.description}</p>
                
                <div className="flex space-x-3">
                  <Link 
                    href={`/playbook/${playbook.id}`}
                    className={`flex-1 py-3 px-4 rounded-xl font-medium transition-colors text-center ${getButtonStyle(progress.percentage)}`}
                  >
                    {getButtonText(progress.percentage)}
                  </Link>
                  <button className="p-3 text-neutral-400 hover:text-neutral-600 transition-colors" title="More options">
                    <i className="fas fa-ellipsis-h"></i>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions & Resources */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-neutral-100 p-6">
          <h3 className="text-lg font-semibold text-neutral-800 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <a href="#" className="flex items-center p-3 rounded-lg hover:bg-neutral-50 transition-colors group">
              <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center mr-3 group-hover:bg-primary-200">
                <i className="fas fa-comments text-primary-500 text-sm"></i>
              </div>
              <div>
                <p className="font-medium text-neutral-800">Chat with AI Assistant</p>
                <p className="text-xs text-neutral-500">Get help with your questions</p>
              </div>
            </a>
            <a href="#" className="flex items-center p-3 rounded-lg hover:bg-neutral-50 transition-colors group">
              <div className="w-8 h-8 bg-success-100 rounded-lg flex items-center justify-center mr-3 group-hover:bg-success-200">
                <i className="fas fa-map-marker-alt text-success-500 text-sm"></i>
              </div>
              <div>
                <p className="font-medium text-neutral-800">Find Local Resources</p>
                <p className="text-xs text-neutral-500">Locate nearby services</p>
              </div>
            </a>
            <a href="#" className="flex items-center p-3 rounded-lg hover:bg-neutral-50 transition-colors group">
              <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center mr-3 group-hover:bg-orange-200">
                <i className="fas fa-calendar-check text-orange-500 text-sm"></i>
              </div>
              <div>
                <p className="font-medium text-neutral-800">Set Reminders</p>
                <p className="text-xs text-neutral-500">Stay on track with tasks</p>
              </div>
            </a>

          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-neutral-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-neutral-800">{t('reminders')}</h3>
            <Link href="/reminders" className="text-sm text-primary-600 hover:text-primary-700">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {dueReminders.length > 0 && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <Bell className="text-red-600" size={16} />
                  <span className="text-sm font-medium text-red-800">
                    {dueReminders.length} {t('dueReminders').toLowerCase()}
                  </span>
                </div>
                <div className="space-y-1">
                  {dueReminders.slice(0, 2).map((reminder) => (
                    <div key={reminder.id} className="text-sm text-red-700">
                      • {reminder.title}
                    </div>
                  ))}
                  {dueReminders.length > 2 && (
                    <div className="text-xs text-red-600">
                      +{dueReminders.length - 2} more
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {upcomingReminders.filter(r => !dueReminders.some(d => d.id === r.id)).slice(0, 3).map((reminder) => {
              const dueDate = new Date(reminder.dueDate);
              const now = new Date();
              const diffDays = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
              
              return (
                <div key={reminder.id} className="flex items-center space-x-3 p-3 hover:bg-neutral-50 transition-colors group">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Clock size={14} className="text-blue-500" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-neutral-800 text-sm">{reminder.title}</p>
                    <p className="text-xs text-neutral-500">
                      {diffDays === 0 ? t('today') : diffDays === 1 ? t('tomorrow') : `${diffDays} days`}
                    </p>
                  </div>
                  <div className={`px-2 py-1 rounded-full text-xs ${
                    reminder.priority === 'high' ? 'bg-red-100 text-red-600' :
                    reminder.priority === 'medium' ? 'bg-orange-100 text-orange-600' :
                    'bg-blue-100 text-blue-600'
                  }`}>
                    {reminder.priority === 'low' ? t('low') : 
                     reminder.priority === 'medium' ? t('medium') : 
                     reminder.priority === 'high' ? t('high') : reminder.priority}
                  </div>
                </div>
              );
            })}
            
            {upcomingReminders.length === 0 && dueReminders.length === 0 && (
              <div className="text-center text-neutral-500 py-6">
                <Bell size={32} className="text-neutral-300 mb-3 mx-auto" />
                <p className="text-sm mb-3">{t('noReminders')}</p>
                <Link href="/reminders">
                  <Button size="sm" variant="outline" className="flex items-center space-x-2">
                    <Plus size={16} />
                    <span>{t('createReminder')}</span>
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
