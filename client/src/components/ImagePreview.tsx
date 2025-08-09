import { useState } from "react";
import { X, ZoomIn, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ImagePreviewProps {
  src: string;
  alt?: string;
  className?: string;
  showControls?: boolean;
}

/**
 * A reusable image preview component with modal functionality
 * 
 * Features:
 * - Click to enlarge image in modal
 * - Download functionality
 * - Smooth animations and transitions
 * - Mobile-optimized controls
 * - Touch-friendly interface
 */
export function ImagePreview({ 
  src, 
  alt = "Preview image", 
  className = "",
  showControls = true 
}: ImagePreviewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const handleImageLoad = () => {
    setIsLoading(false);
  };

  const handleDownload = async () => {
    try {
      const response = await fetch(src);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = alt || 'image';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading image:', error);
    }
  };

  return (
    <>
      {/* Main Preview Image */}
      <div className={`relative group cursor-pointer mobile-slide-up ${className}`}>
        {isLoading && (
          <div className="absolute inset-0 bg-neutral-100 animate-pulse rounded-lg flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
        
        <img
          src={src}
          alt={alt}
          className={`w-full h-auto rounded-lg shadow-sm transition-all duration-300 hover:shadow-md ${
            isLoading ? 'opacity-0' : 'opacity-100'
          }`}
          onLoad={handleImageLoad}
          onClick={() => setIsModalOpen(true)}
        />
        
        {showControls && !isLoading && (
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100">
            <Button
              variant="secondary"
              size="sm"
              className="bg-white/90 hover:bg-white text-neutral-800 touch-feedback"
            >
              <ZoomIn size={16} />
              <span className="ml-2 hidden sm:inline">View</span>
            </Button>
          </div>
        )}
      </div>

      {/* Modal for Full Size Image */}
      {isModalOpen && (
        <div 
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 mobile-slide-up"
          onClick={() => setIsModalOpen(false)}
        >
          <div 
            className="relative max-w-full max-h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Controls */}
            <div className="absolute top-0 left-0 right-0 z-10 flex justify-between items-center p-4">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleDownload}
                className="bg-white/90 hover:bg-white text-neutral-800 touch-feedback bouncy-press"
              >
                <Download size={16} />
                <span className="ml-2 hidden sm:inline">Download</span>
              </Button>
              
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsModalOpen(false)}
                className="bg-white/90 hover:bg-white text-neutral-800 touch-feedback bouncy-press"
              >
                <X size={16} />
              </Button>
            </div>

            {/* Full Size Image */}
            <img
              src={src}
              alt={alt}
              className="max-w-full max-h-full object-contain rounded-lg shadow-xl"
              style={{ maxHeight: 'calc(100vh - 8rem)' }}
            />
          </div>
        </div>
      )}
    </>
  );
}