import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { ClipboardList, X, CheckCircle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface SurveyQuestion {
  id: string;
  type: 'text' | 'select' | 'radio' | 'checkbox' | 'multiselect';
  label: string;
  placeholder?: string;
  required?: boolean;
  options?: string[];
  description?: string;
  relevantKeywords?: string[];
}

interface ContextualSurveyProps {
  context: string;
  onComplete?: (data: Record<string, any>) => void;
  onDismiss?: () => void;
  className?: string;
}

// Context-based survey configurations
const SURVEY_CONTEXTS = {
  veteran: {
    title: "Veteran Information",
    description: "Help us provide veteran-specific resources",
    badge: "Veteran Benefits",
    questions: [
      {
        id: "isVeteran",
        type: "radio" as const,
        label: "Are you a military veteran?",
        required: true,
        options: ["Yes", "No", "Prefer not to answer"]
      },
      {
        id: "branchOfService",
        type: "select" as const,
        label: "Branch of service",
        placeholder: "Select branch",
        options: ["Army", "Navy", "Air Force", "Marines", "Coast Guard", "Space Force", "National Guard", "Reserves"]
      },
      {
        id: "serviceYears",
        type: "text" as const,
        label: "Years of service",
        placeholder: "e.g., 2010-2016"
      },
      {
        id: "dischargeType",
        type: "select" as const,
        label: "Discharge type",
        options: ["Honorable", "General under honorable conditions", "Other than honorable", "Bad conduct", "Dishonorable", "Prefer not to answer"]
      },
      {
        id: "vaContact",
        type: "radio" as const,
        label: "Have you previously contacted the VA for benefits?",
        options: ["Yes", "No", "Not sure"]
      }
    ]
  },
  housing: {
    title: "Housing Situation",
    description: "Help us find appropriate housing resources",
    badge: "Housing Support",
    questions: [
      {
        id: "currentHousingSituation",
        type: "select" as const,
        label: "Current living situation",
        required: true,
        options: ["Transitional housing", "Staying with family/friends", "Homeless/unsheltered", "Temporary housing", "Other"]
      },
      {
        id: "housingNeeds",
        type: "checkbox" as const,
        label: "What type of housing assistance do you need?",
        options: ["Emergency shelter", "Transitional housing", "Permanent housing", "Housing vouchers", "Rental assistance", "Utility assistance"]
      },
      {
        id: "hasChildren",
        type: "radio" as const,
        label: "Do you have children who will live with you?",
        options: ["Yes", "No"]
      },
      {
        id: "housingBudget",
        type: "select" as const,
        label: "Monthly housing budget",
        options: ["Under $500", "$500-800", "$800-1200", "$1200-1800", "Over $1800", "Unsure"]
      },
      {
        id: "preferredLocation",
        type: "text" as const,
        label: "Preferred city or area",
        placeholder: "Enter city or neighborhood"
      }
    ]
  },
  employment: {
    title: "Employment Information",
    description: "Help us connect you with job opportunities",
    badge: "Employment Support",
    questions: [
      {
        id: "employmentStatus",
        type: "select" as const,
        label: "Current employment status",
        required: true,
        options: ["Unemployed", "Part-time employed", "Full-time employed", "Self-employed", "Seeking employment"]
      },
      {
        id: "workExperience",
        type: "checkbox" as const,
        label: "What type of work experience do you have?",
        options: ["Construction", "Food service", "Retail", "Manufacturing", "Transportation", "Skilled trades", "Office work", "Customer service", "Other"]
      },
      {
        id: "hasTransportation",
        type: "radio" as const,
        label: "Do you have reliable transportation?",
        options: ["Yes, own vehicle", "Yes, public transit", "Limited transportation", "No transportation"]
      },
      {
        id: "workPreferences",
        type: "select" as const,
        label: "Preferred work schedule",
        options: ["Full-time", "Part-time", "Flexible hours", "Night shift", "Weekend work", "No preference"]
      },
      {
        id: "needsTraining",
        type: "radio" as const,
        label: "Are you interested in job training programs?",
        options: ["Yes", "No", "Maybe"]
      }
    ]
  },
  benefits: {
    title: "Benefits Information",
    description: "Help us identify available benefit programs",
    badge: "Benefits Support",
    questions: [
      {
        id: "currentBenefits",
        type: "checkbox" as const,
        label: "Which benefits are you currently receiving?",
        options: ["SNAP (Food stamps)", "Medicaid", "TANF", "Social Security", "Unemployment", "Housing assistance", "None"]
      },
      {
        id: "hasChildren",
        type: "radio" as const,
        label: "Do you have dependent children?",
        options: ["Yes", "No"]
      },
      {
        id: "hasDisability",
        type: "radio" as const,
        label: "Do you have a disability?",
        options: ["Yes", "No", "Prefer not to answer"]
      },
      {
        id: "needsHealthcare",
        type: "radio" as const,
        label: "Do you need healthcare coverage?",
        options: ["Yes, urgently", "Yes, but not urgent", "No", "Already covered"]
      },
      {
        id: "monthlyIncome",
        type: "select" as const,
        label: "Estimated monthly income",
        options: ["$0", "Under $500", "$500-1000", "$1000-1500", "$1500-2000", "Over $2000", "Prefer not to answer"]
      }
    ]
  }
};

// Keywords that trigger different survey contexts
const CONTEXT_KEYWORDS = {
  veteran: ["veteran", "military", "va benefits", "gi bill", "discharge", "military service", "army", "navy", "marine", "air force", "combat", "deployment"],
  housing: ["housing", "homeless", "shelter", "apartment", "rent", "live", "staying", "place to stay", "roof", "home", "residence"],
  employment: ["job", "work", "employment", "hiring", "resume", "interview", "career", "employer", "skills", "workplace"],
  benefits: ["benefits", "snap", "food stamps", "medicaid", "welfare", "assistance", "social security", "healthcare", "government assistance", "public assistance"]
};

function detectSurveyContext(text: string): keyof typeof SURVEY_CONTEXTS | null {
  const lowerText = text.toLowerCase();
  
  // Create a scoring system to find the best matching context
  const contextScores: Record<string, number> = {};
  
  for (const [context, keywords] of Object.entries(CONTEXT_KEYWORDS)) {
    let score = 0;
    for (const keyword of keywords) {
      if (lowerText.includes(keyword)) {
        // Give higher scores for longer, more specific matches
        score += keyword.length;
      }
    }
    if (score > 0) {
      contextScores[context] = score;
    }
  }
  
  // Return the context with the highest score, if any
  if (Object.keys(contextScores).length === 0) {
    return null;
  }
  
  const bestContext = Object.entries(contextScores).reduce((a, b) => 
    contextScores[a[0]] > contextScores[b[0]] ? a : b
  )[0];
  
  return bestContext as keyof typeof SURVEY_CONTEXTS;
}

export function ContextualSurvey({ context, onComplete, onDismiss, className }: ContextualSurveyProps) {
  const [responses, setResponses] = useState<Record<string, any>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  
  const contextKey = detectSurveyContext(context) || 'benefits';
  const surveyConfig = SURVEY_CONTEXTS[contextKey];
  
  console.log('🚀 ContextualSurvey rendering with:', { context, contextKey, surveyConfig: surveyConfig.title });
  
  const handleInputChange = (questionId: string, value: any) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    try {
      // Check required fields
      const requiredQuestions = surveyConfig.questions.filter(q => (q as any).required);
      const missingRequired = requiredQuestions.filter(q => !responses[q.id]);
      
      if (missingRequired.length > 0) {
        toast({
          title: "Required fields missing",
          description: "Please complete all required fields before submitting.",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }
      
      // Submit the survey data
      await apiRequest('/api/surveys/contextual', 'POST', {
        context: contextKey,
        responses,
        triggeredBy: context
      });
      
      toast({
        title: "Survey completed",
        description: "Thank you! We'll use this information to provide better assistance.",
      });
      
      onComplete?.(responses);
      
    } catch (error) {
      console.error('Survey submission failed:', error);
      toast({
        title: "Submission failed",
        description: "Unable to save survey responses. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderQuestion = (question: SurveyQuestion) => {
    const value = responses[question.id];
    
    switch (question.type) {
      case 'text':
        return (
          <Input
            placeholder={question.placeholder}
            value={value || ''}
            onChange={(e) => handleInputChange(question.id, e.target.value)}
          />
        );
        
      case 'select':
        return (
          <Select value={value || ''} onValueChange={(val) => handleInputChange(question.id, val)}>
            <SelectTrigger>
              <SelectValue placeholder={question.placeholder || 'Select an option'} />
            </SelectTrigger>
            <SelectContent>
              {question.options?.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
        
      case 'radio':
        return (
          <RadioGroup value={value || ''} onValueChange={(val) => handleInputChange(question.id, val)}>
            {question.options?.map((option) => (
              <div key={option} className="flex items-center space-x-2">
                <RadioGroupItem value={option} id={`${question.id}-${option}`} />
                <Label htmlFor={`${question.id}-${option}`} className="text-sm">
                  {option}
                </Label>
              </div>
            ))}
          </RadioGroup>
        );
        
      case 'checkbox':
        const selectedOptions = value || [];
        return (
          <div className="space-y-2">
            {question.options?.map((option) => (
              <div key={option} className="flex items-center space-x-2">
                <Checkbox
                  id={`${question.id}-${option}`}
                  checked={selectedOptions.includes(option)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      handleInputChange(question.id, [...selectedOptions, option]);
                    } else {
                      handleInputChange(question.id, selectedOptions.filter((o: string) => o !== option));
                    }
                  }}
                />
                <Label htmlFor={`${question.id}-${option}`} className="text-sm">
                  {option}
                </Label>
              </div>
            ))}
          </div>
        );
        
      default:
        return null;
    }
  };

  return (
    <Card className={`mobile-slide-up ${className}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
              <ClipboardList size={16} className="text-primary-600" />
            </div>
            <div>
              <CardTitle className="text-lg">{surveyConfig.title}</CardTitle>
              <p className="text-sm text-neutral-600 mt-1">{surveyConfig.description}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="secondary" className="text-xs">
              {surveyConfig.badge}
            </Badge>
            {onDismiss && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onDismiss}
                className="w-6 h-6 p-0 hover:bg-neutral-100"
              >
                <X size={14} />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="bg-blue-50 p-3 rounded-lg flex items-start space-x-2">
          <AlertCircle size={16} className="text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-blue-800">
            <p className="font-medium mb-1">Why are we asking this?</p>
            <p>Based on our conversation, this information will help us provide more relevant resources and assistance.</p>
          </div>
        </div>
        
        <Separator />
        
        <div className="space-y-5">
          {surveyConfig.questions.map((question, index) => (
            <div key={question.id} className="space-y-2">
              <Label className="text-sm font-medium flex items-center space-x-1">
                <span>{question.label}</span>
                {(question as any).required && <span className="text-red-500">*</span>}
              </Label>
              {(question as any).description && (
                <p className="text-xs text-neutral-500">{(question as any).description}</p>
              )}
              {renderQuestion(question)}
            </div>
          ))}
        </div>
        
        <Separator />
        
        <div className="flex items-center justify-between pt-2">
          <div className="text-xs text-neutral-500">
            Fields marked with * are required
          </div>
          <div className="flex space-x-2">
            {onDismiss && (
              <Button variant="outline" onClick={onDismiss} disabled={isSubmitting}>
                Skip
              </Button>
            )}
            <Button onClick={handleSubmit} disabled={isSubmitting} className="touch-feedback">
              {isSubmitting ? (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Saving...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <CheckCircle size={16} />
                  <span>Complete Survey</span>
                </div>
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Export the context detection function for use in chat
export { detectSurveyContext, SURVEY_CONTEXTS };