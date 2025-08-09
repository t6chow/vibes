import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useLanguage } from "@/context/language-context";
import { X, Check } from "lucide-react";
import type { SurveyQuestion, SurveyResponse } from "@shared/schema";

interface SurveyModalProps {
  isOpen: boolean;
  onClose: () => void;
  surveyType: 'demographics' | 'supervision';
}

export default function SurveyModal({ isOpen, onClose, surveyType }: SurveyModalProps) {
  const [responses, setResponses] = useState<Record<string, string | string[]>>({});
  const [submitted, setSubmitted] = useState(false);
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();

  const { data: surveyData } = useQuery({
    queryKey: ['/api/surveys/questions', surveyType, language],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/surveys/questions/${surveyType}?language=${language}`);
      return response.json() as Promise<{ questions: SurveyQuestion[] }>;
    },
    enabled: isOpen,
  });

  const { data: existingResponses } = useQuery({
    queryKey: ['/api/surveys', surveyType],
    queryFn: async () => {
      try {
        const response = await apiRequest('GET', `/api/surveys/${surveyType}`);
        return response.json();
      } catch (error) {
        return null; // Survey doesn't exist yet
      }
    },
    enabled: isOpen,
  });

  const submitSurveyMutation = useMutation({
    mutationFn: async (surveyResponses: Record<string, string | string[]>) => {
      const response = await apiRequest('POST', '/api/surveys', {
        surveyType,
        responses: surveyResponses,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/surveys'] });
      setSubmitted(true);
      setTimeout(() => {
        onClose();
        setSubmitted(false);
        setResponses({});
      }, 2000);
    },
  });

  const handleResponseChange = (questionId: string, value: string | string[], isMultiple: boolean) => {
    if (isMultiple) {
      const currentValues = (responses[questionId] as string[]) || [];
      const valueStr = value as string;
      const newValues = currentValues.includes(valueStr)
        ? currentValues.filter(v => v !== valueStr)
        : [...currentValues, valueStr];
      setResponses(prev => ({ ...prev, [questionId]: newValues }));
    } else {
      setResponses(prev => ({ ...prev, [questionId]: value as string }));
    }
  };

  const handleSubmit = () => {
    submitSurveyMutation.mutate(responses);
  };

  const isComplete = surveyData?.questions.every(q => 
    !q.required || (responses[q.id] && 
      (Array.isArray(responses[q.id]) ? (responses[q.id] as string[]).length > 0 : responses[q.id]))
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-neutral-200">
          <h2 className="text-xl font-semibold text-neutral-800">
            {t(surveyType === 'demographics' ? 'demographics' : 'supervision')} {t('survey')}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
          >
            <X size={20} className="text-neutral-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          {submitted ? (
            <div className="text-center py-8">
              <Check size={48} className="text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-neutral-800 mb-2">
                {t('surveyComplete')}
              </h3>
              <p className="text-neutral-600">
                Thank you for completing the survey. Your responses have been saved.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <p className="text-neutral-600 text-sm">
                Your responses are confidential and will help us provide better personalized support.
              </p>

              {surveyData?.questions.map((question) => (
                <div key={question.id} className="space-y-3">
                  <div className="flex items-start gap-2">
                    <h3 className="font-medium text-neutral-800 flex-1">
                      {question.question}
                    </h3>
                    {question.required && (
                      <span className="text-red-500 text-sm font-medium">
                        {t('required')}
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    {question.type === 'multiple' && (
                      <p className="text-sm text-neutral-500">{t('selectAll')}</p>
                    )}
                    {question.type === 'single' && (
                      <p className="text-sm text-neutral-500">{t('selectOne')}</p>
                    )}

                    {question.options.map((option) => (
                      <label
                        key={option}
                        className="flex items-center gap-3 p-3 border border-neutral-200 rounded-lg hover:bg-neutral-50 cursor-pointer transition-colors"
                      >
                        <input
                          type={question.type === 'multiple' ? 'checkbox' : 'radio'}
                          name={question.id}
                          value={option}
                          checked={
                            question.type === 'multiple'
                              ? ((responses[question.id] as string[]) || []).includes(option)
                              : responses[question.id] === option
                          }
                          onChange={(e) => handleResponseChange(
                            question.id,
                            option,
                            question.type === 'multiple'
                          )}
                          className="w-4 h-4 text-primary-600 border-neutral-300 focus:ring-primary-500"
                        />
                        <span className="text-neutral-700">{option}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {!submitted && (
          <div className="flex items-center justify-between p-6 border-t border-neutral-200 bg-neutral-50">
            <button
              onClick={onClose}
              className="px-4 py-2 text-neutral-600 hover:text-neutral-800 transition-colors"
            >
              {t('cancel')}
            </button>
            <button
              onClick={handleSubmit}
              disabled={!isComplete || submitSurveyMutation.isPending}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {submitSurveyMutation.isPending && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              )}
              {t('submitSurvey')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}