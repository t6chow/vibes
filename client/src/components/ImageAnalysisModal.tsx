import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { User, Briefcase, GraduationCap, Award, Copy, Check, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export interface ExtractedData {
  demographics: {
    name?: string;
    dateOfBirth?: string;
    age?: number;
    gender?: string;
    race?: string;
    address?: string;
    phoneNumber?: string;
    email?: string;
    ssn?: string;
    emergencyContact?: {
      name?: string;
      relationship?: string;
      phone?: string;
    };
  };
  activityHistory: Array<{
    documentType: string;
    date?: string;
    institution?: string;
    activities?: string[];
    achievements?: string[];
    certifications?: string[];
    employmentHistory?: Array<{
      employer?: string;
      position?: string;
      duration?: string;
    }>;
    educationHistory?: Array<{
      institution?: string;
      degree?: string;
      year?: string;
    }>;
  }>;
  documentType: string;
  confidence: number;
  rawText?: string;
  suggestedFields?: string[];
}

interface ImageAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  extractedData: ExtractedData | null;
  isAnalyzing: boolean;
  onUseData?: (data: ExtractedData) => void;
}

export function ImageAnalysisModal({ 
  isOpen, 
  onClose, 
  imageUrl, 
  extractedData, 
  isAnalyzing,
  onUseData 
}: ImageAnalysisModalProps) {
  const [copiedFields, setCopiedFields] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  const copyToClipboard = async (text: string, fieldName: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFields(prev => new Set([...prev, fieldName]));
      setTimeout(() => {
        setCopiedFields(prev => {
          const newSet = new Set(prev);
          newSet.delete(fieldName);
          return newSet;
        });
      }, 2000);
      
      toast({
        title: "Copied to clipboard",
        description: `${fieldName} has been copied to your clipboard`,
      });
    } catch (err) {
      toast({
        title: "Copy failed",
        description: "Unable to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return "bg-green-100 text-green-800";
    if (confidence >= 0.6) return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  };

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 0.8) return "High Confidence";
    if (confidence >= 0.6) return "Medium Confidence";
    return "Low Confidence";
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <AlertCircle size={20} />
            <span>Document Analysis Results</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Image Preview */}
          <div className="flex justify-center">
            <img
              src={imageUrl}
              alt="Analyzed document"
              className="max-h-48 w-auto rounded-lg shadow-sm border"
            />
          </div>

          {isAnalyzing ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto mb-4"></div>
              <p className="text-sm text-neutral-600">Analyzing document for demographic data and activity history...</p>
            </div>
          ) : extractedData ? (
            <div className="space-y-4">
              {/* Confidence and Document Type */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-medium">Document Type:</span>
                  <Badge variant="outline">{extractedData.documentType}</Badge>
                </div>
                <Badge className={getConfidenceColor(extractedData.confidence)}>
                  {getConfidenceLabel(extractedData.confidence)} ({Math.round(extractedData.confidence * 100)}%)
                </Badge>
              </div>

              <Separator />

              {/* Demographics Section */}
              {Object.keys(extractedData.demographics).length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <User size={20} />
                      <span>Demographic Information</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {extractedData.demographics.name && (
                      <div className="flex items-center justify-between p-2 bg-neutral-50 rounded">
                        <div>
                          <span className="font-medium">Name:</span>
                          <span className="ml-2">{extractedData.demographics.name}</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(extractedData.demographics.name!, 'Name')}
                        >
                          {copiedFields.has('Name') ? <Check size={16} /> : <Copy size={16} />}
                        </Button>
                      </div>
                    )}

                    {extractedData.demographics.dateOfBirth && (
                      <div className="flex items-center justify-between p-2 bg-neutral-50 rounded">
                        <div>
                          <span className="font-medium">Date of Birth:</span>
                          <span className="ml-2">{extractedData.demographics.dateOfBirth}</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(extractedData.demographics.dateOfBirth!, 'Date of Birth')}
                        >
                          {copiedFields.has('Date of Birth') ? <Check size={16} /> : <Copy size={16} />}
                        </Button>
                      </div>
                    )}

                    {extractedData.demographics.gender && (
                      <div className="flex items-center justify-between p-2 bg-neutral-50 rounded">
                        <div>
                          <span className="font-medium">Gender:</span>
                          <span className="ml-2">{extractedData.demographics.gender}</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(extractedData.demographics.gender!, 'Gender')}
                        >
                          {copiedFields.has('Gender') ? <Check size={16} /> : <Copy size={16} />}
                        </Button>
                      </div>
                    )}

                    {extractedData.demographics.race && (
                      <div className="flex items-center justify-between p-2 bg-neutral-50 rounded">
                        <div>
                          <span className="font-medium">Race/Ethnicity:</span>
                          <span className="ml-2">{extractedData.demographics.race}</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(extractedData.demographics.race!, 'Race/Ethnicity')}
                        >
                          {copiedFields.has('Race/Ethnicity') ? <Check size={16} /> : <Copy size={16} />}
                        </Button>
                      </div>
                    )}

                    {extractedData.demographics.address && (
                      <div className="flex items-center justify-between p-2 bg-neutral-50 rounded">
                        <div>
                          <span className="font-medium">Address:</span>
                          <span className="ml-2">{extractedData.demographics.address}</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(extractedData.demographics.address!, 'Address')}
                        >
                          {copiedFields.has('Address') ? <Check size={16} /> : <Copy size={16} />}
                        </Button>
                      </div>
                    )}

                    {extractedData.demographics.phoneNumber && (
                      <div className="flex items-center justify-between p-2 bg-neutral-50 rounded">
                        <div>
                          <span className="font-medium">Phone:</span>
                          <span className="ml-2">{extractedData.demographics.phoneNumber}</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(extractedData.demographics.phoneNumber!, 'Phone')}
                        >
                          {copiedFields.has('Phone') ? <Check size={16} /> : <Copy size={16} />}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Activity History Section */}
              {extractedData.activityHistory.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Briefcase size={20} />
                      <span>Activity History</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {extractedData.activityHistory.map((activity, index) => (
                      <div key={index} className="p-4 bg-neutral-50 rounded-lg space-y-3">
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline">{activity.documentType}</Badge>
                          {activity.date && <span className="text-sm text-neutral-600">{activity.date}</span>}
                          {activity.institution && <span className="text-sm text-neutral-600">• {activity.institution}</span>}
                        </div>

                        {activity.employmentHistory && activity.employmentHistory.length > 0 && (
                          <div>
                            <h4 className="flex items-center text-sm font-medium mb-2">
                              <Briefcase size={16} className="mr-1" />
                              Employment
                            </h4>
                            {activity.employmentHistory.map((job, jobIndex) => (
                              <div key={jobIndex} className="text-sm text-neutral-700 ml-5">
                                {job.position} at {job.employer} ({job.duration})
                              </div>
                            ))}
                          </div>
                        )}

                        {activity.educationHistory && activity.educationHistory.length > 0 && (
                          <div>
                            <h4 className="flex items-center text-sm font-medium mb-2">
                              <GraduationCap size={16} className="mr-1" />
                              Education
                            </h4>
                            {activity.educationHistory.map((edu, eduIndex) => (
                              <div key={eduIndex} className="text-sm text-neutral-700 ml-5">
                                {edu.degree} from {edu.institution} ({edu.year})
                              </div>
                            ))}
                          </div>
                        )}

                        {activity.certifications && activity.certifications.length > 0 && (
                          <div>
                            <h4 className="flex items-center text-sm font-medium mb-2">
                              <Award size={16} className="mr-1" />
                              Certifications
                            </h4>
                            <div className="flex flex-wrap gap-1 ml-5">
                              {activity.certifications.map((cert, certIndex) => (
                                <Badge key={certIndex} variant="secondary">{cert}</Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {activity.achievements && activity.achievements.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium mb-2">Achievements</h4>
                            <ul className="list-disc list-inside text-sm text-neutral-700 ml-5">
                              {activity.achievements.map((achievement, achIndex) => (
                                <li key={achIndex}>{achievement}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* Raw Text (if available) */}
              {extractedData.rawText && (
                <Card>
                  <CardHeader>
                    <CardTitle>Extracted Text</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="p-3 bg-neutral-100 rounded text-sm font-mono max-h-32 overflow-y-auto">
                      {extractedData.rawText}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-neutral-500">
              <AlertCircle size={48} className="mx-auto mb-4 opacity-50" />
              <p>No data could be extracted from this image.</p>
            </div>
          )}
        </div>

        <DialogFooter className="space-x-2">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {extractedData && onUseData && (
            <Button onClick={() => onUseData(extractedData)}>
              Use This Data
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}