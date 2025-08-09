import { useState } from "react";
import { ImageUploader } from "@/components/ImageUploader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Scan, User, FileText, Camera, CheckCircle } from "lucide-react";
import type { ExtractedData } from "@/components/ImageAnalysisModal";

export default function DemoAnalysisPage() {
  const [lastAnalysis, setLastAnalysis] = useState<ExtractedData | null>(null);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);

  const handleAnalysisComplete = (data: ExtractedData) => {
    setLastAnalysis(data);
    setHasAnalyzed(true);
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return "bg-green-100 text-green-800";
    if (confidence >= 0.6) return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  };

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl mobile-slide-up">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-10 h-10 bg-gradient-to-r from-primary-500 to-success-500 rounded-xl flex items-center justify-center">
            <Scan className="text-white" size={20} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-neutral-800">AI Document Analysis</h1>
            <p className="text-sm text-neutral-600">Upload documents to extract demographic data and activity history</p>
          </div>
        </div>
      </div>

      {/* Upload Section */}
      <Card className="mb-6 mobile-slide-up">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Camera size={20} />
            <span>Upload Document for Analysis</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center space-y-4">
            <ImageUploader
              maxNumberOfFiles={1}
              enableAnalysis={true}
              onAnalysisComplete={handleAnalysisComplete}
              buttonClassName="bg-primary-500 hover:bg-primary-600 text-white px-8 py-4 text-lg"
            >
              <div className="flex items-center gap-3">
                <FileText size={24} />
                <span>Upload & Analyze Document</span>
              </div>
            </ImageUploader>
            
            <div className="text-center text-sm text-neutral-600 space-y-1">
              <p>✓ Supports ID cards, resumes, certificates, forms</p>
              <p>✓ Extracts personal information and work history</p>
              <p>✓ AI-powered analysis with confidence ratings</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Analysis Results */}
      {lastAnalysis && (
        <Card className="mobile-slide-up">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <CheckCircle size={20} className="text-green-600" />
                <span>Analysis Complete</span>
              </div>
              <Badge className={getConfidenceColor(lastAnalysis.confidence)}>
                {Math.round(lastAnalysis.confidence * 100)}% Confidence
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Document Type */}
            <div>
              <h3 className="font-semibold text-neutral-800 mb-2">Document Type</h3>
              <Badge variant="outline" className="text-sm">
                {lastAnalysis.documentType}
              </Badge>
            </div>

            <Separator />

            {/* Demographics */}
            {Object.keys(lastAnalysis.demographics).length > 0 && (
              <div>
                <h3 className="font-semibold text-neutral-800 mb-3 flex items-center">
                  <User size={18} className="mr-2" />
                  Extracted Demographics
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {lastAnalysis.demographics.name && (
                    <div className="p-3 bg-neutral-50 rounded">
                      <span className="text-sm font-medium text-neutral-600">Name:</span>
                      <div className="text-neutral-800">{lastAnalysis.demographics.name}</div>
                    </div>
                  )}
                  {lastAnalysis.demographics.dateOfBirth && (
                    <div className="p-3 bg-neutral-50 rounded">
                      <span className="text-sm font-medium text-neutral-600">Date of Birth:</span>
                      <div className="text-neutral-800">{lastAnalysis.demographics.dateOfBirth}</div>
                    </div>
                  )}
                  {lastAnalysis.demographics.gender && (
                    <div className="p-3 bg-neutral-50 rounded">
                      <span className="text-sm font-medium text-neutral-600">Gender:</span>
                      <div className="text-neutral-800">{lastAnalysis.demographics.gender}</div>
                    </div>
                  )}
                  {lastAnalysis.demographics.address && (
                    <div className="p-3 bg-neutral-50 rounded">
                      <span className="text-sm font-medium text-neutral-600">Address:</span>
                      <div className="text-neutral-800">{lastAnalysis.demographics.address}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Activity History */}
            {lastAnalysis.activityHistory.length > 0 && (
              <div>
                <h3 className="font-semibold text-neutral-800 mb-3">Activity History</h3>
                <div className="space-y-3">
                  {lastAnalysis.activityHistory.map((activity, index) => (
                    <div key={index} className="p-4 border border-neutral-200 rounded-lg">
                      <div className="flex items-center space-x-2 mb-2">
                        <Badge variant="outline">{activity.documentType}</Badge>
                        {activity.institution && (
                          <span className="text-sm text-neutral-600">• {activity.institution}</span>
                        )}
                      </div>
                      
                      {activity.employmentHistory && activity.employmentHistory.length > 0 && (
                        <div className="mb-2">
                          <h4 className="text-sm font-medium text-neutral-700 mb-1">Employment</h4>
                          {activity.employmentHistory.map((job, jobIndex) => (
                            <div key={jobIndex} className="text-sm text-neutral-600 ml-2">
                              • {job.position} at {job.employer} ({job.duration})
                            </div>
                          ))}
                        </div>
                      )}
                      
                      {activity.educationHistory && activity.educationHistory.length > 0 && (
                        <div className="mb-2">
                          <h4 className="text-sm font-medium text-neutral-700 mb-1">Education</h4>
                          {activity.educationHistory.map((edu, eduIndex) => (
                            <div key={eduIndex} className="text-sm text-neutral-600 ml-2">
                              • {edu.degree} from {edu.institution} ({edu.year})
                            </div>
                          ))}
                        </div>
                      )}
                      
                      {activity.certifications && activity.certifications.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium text-neutral-700 mb-1">Certifications</h4>
                          <div className="flex flex-wrap gap-1 ml-2">
                            {activity.certifications.map((cert, certIndex) => (
                              <Badge key={certIndex} variant="secondary" className="text-xs">
                                {cert}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Suggested Actions */}
            <div className="bg-primary-50 p-4 rounded-lg">
              <h3 className="font-semibold text-primary-800 mb-2">Next Steps</h3>
              <div className="space-y-2 text-sm text-primary-700">
                <p>✓ This data can be used to auto-fill demographic surveys</p>
                <p>✓ Employment history helps with job application forms</p>
                <p>✓ Personal information assists with benefit applications</p>
                <div className="mt-3">
                  <Button 
                    onClick={() => {
                      // In a real app, this would navigate or trigger auto-fill
                      alert("This would auto-fill demographic survey forms with the extracted data!");
                    }}
                    className="bg-primary-600 hover:bg-primary-700 text-white"
                  >
                    Use Data to Auto-Fill Forms
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      {!hasAnalyzed && (
        <Card className="mobile-slide-up">
          <CardHeader>
            <CardTitle>How It Works</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div className="space-y-2">
                <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto">
                  <Camera size={20} className="text-primary-600" />
                </div>
                <h4 className="font-semibold">1. Upload</h4>
                <p className="text-sm text-neutral-600">Upload a clear photo of your document</p>
              </div>
              
              <div className="space-y-2">
                <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto">
                  <Scan size={20} className="text-primary-600" />
                </div>
                <h4 className="font-semibold">2. Analyze</h4>
                <p className="text-sm text-neutral-600">AI extracts text and identifies key information</p>
              </div>
              
              <div className="space-y-2">
                <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle size={20} className="text-primary-600" />
                </div>
                <h4 className="font-semibold">3. Use Data</h4>
                <p className="text-sm text-neutral-600">Auto-fill forms with extracted information</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}