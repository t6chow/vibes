import { useState } from "react";
import { useLanguage } from "@/context/language-context";
import { ImageUploader } from "@/components/ImageUploader";
import { ImagePreview } from "@/components/ImagePreview";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Camera, Upload, Image as ImageIcon, Trash2 } from "lucide-react";
import type { UploadResult } from "@uppy/core";

interface UploadedImage {
  id: string;
  url: string;
  name: string;
  uploadedAt: Date;
}

export default function ImageGalleryPage() {
  const { t } = useLanguage();
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const handleImageUpload = (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    console.log('Upload result:', result);
    setIsUploading(true);
    
    if (result.successful && result.successful.length > 0) {
      const newImages: UploadedImage[] = result.successful.map((file) => {
        // Convert the full storage URL to our object path
        const imageUrl = file.uploadURL || '';
        const objectPath = imageUrl.replace(/^https:\/\/storage\.googleapis\.com\/[^\/]+/, '/objects');
        
        return {
          id: file.id || crypto.randomUUID(),
          url: `${window.location.origin}${objectPath}`,
          name: file.name || 'Uploaded Image',
          uploadedAt: new Date(),
        };
      });
      
      setUploadedImages(prev => [...newImages, ...prev]);
      setIsUploading(false);
    }
  };

  const handleDeleteImage = (imageId: string) => {
    setUploadedImages(prev => prev.filter(img => img.id !== imageId));
  };

  const sampleImages = [
    {
      id: 'sample-1',
      url: '/api/placeholder/400/300',
      name: 'Sample Document',
      uploadedAt: new Date('2024-01-15'),
    },
    {
      id: 'sample-2', 
      url: '/api/placeholder/300/400',
      name: 'ID Document Example',
      uploadedAt: new Date('2024-01-10'),
    }
  ];

  const allImages = [...uploadedImages, ...sampleImages];

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl mobile-slide-up">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-10 h-10 bg-gradient-to-r from-primary-500 to-success-500 rounded-xl flex items-center justify-center">
            <ImageIcon className="text-white" size={20} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-neutral-800">Image Gallery</h1>
            <p className="text-sm text-neutral-600">Upload and preview documents and images</p>
          </div>
        </div>
      </div>

      {/* Upload Section */}
      <Card className="mb-6 mobile-slide-up">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Upload size={20} />
            <span>Upload Images</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            <ImageUploader
              maxNumberOfFiles={5}
              onComplete={handleImageUpload}
              buttonClassName="bg-primary-500 hover:bg-primary-600 text-white px-6 py-3"
            >
              <div className="flex items-center gap-2">
                <Camera size={20} />
                <span>Choose Images</span>
              </div>
            </ImageUploader>
            
            <div className="text-sm text-neutral-600 space-y-1">
              <p>• Maximum 5 images</p>
              <p>• Up to 10MB per image</p>
              <p>• Supports JPG, PNG, GIF</p>
            </div>
          </div>
          
          {isUploading && (
            <div className="mt-4 flex items-center space-x-3">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-500"></div>
              <span className="text-sm text-neutral-600">Uploading images...</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Image Gallery */}
      <Card className="mobile-slide-up">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <ImageIcon size={20} />
              <span>Your Images ({allImages.length})</span>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {allImages.length === 0 ? (
            <div className="text-center py-12 text-neutral-500">
              <ImageIcon size={48} className="mx-auto mb-4 opacity-50" />
              <p className="text-lg mb-2">No images yet</p>
              <p className="text-sm">Upload your first image to get started</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {allImages.map((image) => (
                <div 
                  key={image.id} 
                  className="group relative bg-neutral-50 rounded-lg p-2 hover:bg-neutral-100 transition-colors mobile-fade-in"
                >
                  <div className="aspect-square relative overflow-hidden rounded-md">
                    <ImagePreview
                      src={image.url}
                      alt={image.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  
                  <div className="mt-2 space-y-1">
                    <p className="text-sm font-medium text-neutral-800 truncate">
                      {image.name}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {image.uploadedAt.toLocaleDateString()}
                    </p>
                  </div>
                  
                  {!image.id.startsWith('sample-') && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteImage(image.id)}
                      className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity w-6 h-6 p-0 touch-feedback"
                    >
                      <Trash2 size={12} />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Usage Examples */}
      <Card className="mt-6 mobile-slide-up">
        <CardHeader>
          <CardTitle>Usage Examples</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <h4 className="font-semibold text-neutral-800">Document Storage</h4>
              <ul className="space-y-1 text-neutral-600">
                <li>• Keep copies of important IDs</li>
                <li>• Store benefit application forms</li>
                <li>• Save housing documents</li>
                <li>• Archive correspondence</li>
              </ul>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-semibold text-neutral-800">Progress Tracking</h4>
              <ul className="space-y-1 text-neutral-600">
                <li>• Document completion milestones</li>
                <li>• Keep receipts and confirmations</li>
                <li>• Save reference materials</li>
                <li>• Share with case workers</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}