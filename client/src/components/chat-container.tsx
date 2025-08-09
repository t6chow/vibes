import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { detectSurveyContext } from "@/components/ContextualSurvey";
import type { ChatMessageData, ChatResponse } from "@/lib/types";
import { useLanguage } from "@/context/language-context";
import { Mic, MicOff, Send, Bot, User, Volume2, CheckCircle, Image as ImageIcon } from "lucide-react";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkEmoji from 'remark-emoji';
import SurveyModal from './survey-modal';
import ContextualWindow, { type ContextualContent } from './contextual-window';
import { ImageUploader } from './ImageUploader';
import { ImagePreview } from './ImagePreview';

interface ChatContainerProps {
  playbookId?: string;
  playbookTitle?: string;
}

export default function ChatContainer({ playbookId, playbookTitle }: ChatContainerProps) {
  const [message, setMessage] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [showSurvey, setShowSurvey] = useState<{ type: 'demographics' | 'supervision'; open: boolean }>({ 
    type: 'demographics', 
    open: false 
  });
  const [contextualContent, setContextualContent] = useState<ContextualContent | null>(null);
  const [showContextualWindow, setShowContextualWindow] = useState(false);
  const [surveyPrompt, setSurveyPrompt] = useState<string | null>(null);
  
  // Debug surveyPrompt changes
  useEffect(() => {
    console.log('📊 surveyPrompt state changed:', surveyPrompt);
  }, [surveyPrompt]);
  const [surveyDismissed, setSurveyDismissed] = useState<Set<string>>(new Set());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const queryClient = useQueryClient();
  const { t, language } = useLanguage();

  const { data: messages = [], isLoading } = useQuery<ChatMessageData[]>({
    queryKey: ["/api/chat", playbookId || "general"],
    enabled: true,
    refetchInterval: 2000, // Refresh every 2 seconds to catch contextual questions
  });
  
  // Debug log all messages
  useEffect(() => {
    console.log('📋 Current messages in component:', messages.length, messages.map(m => ({ id: m.id, preview: m.message.substring(0, 30) + '...' })));
  }, [messages]);

  // Query for resources to detect context
  const { data: resources = [] } = useQuery<any[]>({
    queryKey: ['/api/resources'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Query for playbooks to detect context
  const { data: playbooks = [] } = useQuery<any[]>({
    queryKey: ['/api/playbooks'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Function to check for survey triggers
  const checkSurveyTriggers = (messageText: string) => {
    const lowerMessage = messageText.toLowerCase();
    if (lowerMessage.includes('survey') || lowerMessage.includes('demographics') || 
        lowerMessage.includes('race') || lowerMessage.includes('ethnicity') ||
        lowerMessage.includes('encuesta') || lowerMessage.includes('demografía')) {
      setShowSurvey({ type: 'demographics', open: true });
      return true;
    }
    if (lowerMessage.includes('supervision') || lowerMessage.includes('probation') || 
        lowerMessage.includes('parole') || lowerMessage.includes('supervisión') ||
        lowerMessage.includes('libertad condicional')) {
      setShowSurvey({ type: 'supervision', open: true });
      return true;
    }
    return false;
  };

  // Function to detect contextual content from messages
  const detectContextualContent = (messageText: string, aiResponse?: string) => {
    const lowerMessage = (messageText + ' ' + (aiResponse || '')).toLowerCase();

    // Detect resource mentions
    const mentionedResource = resources.find((resource: any) => 
      lowerMessage.includes(resource.name.toLowerCase()) ||
      lowerMessage.includes(resource.category.toLowerCase()) ||
      resource.services?.some((service: string) => lowerMessage.includes(service.toLowerCase()))
    );

    if (mentionedResource) {
      setContextualContent({
        type: 'resource',
        data: mentionedResource,
        title: mentionedResource.name,
        subtitle: mentionedResource.category
      });
      setShowContextualWindow(true);
      return;
    }

    // Detect location mentions (addresses, cities, services)
    const locationKeywords = [
      'address', 'location', 'where', 'near', 'directions', 'map',
      'springfield', 'housing', 'clinic', 'center', 'office',
      'dirección', 'ubicación', 'donde', 'cerca', 'mapa'
    ];

    const hasLocationMention = locationKeywords.some(keyword => lowerMessage.includes(keyword));
    
    if (hasLocationMention && mentionedResource) {
      // Already handled above
      return;
    }

    // Detect playbook step mentions
    if (playbookId && playbooks.length > 0) {
      const currentPlaybook = playbooks.find((pb: any) => pb.id === playbookId);
      if (currentPlaybook?.steps) {
        const mentionedStep = currentPlaybook.steps.find((step: any) =>
          lowerMessage.includes(step.title?.toLowerCase()) ||
          step.description?.toLowerCase().includes(lowerMessage.split(' ').slice(-3).join(' '))
        );

        if (mentionedStep) {
          setContextualContent({
            type: 'playbook',
            data: mentionedStep,
            title: mentionedStep.title,
            subtitle: currentPlaybook.title
          });
          setShowContextualWindow(true);
          return;
        }
      }
    }

    // Detect general location requests
    if (hasLocationMention && !mentionedResource) {
      // Show a sample location (Springfield city center)
      setContextualContent({
        type: 'location',
        data: {
          address: 'Springfield, IL 62701',
          coordinates: { lat: 39.7817, lng: -89.6501 }
        },
        title: 'Springfield, IL',
        subtitle: 'Service Area'
      });
      setShowContextualWindow(true);
    }
  };

  const sendMessageMutation = useMutation({
    mutationFn: async (messageText: string): Promise<ChatResponse> => {
      // Check for survey triggers before sending
      if (checkSurveyTriggers(messageText)) {
        return { 
          userMessage: { id: Date.now().toString(), message: messageText, isUser: true, timestamp: new Date() },
          aiMessage: { id: (Date.now() + 1).toString(), message: `I've opened the ${messageText.toLowerCase().includes('supervision') ? 'supervision' : 'demographics'} survey for you. Please complete it to help us provide better personalized support.`, isUser: false, timestamp: new Date() },
          suggestions: [] 
        };
      }
      
      const response = await apiRequest("POST", "/api/chat", {
        message: messageText,
        playbookId,
        language,
      });
      return response.json() as Promise<ChatResponse>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat"] });
      setSuggestions(data.suggestions || []);
      setMessage("");
      
      // Detect contextual content from the conversation
      if (data.aiMessage?.message) {
        detectContextualContent(data.userMessage.message, data.aiMessage.message);
      }

      // Check if the user message triggers contextual questions
      if (data.userMessage?.message && data.aiMessage?.message) {
        const detectedContext = detectSurveyContext(data.userMessage.message);
        if (detectedContext && !surveyDismissed.has(detectedContext)) {
          console.log('🔍 Detected survey context:', detectedContext, 'from message:', data.userMessage.message);
          
          // Add contextual question to the AI response
          setTimeout(() => {
            const contextualQuestion = getContextualQuestion(detectedContext, data.userMessage.message);
            console.log('🎯 Generated contextual question:', contextualQuestion);
            if (contextualQuestion) {
              // Add the contextual question as a follow-up AI message
              const followUpMessage = {
                id: `contextual-${Date.now()}`,
                message: contextualQuestion,
                isUser: false,
                timestamp: new Date()
              };
              
              console.log('💬 Adding contextual follow-up message:', followUpMessage);
              
              // Add directly to cache for immediate display - this works
              queryClient.setQueryData(['/api/chat', playbookId || "general"], (old: ChatMessageData[]) => {
                const updated = [...(old || []), followUpMessage];
                console.log('📝 Added contextual question to cache:', updated.length);
                return updated;
              });
              
              // Mark this context as handled to avoid repeating
              setSurveyDismissed(prev => new Set(Array.from(prev).concat(detectedContext)));
            }
          }, 1500);
        }
      }
      
      // If a step was completed, invalidate progress queries and show feedback
      if (data.stepCompleted && playbookId) {
        const stepCompleted = data.stepCompleted;
        
        // Update progress cache directly to ensure immediate UI update
        queryClient.setQueryData(['/api/progress', playbookId], (old: any) => {
          if (!old) return old;
          return {
            ...old,
            progressPercentage: stepCompleted.progressPercentage,
            completedSteps: [...(old.completedSteps || []), stepCompleted.stepId].filter((id, index, arr) => arr.indexOf(id) === index) // Remove duplicates
          };
        });
        
        // Also invalidate queries to ensure fresh data from server
        setTimeout(() => {
          queryClient.invalidateQueries({ queryKey: ["/api/progress"] });
          queryClient.invalidateQueries({ queryKey: ["/api/user"] });
        }, 100);
        
        // Show completion feedback
        setTimeout(() => {
          const completionMessage = {
            id: `completion-${Date.now()}`,
            message: `✅ ${t('stepCompleted')} ${stepCompleted.progressPercentage}${t('progressNowAt')}`,
            isUser: false,
            timestamp: new Date()
          };
          // Add the completion message to chat
          queryClient.setQueryData(['/api/chat', playbookId], (old: ChatMessageData[]) => [
            ...(old || []),
            completionMessage
          ]);
        }, 1000);
      }
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initialize speech recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      setSpeechSupported(true);
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = language === 'es' ? 'es-ES' : 'en-US';
      
      recognition.onstart = () => {
        setIsListening(true);
      };
      
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setMessage(transcript);
        setIsListening(false);
      };
      
      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };
      
      recognition.onend = () => {
        setIsListening(false);
      };
      
      recognitionRef.current = recognition;
    }
  }, [language]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim()) {
      sendMessageMutation.mutate(message.trim());
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setMessage(suggestion);
  };

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      recognitionRef.current.start();
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-neutral-100 overflow-hidden">
        <div className="border-b border-neutral-100 p-4">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-success-500 rounded-full flex items-center justify-center mr-3">
              <Bot className="text-white" size={16} />
            </div>
            <h3 className="font-semibold text-neutral-800">{t('aiAssistant')}</h3>
            <span className="ml-2 px-2 py-1 bg-success-100 text-success-600 text-xs rounded-full">
              {t('loading')}
            </span>
          </div>
        </div>
        <div className="h-96 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
            <p className="text-sm text-neutral-500 mt-2">{t('loadingChat')}</p>
          </div>
        </div>
      </div>
    );
  }

  // Function to manually trigger contextual content from keywords
  const handleManualContextTrigger = (messageText: string) => {
    detectContextualContent(messageText, '');
  };

  // Function to get contextual questions based on detected context
  const getContextualQuestion = (context: string, userMessage: string): string | null => {
    const contextQuestions = {
      benefits: [
        "To help you better with benefits, could you tell me which benefits you're currently receiving? (SNAP, Medicaid, TANF, etc.)",
        "Are you supporting any children or dependents? This affects which benefits you might qualify for.",
        "Do you have any disabilities that might affect your work or daily activities?",
        "What's your current monthly income situation? This helps determine benefit eligibility."
      ],
      housing: [
        "To help find housing options, are you currently staying somewhere temporarily or do you need immediate shelter?",
        "Do you have any children with you who would need housing too?",
        "What's your budget range for housing, including any assistance programs you might qualify for?",
        "Are there any specific areas where you need to stay for work or family reasons?"
      ],
      employment: [
        "What type of work are you most interested in or have experience with?",
        "Do you have any certifications or skills that might help with job searching?",
        "Are you looking for immediate employment or would you be interested in training programs first?",
        "Do you have reliable transportation to get to work?"
      ],
      veteran: [
        "What branch of the military did you serve in and for how long?",
        "Do you have your DD-214 discharge papers? These are important for accessing VA benefits.",
        "Are you currently receiving any VA benefits or have you applied for them?",
        "Do you have any service-connected disabilities or injuries?"
      ]
    };

    const questions = contextQuestions[context as keyof typeof contextQuestions];
    if (!questions || questions.length === 0) return null;

    // For now, return the first question - in a full implementation, 
    // you'd track which questions have been asked
    return questions[0];
  };

  return (
    <div className="relative">
      {/* Contextual Window */}
      {showContextualWindow && contextualContent && (
        <div className="mb-2 sm:mb-4">
          <ContextualWindow
            isVisible={showContextualWindow}
            content={contextualContent}
            onClose={() => setShowContextualWindow(false)}
          />
        </div>
      )}

      <SurveyModal 
        isOpen={showSurvey.open}
        onClose={() => setShowSurvey({ ...showSurvey, open: false })}
        surveyType={showSurvey.type}
      />


      
      <div className="bg-white rounded-xl shadow-sm border border-neutral-100 overflow-hidden">
        <div className="border-b border-neutral-100 p-4">
        <div className="flex items-center">
          <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-success-500 rounded-full flex items-center justify-center mr-3">
            <Bot className="text-white" size={16} />
          </div>
          <h3 className="font-semibold text-neutral-800">{t('aiAssistant')}</h3>
          <span className="ml-2 px-2 py-1 bg-success-100 text-success-600 text-xs rounded-full">
            {t('online')}
          </span>
        </div>
        {playbookTitle && (
          <p className="text-xs text-neutral-500 mt-1">
{t('helpingWith')} {playbookTitle}
          </p>
        )}
      </div>

      {/* Chat Messages */}
      <div className="h-96 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-success-500 rounded-full flex items-center justify-center flex-shrink-0">
              <Bot className="text-white" size={14} />
            </div>
            <div className="bg-neutral-100 rounded-xl rounded-tl-sm p-4 max-w-md">
              <p className="text-sm text-neutral-800">
                {t('aiChatGreeting')}
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start space-x-3 ${
                msg.isUser ? "justify-end" : ""
              }`}
            >
              {msg.isUser ? (
                <>
                  <div className="bg-primary-500 rounded-xl rounded-tr-sm p-4 max-w-md">
                    {/* Check if message contains image URL */}
                    {msg.message.includes('https://storage.googleapis.com/') ? (
                      <div className="space-y-2">
                        {msg.message.split('https://storage.googleapis.com/').map((part, index) => {
                          if (index === 0) {
                            return part ? <p key={index} className="text-sm text-white">{part}</p> : null;
                          }
                          const imageUrl = 'https://storage.googleapis.com/' + part.split(' ')[0];
                          const remainingText = part.substring(part.split(' ')[0].length);
                          return (
                            <div key={index} className="space-y-2">
                              <div className="max-w-48">
                                <ImagePreview src={imageUrl} className="rounded-lg" />
                              </div>
                              {remainingText && <p className="text-sm text-white">{remainingText}</p>}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-white">{msg.message}</p>
                    )}
                  </div>
                  <div className="w-8 h-8 bg-neutral-400 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="text-white" size={14} />
                  </div>
                </>
              ) : (
                <>
                  <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-success-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <Bot className="text-white" size={14} />
                  </div>
                  <div className="bg-neutral-100 rounded-xl rounded-tl-sm p-4 max-w-md">
                    <div className="text-sm text-neutral-800 prose prose-sm max-w-none prose-neutral">
                      <ReactMarkdown 
                        remarkPlugins={[remarkGfm, remarkEmoji]}
                        components={{
                          // Customize heading styles to fit chat bubble
                          h1: ({ children }) => <h1 className="text-base font-bold mb-2">{children}</h1>,
                          h2: ({ children }) => <h2 className="text-sm font-bold mb-1">{children}</h2>,
                          h3: ({ children }) => <h3 className="text-sm font-semibold mb-1">{children}</h3>,
                          // Customize paragraph spacing for better chat appearance
                          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                          // Style lists appropriately for chat
                          ul: ({ children }) => <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>,
                          ol: ({ children }) => <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>,
                          li: ({ children }) => <li className="text-sm">{children}</li>,
                          // Style code blocks
                          code: ({ children }) => <code className="bg-neutral-200 px-1 py-0.5 rounded text-xs font-mono">{children}</code>,
                          pre: ({ children }) => <pre className="bg-neutral-200 p-2 rounded text-xs overflow-x-auto mb-2">{children}</pre>,
                          // Style blockquotes
                          blockquote: ({ children }) => <blockquote className="border-l-2 border-primary-300 pl-2 italic text-neutral-600 mb-2">{children}</blockquote>,
                          // Style links
                          a: ({ href, children }) => <a href={href} className="text-primary-600 hover:text-primary-700 underline" target="_blank" rel="noopener noreferrer">{children}</a>,
                        }}
                      >
                        {msg.message}
                      </ReactMarkdown>
                    </div>
                  </div>
                </>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <div className="border-t border-neutral-100 p-4">
          <p className="text-sm text-neutral-600 mb-3 font-medium">{t('suggestedQuestions')}</p>
          <div className="flex flex-wrap gap-3">
            {suggestions.map((suggestion, index) => (
              <button
                key={index}
                onClick={() => {
                  handleSuggestionClick(suggestion);
                  handleManualContextTrigger(suggestion);
                }}
                className="text-sm bg-neutral-100 hover:bg-primary-50 hover:text-primary-700 hover:border-primary-200 text-neutral-700 px-4 py-2 rounded-xl border border-neutral-200 transition-all duration-200 font-medium"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Speech Recording Status */}
      {isListening && (
        <div className="border-t border-red-200 bg-red-50 p-3">
          <div className="flex items-center justify-center space-x-2">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              <Volume2 className="text-red-600 animate-pulse" size={16} />
              <span className="text-sm font-medium text-red-700">{t('recording')}</span>
            </div>
            <div className="flex space-x-1 ml-4">
              <div className="w-1 h-4 bg-red-400 rounded-full animate-pulse"></div>
              <div className="w-1 h-6 bg-red-500 rounded-full animate-pulse" style={{ animationDelay: '0.1s' }}></div>
              <div className="w-1 h-3 bg-red-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
              <div className="w-1 h-5 bg-red-500 rounded-full animate-pulse" style={{ animationDelay: '0.3s' }}></div>
              <div className="w-1 h-2 bg-red-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
            </div>
          </div>
          <p className="text-xs text-red-600 text-center mt-2">{t('speakClearly')}</p>
        </div>
      )}

      {/* Chat Input */}
      <div className="border-t border-neutral-100 p-4">
        <form onSubmit={handleSendMessage} className="flex space-x-3">
          <div className="flex-1 relative">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={isListening ? t('listeningSpeak') : t('askAnything')}
              className={`w-full border border-neutral-200 rounded-xl px-4 py-3 pr-20 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent mobile-transition ${
                isListening ? 'border-red-400 bg-red-50' : ''
              }`}
              disabled={sendMessageMutation.isPending || isListening}
            />
            {/* Image Upload Button */}
            <div className="absolute right-12 top-1/2 transform -translate-y-1/2">
              <ImageUploader
                onComplete={(result) => {
                  console.log('Image uploaded:', result);
                  if (result.successful?.[0]?.uploadURL) {
                    // Convert the full storage URL to our object path
                    const imageUrl = result.successful[0].uploadURL;
                    const objectPath = imageUrl.replace(/^https:\/\/storage\.googleapis\.com\/[^\/]+/, '/objects');
                    setMessage(`Here's an image: ${window.location.origin}${objectPath}`);
                  }
                }}
                enableAnalysis={true}
                onAnalysisComplete={(data) => {
                  console.log('Analysis complete:', data);
                  // Add an analysis message to the chat
                  const analysisMessage = `I've analyzed your image and found:\n\n**Document Type:** ${data.documentType}\n**Confidence:** ${Math.round(data.confidence * 100)}%\n\nThis data can help auto-fill forms. Would you like me to help with anything specific?`;
                  setMessage(analysisMessage);
                }}
                buttonClassName="w-8 h-8 bg-neutral-100 text-neutral-600 hover:bg-neutral-200 hover:scale-105 p-0 min-h-0 border-0"
              >
                <ImageIcon size={16} />
              </ImageUploader>
            </div>
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              disabled={sendMessageMutation.isPending || !speechSupported}
              className={`absolute right-3 top-1/2 transform -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 touch-feedback bouncy-press ${
                isListening 
                  ? 'bg-red-500 text-white hover:bg-red-600 shadow-lg scale-110' 
                  : speechSupported
                  ? 'bg-primary-100 text-primary-600 hover:bg-primary-200 hover:scale-105'
                  : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
              }`}
              title={!speechSupported ? t('speechNotSupported') : isListening ? t('stopListening') : t('clickToSpeak')}
            >
              {isListening ? (
                <MicOff size={16} className="animate-pulse" />
              ) : (
                <Mic size={16} />
              )}
            </button>
          </div>
          <button
            type="submit"
            disabled={!message.trim() || sendMessageMutation.isPending || isListening}
            className="bg-primary-500 text-white px-6 py-3 rounded-xl hover:bg-primary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed touch-feedback bouncy-press"
          >
            {sendMessageMutation.isPending ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : (
              <Send size={16} />
            )}
          </button>
        </form>
        <div className="flex items-center justify-center space-x-4 mt-2">
          <p className="text-xs text-neutral-500 flex items-center">
            <Mic size={12} className="mr-1" />
            {speechSupported ? t('clickMicrophoneToSpeak') : t('speechRecognitionNotAvailable')}
          </p>
          <p className="text-xs text-neutral-500 flex items-center">
            <ImageIcon size={12} className="mr-1" />
            Click to add images
          </p>
        </div>
      </div>
      </div>
    </div>
  );
}