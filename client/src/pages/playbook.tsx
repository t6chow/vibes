import { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useLanguage } from "@/context/language-context";
import ChatContainer from "@/components/chat-container";
import MobileChat from "@/components/mobile-chat";
import CallInterface from "@/components/call-interface";
import ReminderForm from "@/components/reminder-form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { PlaybookData, UserProgressData, PlaybookStep } from "@/lib/types";

export default function PlaybookPage() {
  const { id: playbookId } = useParams();
  const queryClient = useQueryClient();
  const { t, language } = useLanguage();
  const [isReminderFormOpen, setIsReminderFormOpen] = useState(false);
  const [reminderStep, setReminderStep] = useState<{ stepId: number; title: string } | null>(null);
  const [expandedSteps, setExpandedSteps] = useState<Set<number>>(new Set());

  const { data: playbook, isLoading: playbookLoading } = useQuery<PlaybookData>({
    queryKey: ["/api/playbooks", playbookId, language],
    queryFn: async () => {
      const response = await fetch(`/api/playbooks/${playbookId}?lang=${language}`);
      return response.json();
    },
    enabled: !!playbookId,
  });

  const { data: progress, isLoading: progressLoading } = useQuery<UserProgressData>({
    queryKey: ["/api/progress", playbookId],
    enabled: !!playbookId,
  });

  const updateProgressMutation = useMutation({
    mutationFn: async (data: { playbookId: string; completedSteps: number[]; progressPercentage: number }) => {
      const response = await apiRequest("POST", "/api/progress", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progress"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    },
  });

  const handleStepToggle = (stepId: number, completed: boolean) => {
    if (!playbook || !progress) return;

    const newCompletedSteps = completed
      ? [...progress.completedSteps, stepId]
      : progress.completedSteps.filter(id => id !== stepId);

    const progressPercentage = Math.round((newCompletedSteps.length / playbook.steps.length) * 100);

    updateProgressMutation.mutate({
      playbookId: playbook.id,
      completedSteps: newCompletedSteps,
      progressPercentage,
    });
  };

  if (playbookLoading || progressLoading) {
    return (
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-8">
        <div className="animate-pulse space-y-4 sm:space-y-6">
          <div className="h-4 bg-neutral-200 rounded w-1/4"></div>
          <div className="h-8 bg-neutral-200 rounded w-1/2"></div>
          <div className="space-y-4 lg:grid lg:grid-cols-12 lg:gap-8 lg:space-y-0">
            <div className="lg:col-span-8 space-y-4 sm:space-y-6">
              <div className="bg-white rounded-xl p-4 sm:p-6 space-y-4">
                <div className="h-6 bg-neutral-200 rounded"></div>
                <div className="h-4 bg-neutral-200 rounded w-3/4"></div>
              </div>
              <div className="bg-white rounded-xl h-64 sm:h-96"></div>
            </div>
            <div className="lg:col-span-4">
              <div className="bg-white rounded-xl p-4 sm:p-6 space-y-4">
                <div className="h-6 bg-neutral-200 rounded"></div>
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-12 bg-neutral-200 rounded"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!playbook) {
    return (
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-8">
        <div className="text-center">
          <h1 className="text-xl sm:text-2xl font-bold text-neutral-800 mb-4">Playbook not found</h1>
          <Link href="/" className="text-primary-500 hover:text-primary-600">
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const completedSteps = progress?.completedSteps || [];
  const progressPercentage = progress?.progressPercentage || 0;
  const completedCount = completedSteps.length;
  const totalSteps = playbook.steps.length;

  const getStepStatus = (step: PlaybookStep) => {
    const isCompleted = completedSteps.includes(step.id);
    if (isCompleted) return "completed";
    
    // Check if this is the next step to work on
    const sortedSteps = playbook.steps.sort((a, b) => a.id - b.id);
    const nextStepIndex = sortedSteps.findIndex(s => !completedSteps.includes(s.id));
    if (nextStepIndex >= 0 && sortedSteps[nextStepIndex].id === step.id) {
      return "in-progress";
    }
    
    return "not-started";
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-8">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center space-x-2 text-xs sm:text-sm text-neutral-500 mb-4 sm:mb-6">
        <Link href="/" className="hover:text-neutral-700 transition-colors">
          Dashboard
        </Link>
        <span className="text-xs">›</span>
        <span className="text-neutral-800 font-medium truncate">{playbook.title}</span>
      </nav>

      <div className="space-y-4 lg:grid lg:grid-cols-12 lg:gap-8 lg:space-y-0">
        {/* Main Content Area */}
        <div className="lg:col-span-9 space-y-4 sm:space-y-6">
          {/* Playbook Header */}
          <div className="bg-white rounded-xl shadow-sm border border-neutral-100 p-4 sm:p-6">
            <div className="flex items-start sm:items-center mb-4">
              <div className={`w-12 h-12 sm:w-16 sm:h-16 rounded-xl flex items-center justify-center mr-3 sm:mr-4 flex-shrink-0 ${
                playbook.id === 'ids-benefits' ? 'bg-primary-100' :
                playbook.id === 'transitional-housing' ? 'bg-orange-100' :
                'bg-success-100'
              }`}>
                <i className={`${playbook.icon} text-lg sm:text-2xl ${
                  playbook.id === 'ids-benefits' ? 'text-primary-500' :
                  playbook.id === 'transitional-housing' ? 'text-orange-500' :
                  'text-success-500'
                }`}></i>
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-base sm:text-2xl font-bold text-neutral-800 leading-tight">{playbook.title}</h1>
                <p className="text-sm sm:text-base text-neutral-600 mt-1">{playbook.description}</p>
              </div>
            </div>
            
            {/* Progress Bar */}
            <div className="mb-0 sm:mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs sm:text-sm font-medium text-neutral-700">Progress</span>
                <span className="text-xs sm:text-sm font-semibold text-primary-500">
                  {completedCount}/{totalSteps}
                </span>
              </div>
              <div className="w-full bg-neutral-200 rounded-full h-2 sm:h-3">
                <div 
                  className="bg-gradient-to-r from-primary-500 to-success-500 h-2 sm:h-3 rounded-full transition-all duration-500"
                  style={{ width: `${progressPercentage}%` }}
                ></div>
              </div>
              <div className="text-xs text-neutral-500 mt-1 text-center sm:hidden">
                {completedCount} of {totalSteps} steps completed ({progressPercentage}%)
              </div>
            </div>
          </div>

          {/* AI Assistant and Voice Call Interface */}
          <div className="bg-white rounded-xl shadow-sm border border-neutral-100 overflow-hidden">
            <div className="border-b border-neutral-100 p-3 sm:p-4">
              <h2 className="text-base sm:text-lg font-semibold text-neutral-800">{t('assistanceOptions')}</h2>
              <p className="text-sm text-neutral-600">Get help through AI chat with speech-to-text for your {playbook.title} journey</p>
            </div>
            <div className="p-2 sm:p-4">
              <Tabs defaultValue="chat" className="w-full">
                <TabsList className="grid w-full grid-cols-1 h-8 sm:h-10">
                  <TabsTrigger value="chat" className="text-xs sm:text-sm">{t('aiChat')}</TabsTrigger>
                </TabsList>
                
                <TabsContent value="chat" className="mt-2 sm:mt-4 p-0">
                  <div className="border rounded-lg overflow-hidden">
                    <ChatContainer playbookId={playbook.id} playbookTitle={playbook.title} />
                  </div>
                </TabsContent>
                
              </Tabs>
            </div>
          </div>
        </div>

        {/* Compact Sidebar Actions */}
        <div className="lg:col-span-3 mt-4 lg:mt-0">
          <div className="bg-white rounded-xl shadow-sm border border-neutral-100 p-3 sm:p-4 sticky top-6">
            <h3 className="text-sm sm:text-base font-semibold text-neutral-800 mb-2 sm:mb-3">{t('actionPlan')}</h3>
            
            {/* Compact Action Items List */}
            <div className="space-y-2">
              {playbook.steps.map((step) => {
                const status = getStepStatus(step);
                const isCompleted = status === "completed";
                const isInProgress = status === "in-progress";
                
                return (
                  <div 
                    key={step.id}
                    className="flex items-start space-x-2 p-2 sm:p-3 rounded-lg hover:bg-neutral-50 transition-colors group mobile-transition"
                  >
                    <input
                      type="checkbox"
                      className="w-4 h-4 sm:w-5 sm:h-5 text-primary-500 border-2 border-neutral-300 rounded focus:ring-primary-500 focus:ring-2 mt-0.5 flex-shrink-0 touch-feedback"
                      checked={isCompleted}
                      onChange={(e) => {
                        handleStepToggle(step.id, e.target.checked);
                        if (e.target.checked) {
                          e.target.parentElement?.classList.add('step-complete');
                          setTimeout(() => {
                            e.target.parentElement?.classList.remove('step-complete');
                          }, 400);
                        }
                      }}
                      disabled={updateProgressMutation.isPending}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <p className={`text-xs sm:text-sm font-medium text-neutral-800 leading-tight ${isCompleted ? 'line-through' : ''}`}>
                          {step.title}
                        </p>
                        <button
                          onClick={() => {
                            setReminderStep({ stepId: step.id, title: step.title });
                            setIsReminderFormOpen(true);
                          }}
                          className="opacity-0 sm:group-hover:opacity-100 sm:opacity-100 p-1 text-neutral-400 hover:text-primary-500 transition-all flex-shrink-0 ml-1 touch-feedback bouncy-press"
                          title="Create reminder for this step"
                        >
                          <i className="fas fa-bell text-xs"></i>
                        </button>
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5 line-clamp-2 pr-1">{step.description}</p>
                      
                      {/* Action Items Toggle */}
                      {step.actions && step.actions.length > 0 && (
                        <button
                          onClick={() => {
                            const newExpanded = new Set(expandedSteps);
                            if (newExpanded.has(step.id)) {
                              newExpanded.delete(step.id);
                            } else {
                              newExpanded.add(step.id);
                            }
                            setExpandedSteps(newExpanded);
                          }}
                          className="flex items-center text-xs text-primary-600 hover:text-primary-700 mt-2 font-medium"
                        >
                          {expandedSteps.has(step.id) ? (
                            <ChevronDown size={12} className="mr-1" />
                          ) : (
                            <ChevronRight size={12} className="mr-1" />
                          )}
                          {expandedSteps.has(step.id) ? 'Hide' : 'View'} action items ({step.actions.length})
                        </button>
                      )}
                      
                      {/* Expanded Action Items */}
                      {expandedSteps.has(step.id) && step.actions && (
                        <div className="mt-2 pl-2 border-l-2 border-primary-200">
                          <ul className="space-y-1">
                            {step.actions.map((action, index) => (
                              <li key={index} className="text-xs text-neutral-600 flex items-start">
                                <span className="text-primary-500 mr-2 flex-shrink-0">•</span>
                                <span>{action}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      <span className={`inline-block mt-1 px-2 py-0.5 text-xs rounded-full ${
                        isCompleted 
                          ? 'bg-success-100 text-success-600'
                          : isInProgress
                          ? 'bg-primary-100 text-primary-600'
                          : 'bg-neutral-100 text-neutral-600'
                      }`}>
                        {isCompleted ? t('done') : isInProgress ? t('active') : t('pending')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Compact Progress Summary */}
            <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-neutral-100">
              <div className="text-center">
                <p className="text-xs text-neutral-600 mb-1">
                  {progressPercentage === 100 ? "Complete!" : "Progress"}
                </p>
                <p className="text-lg sm:text-xl font-bold text-primary-500">{progressPercentage}%</p>
                <div className="w-full bg-neutral-200 rounded-full h-1.5 sm:h-2 mt-2">
                  <div 
                    className="bg-gradient-to-r from-primary-500 to-success-500 h-1.5 sm:h-2 rounded-full transition-all duration-500"
                    style={{ width: `${progressPercentage}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Chat Widget */}
      <MobileChat playbookId={playbook.id} playbookTitle={playbook.title} />
      
      {/* Reminder Form */}
      <ReminderForm 
        isOpen={isReminderFormOpen}
        onOpenChange={(open) => {
          setIsReminderFormOpen(open);
          if (!open) setReminderStep(null);
        }}
        playbookId={playbook.id}
        stepId={reminderStep?.stepId}
      />
    </div>
  );
}
