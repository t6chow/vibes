import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLanguage } from '@/context/language-context';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Clock, AlertCircle, CheckCircle, Edit, Trash2, Search } from 'lucide-react';
import ReminderForm from '@/components/reminder-form';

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
  createdAt: string;
}

export default function RemindersPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const { data: reminders = [] } = useQuery<Reminder[]>({
    queryKey: ['/api/reminders'],
  });

  const { data: dueReminders = [] } = useQuery<Reminder[]>({
    queryKey: ['/api/reminders/due'],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('DELETE', `/api/reminders/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reminders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/reminders/due'] });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const response = await apiRequest('PUT', `/api/reminders/${id}`, { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/reminders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/reminders/due'] });
    },
  });

  const filteredReminders = reminders.filter(reminder => {
    const matchesSearch = reminder.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (reminder.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || reminder.status === statusFilter;
    const matchesType = typeFilter === 'all' || reminder.reminderType === typeFilter;
    
    return matchesSearch && matchesStatus && matchesType;
  });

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
      case 'high': return 'bg-red-100 text-red-700';
      case 'medium': return 'bg-orange-100 text-orange-700';
      case 'low': return 'bg-blue-100 text-blue-700';
      default: return 'bg-neutral-100 text-neutral-700';
    }
  };

  const getStatusColor = (status: string, dueDate: string) => {
    if (status === 'completed') return 'bg-green-100 text-green-700';
    if (status === 'dismissed') return 'bg-neutral-100 text-neutral-700';
    
    const isOverdue = new Date(dueDate) < new Date();
    return isOverdue ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700';
  };

  const getStatusIcon = (status: string, dueDate: string) => {
    if (status === 'completed') return <CheckCircle size={16} />;
    if (status === 'dismissed') return <Clock size={16} />;
    
    const isOverdue = new Date(dueDate) < new Date();
    return isOverdue ? <AlertCircle size={16} /> : <Clock size={16} />;
  };

  const handleEdit = (reminder: Reminder) => {
    setEditingReminder(reminder);
    setIsFormOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this reminder?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleStatusChange = (id: string, status: string) => {
    updateStatusMutation.mutate({ id, status });
  };

  const activeReminders = filteredReminders.filter(r => r.status === 'active');
  const completedReminders = filteredReminders.filter(r => r.status === 'completed');
  const dismissedReminders = filteredReminders.filter(r => r.status === 'dismissed');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-neutral-800">{t('reminders')}</h1>
          <p className="text-neutral-600 mt-1">
            Manage your reminders and stay organized
          </p>
        </div>
        <Button onClick={() => setIsFormOpen(true)} className="flex items-center space-x-2">
          <Plus size={20} />
          <span>{t('createReminder')}</span>
        </Button>
      </div>

      {/* Due Reminders Alert */}
      {dueReminders.length > 0 && (
        <Card className="mb-6 border-red-200 bg-red-50">
          <CardHeader className="pb-3">
            <CardTitle className="text-red-800 flex items-center space-x-2">
              <AlertCircle size={20} />
              <span>{t('dueReminders')} ({dueReminders.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              {dueReminders.slice(0, 3).map(reminder => (
                <div key={reminder.id} className="flex items-center justify-between p-3 bg-white rounded-lg">
                  <div>
                    <p className="font-medium text-neutral-800">{reminder.title}</p>
                    <p className="text-sm text-neutral-600">{formatDueDate(reminder.dueDate)}</p>
                  </div>
                  <div className="flex space-x-2">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleStatusChange(reminder.id, 'completed')}
                    >
                      {t('markCompleted')}
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => handleStatusChange(reminder.id, 'dismissed')}
                    >
                      {t('dismiss')}
                    </Button>
                  </div>
                </div>
              ))}
              {dueReminders.length > 3 && (
                <p className="text-sm text-neutral-600 text-center pt-2">
                  +{dueReminders.length - 3} more due reminders
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-64">
              <div className="relative">
                <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400" />
                <Input
                  placeholder="Search reminders..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="dismissed">Dismissed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="custom">{t('custom')}</SelectItem>
                <SelectItem value="appointment">{t('appointment')}</SelectItem>
                <SelectItem value="deadline">{t('deadline')}</SelectItem>
                <SelectItem value="step">{t('step')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Reminders Tabs */}
      <Tabs defaultValue="active" className="space-y-6">
        <TabsList>
          <TabsTrigger value="active">
            Active ({activeReminders.length})
          </TabsTrigger>
          <TabsTrigger value="completed">
            Completed ({completedReminders.length})
          </TabsTrigger>
          <TabsTrigger value="dismissed">
            Dismissed ({dismissedReminders.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          {activeReminders.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Clock size={48} className="text-neutral-300 mb-4" />
                <p className="text-neutral-600 text-lg">{t('noReminders')}</p>
                <Button onClick={() => setIsFormOpen(true)} className="mt-4">
                  {t('createReminder')}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {activeReminders.map((reminder) => (
                <Card key={reminder.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{reminder.title}</CardTitle>
                      <div className="flex space-x-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEdit(reminder)}
                        >
                          <Edit size={16} />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(reminder.id)}
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </div>
                    {reminder.description && (
                      <CardDescription>{reminder.description}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Badge className={getPriorityColor(reminder.priority)}>
                          {reminder.priority === 'low' ? t('low') : 
                           reminder.priority === 'medium' ? t('medium') : 
                           reminder.priority === 'high' ? t('high') : reminder.priority}
                        </Badge>
                        <Badge variant="outline">
                          {reminder.reminderType === 'custom' ? t('custom') :
                           reminder.reminderType === 'appointment' ? t('appointment') :
                           reminder.reminderType === 'deadline' ? t('deadline') :
                           reminder.reminderType === 'step' ? t('step') : reminder.reminderType}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(reminder.status, reminder.dueDate)}
                        <span className="text-sm font-medium">
                          {formatDueDate(reminder.dueDate)}
                        </span>
                      </div>
                      
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="flex-1"
                          onClick={() => handleStatusChange(reminder.id, 'completed')}
                        >
                          {t('markCompleted')}
                        </Button>
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => handleStatusChange(reminder.id, 'dismissed')}
                        >
                          {t('dismiss')}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          {completedReminders.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <CheckCircle size={48} className="text-neutral-300 mb-4" />
                <p className="text-neutral-600 text-lg">No completed reminders</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {completedReminders.map((reminder) => (
                <Card key={reminder.id} className="opacity-75">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg line-through">{reminder.title}</CardTitle>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(reminder.id)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                    {reminder.description && (
                      <CardDescription>{reminder.description}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center space-x-2">
                      <CheckCircle size={16} className="text-green-600" />
                      <span className="text-sm font-medium text-green-600">
                        Completed
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="dismissed" className="space-y-4">
          {dismissedReminders.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Clock size={48} className="text-neutral-300 mb-4" />
                <p className="text-neutral-600 text-lg">No dismissed reminders</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {dismissedReminders.map((reminder) => (
                <Card key={reminder.id} className="opacity-60">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{reminder.title}</CardTitle>
                      <div className="flex space-x-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleStatusChange(reminder.id, 'active')}
                        >
                          Restore
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(reminder.id)}
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <ReminderForm 
        isOpen={isFormOpen} 
        onOpenChange={(open) => {
          setIsFormOpen(open);
          if (!open) setEditingReminder(null);
        }}
        reminder={editingReminder}
      />
    </div>
  );
}