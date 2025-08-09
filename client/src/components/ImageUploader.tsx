import { useState } from "react";
import type { ReactNode } from "react";
import Uppy from "@uppy/core";
import { DashboardModal } from "@uppy/react";
import "@uppy/core/dist/style.min.css";
import "@uppy/dashboard/dist/style.min.css";
import AwsS3 from "@uppy/aws-s3";
import type { UploadResult } from "@uppy/core";
import { Button } from "@/components/ui/button";
import { ImageAnalysisModal } from "./ImageAnalysisModal";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Camera } from "lucide-react";

// Import ExtractedData interface from ImageAnalysisModal
import type { ExtractedData } from "./ImageAnalysisModal";

interface ImageUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  onComplete?: (
    result: UploadResult<Record<string, unknown>, Record<string, unknown>>
  ) => void;
  buttonClassName?: string;
  children?: ReactNode;
  enableAnalysis?: boolean;
  onAnalysisComplete?: (data: ExtractedData) => void;
}

/**
 * A file upload component that renders as a button and provides a modal interface for
 * file management specifically optimized for image uploads.
 * 
 * Features:
 * - Renders as a customizable button that opens a file upload modal
 * - Provides a modal interface for:
 *   - Image selection
 *   - Image preview
 *   - Upload progress tracking
 *   - Upload status display
 * 
 * The component uses Uppy under the hood to handle all file upload functionality.
 * All file management features are automatically handled by the Uppy dashboard modal.
 * 
 * @param props - Component props
 * @param props.maxNumberOfFiles - Maximum number of files allowed to be uploaded
 *   (default: 1)
 * @param props.maxFileSize - Maximum file size in bytes (default: 10MB)
 * @param props.onComplete - Callback function called when upload is complete. Typically
 *   used to make post-upload API calls to update server state
 * @param props.buttonClassName - Optional CSS class name for the button
 * @param props.children - Content to be rendered inside the button
 */
export function ImageUploader({
  maxNumberOfFiles = 1,
  maxFileSize = 10485760, // 10MB default
  onComplete,
  buttonClassName,
  children,
  enableAnalysis = false,
  onAnalysisComplete,
}: ImageUploaderProps) {
  const [showModal, setShowModal] = useState(false);
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [analysisImageUrl, setAnalysisImageUrl] = useState<string>("");
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const { toast } = useToast();
  const [uppy] = useState(() =>
    new Uppy({
      restrictions: {
        maxNumberOfFiles,
        maxFileSize,
        allowedFileTypes: ['image/*'], // Only allow images
      },
      autoProceed: false,
    })
      .use(AwsS3, {
        shouldUseMultipart: false,
        getUploadParameters: async () => {
          const response = await fetch('/api/images/upload', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
          });
          
          if (!response.ok) {
            throw new Error('Failed to get upload URL');
          }
          
          const { uploadURL } = await response.json();
          
          return {
            method: 'PUT' as const,
            url: uploadURL,
          };
        },
      })
      .on("complete", (result) => {
        onComplete?.(result);
        setShowModal(false);
        
        // If analysis is enabled and we have a successful upload, analyze the image
        if (enableAnalysis && result.successful && result.successful.length > 0) {
          const uploadedFile = result.successful[0];
          const imageUrl = uploadedFile.uploadURL;
          if (imageUrl) {
            setAnalysisImageUrl(imageUrl);
            analyzeImage(imageUrl);
          }
        }
      })
  );

  const analyzeImage = async (imageUrl: string) => {
    setIsAnalyzing(true);
    setShowAnalysisModal(true);
    
    try {
      const response = await fetch('/api/images/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ imageUrl }),
      });
      
      if (!response.ok) {
        throw new Error('Analysis request failed');
      }
      
      const analysisData = await response.json();
      setExtractedData(analysisData);
      
      if (analysisData.confidence < 0.3) {
        toast({
          title: "Low confidence analysis",
          description: "The extracted data may not be accurate. Please review carefully.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Analysis failed:', error);
      toast({
        title: "Analysis failed",
        description: "Unable to analyze the uploaded image for demographic data.",
        variant: "destructive",
      });
      setExtractedData(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUseData = (data: ExtractedData) => {
    onAnalysisComplete?.(data);
    setShowAnalysisModal(false);
    toast({
      title: "Data extracted successfully",
      description: "The demographic data has been extracted and can be used to auto-fill forms.",
    });
  };

  return (
    <div>
      <Button 
        onClick={() => setShowModal(true)} 
        className={`touch-feedback bouncy-press ${buttonClassName}`}
        variant="outline"
      >
        {children || (
          <div className="flex items-center gap-2">
            <Camera size={20} />
            <span>Upload Image</span>
          </div>
        )}
      </Button>

      <DashboardModal
        uppy={uppy}
        open={showModal}
        onRequestClose={() => setShowModal(false)}
        proudlyDisplayPoweredByUppy={false}
        plugins={['Webcam']}
        note="Images only, up to 10 MB"
      />
      
      {enableAnalysis && (
        <ImageAnalysisModal
          isOpen={showAnalysisModal}
          onClose={() => setShowAnalysisModal(false)}
          imageUrl={analysisImageUrl}
          extractedData={extractedData}
          isAnalyzing={isAnalyzing}
          onUseData={handleUseData}
        />
      )}
    </div>
  );
}