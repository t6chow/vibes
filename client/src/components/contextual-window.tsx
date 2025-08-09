import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, MapPin, Phone, Globe, Clock, Star, ExternalLink, Navigation, Car, Bus, Bike, PersonStanding } from "lucide-react";
import { type LocalResource } from "@shared/schema";

interface ContextualWindowProps {
  isVisible: boolean;
  onClose: () => void;
  content: ContextualContent | null;
}

export interface ContextualContent {
  type: 'location' | 'resource' | 'reminder' | 'playbook';
  data: any;
  title: string;
  subtitle?: string;
}

export default function ContextualWindow({ isVisible, onClose, content }: ContextualWindowProps) {
  if (!isVisible || !content) return null;

  const renderLocationMap = (address: string, coordinates?: { lat: number; lng: number }) => {
    // Use OpenStreetMap-based embed map
    const encodedAddress = encodeURIComponent(address);
    const mapUrl = coordinates 
      ? `https://www.openstreetmap.org/export/embed.html?bbox=${coordinates.lng-0.01},${coordinates.lat-0.01},${coordinates.lng+0.01},${coordinates.lat+0.01}&layer=mapnik&marker=${coordinates.lat},${coordinates.lng}`
      : `https://www.openstreetmap.org/export/embed.html?bbox=-89.67,-89.63,39.77,39.79&layer=mapnik`;

    const transportationOptions = [
      { 
        icon: Car, 
        label: 'Drive', 
        url: `https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}&travelmode=driving` 
      },
      { 
        icon: Bus, 
        label: 'Transit', 
        url: `https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}&travelmode=transit` 
      },
      { 
        icon: PersonStanding, 
        label: 'Walk', 
        url: `https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}&travelmode=walking` 
      },
      { 
        icon: Bike, 
        label: 'Bike', 
        url: `https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}&travelmode=bicycling` 
      }
    ];

    return (
      <div className="space-y-2 sm:space-y-3">
        <div className="w-full h-32 sm:h-48 bg-gray-100 rounded-lg overflow-hidden relative">
          <iframe
            src={mapUrl}
            width="100%"
            height="100%"
            frameBorder="0"
            scrolling="no"
            className="border-0"
          />
        </div>
        
        <div className="space-y-2 sm:space-y-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-600">
            <MapPin className="w-3 h-3 sm:w-4 sm:h-4" />
            <span className="flex-1 text-xs sm:text-sm truncate">{address}</span>
            <Button
              variant="outline"
              size="sm"
              className="h-6 px-2 sm:h-8 sm:px-3 touch-feedback bouncy-press"
              onClick={() => window.open(`https://www.openstreetmap.org/search?query=${encodedAddress}`, '_blank')}
            >
              <ExternalLink className="w-2 h-2 sm:w-3 sm:h-3 mr-1" />
              <span className="text-xs">View</span>
            </Button>
          </div>

          {/* Transportation Options */}
          <div className="space-y-1 sm:space-y-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-gray-700">
              <Navigation className="w-3 h-3 sm:w-4 sm:h-4" />
              <span>Directions</span>
            </div>
            <div className="grid grid-cols-2 gap-1 sm:gap-2">
              {transportationOptions.map((option, index) => {
                const IconComponent = option.icon;
                return (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-1 h-6 px-2 sm:h-auto sm:py-2 sm:px-3 sm:gap-2 touch-feedback bouncy-press"
                    onClick={() => window.open(option.url, '_blank')}
                  >
                    <IconComponent className="w-2 h-2 sm:w-3 sm:h-3" />
                    <span className="text-xs">{option.label}</span>
                  </Button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderResource = (resource: LocalResource) => {
    const fullAddress = `${resource.address}, ${resource.city}, ${resource.state} ${resource.zipCode}`;
    
    return (
      <div className="space-y-2 sm:space-y-4">
        {renderLocationMap(fullAddress, resource.coordinates as { lat: number; lng: number })}
        
        <div className="space-y-2 sm:space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="font-semibold text-lg">{resource.name}</h3>
              <p className="text-sm text-gray-600 mt-1">{resource.description}</p>
              <Badge variant="outline" className="mt-1 text-xs">
                {resource.category}
              </Badge>
            </div>
            <div className="flex items-center gap-1 ml-2">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-4 h-4 ${
                    i < Math.floor((resource.rating || 0) / 10)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-gray-300"
                  }`}
                />
              ))}
              <span className="text-sm text-gray-600 ml-1">
                ({((resource.rating || 0) / 10).toFixed(1)})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 text-sm">
            {resource.phoneNumber && (
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-gray-500" />
                <a href={`tel:${resource.phoneNumber}`} className="text-blue-600 hover:underline">
                  {resource.phoneNumber}
                </a>
              </div>
            )}
            
            {resource.website && (
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-gray-500" />
                <a href={resource.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                  Visit Website
                </a>
              </div>
            )}
            
            {resource.hours && (
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-500" />
                <span>{resource.hours}</span>
              </div>
            )}
          </div>

          {resource.services && resource.services.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Services</h4>
              <div className="flex flex-wrap gap-1">
                {resource.services.slice(0, 4).map((service, idx) => (
                  <Badge key={idx} variant="outline" className="text-xs">
                    {service}
                  </Badge>
                ))}
                {resource.services.length > 4 && (
                  <Badge variant="outline" className="text-xs">
                    +{resource.services.length - 4} more
                  </Badge>
                )}
              </div>
            </div>
          )}

          {resource.eligibilityRequirements && (
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Eligibility</h4>
              <p className="text-xs text-gray-600">{resource.eligibilityRequirements}</p>
            </div>
          )}

          {/* Quick access to public transportation info */}
          {resource.coordinates && (
            <div className="pt-2 border-t border-gray-100">
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullAddress)}&travelmode=transit`, '_blank')}
              >
                <Bus className="w-3 h-3 mr-2" />
                Check Public Transit
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderPlaybookStep = (stepData: any) => {
    return (
      <div className="space-y-3">
        <div>
          <h3 className="font-semibold text-lg">{stepData.title}</h3>
          <p className="text-sm text-gray-600 mt-1">{stepData.description}</p>
        </div>
        
        {stepData.requirements && stepData.requirements.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium text-sm">Requirements</h4>
            <ul className="text-sm space-y-1">
              {stepData.requirements.map((req: string, idx: number) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-blue-600 mt-1">•</span>
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {stepData.tips && stepData.tips.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium text-sm">Tips</h4>
            <ul className="text-sm space-y-1">
              {stepData.tips.map((tip: string, idx: number) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-green-600 mt-1">•</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  const renderReminderInfo = (reminderData: any) => {
    return (
      <div className="space-y-3">
        <div>
          <h3 className="font-semibold text-lg">{reminderData.title}</h3>
          <p className="text-sm text-gray-600 mt-1">{reminderData.description}</p>
        </div>
        
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="font-medium">Due Date:</span>
            <p>{new Date(reminderData.dueDate).toLocaleDateString()}</p>
          </div>
          <div>
            <span className="font-medium">Priority:</span>
            <Badge variant={reminderData.priority === 'high' ? 'destructive' : 'secondary'}>
              {reminderData.priority}
            </Badge>
          </div>
        </div>

        {reminderData.notes && (
          <div className="space-y-2">
            <h4 className="font-medium text-sm">Notes</h4>
            <p className="text-sm text-gray-600">{reminderData.notes}</p>
          </div>
        )}
      </div>
    );
  };

  const renderContent = () => {
    switch (content.type) {
      case 'location':
        return renderLocationMap(content.data.address, content.data.coordinates);
      case 'resource':
        return renderResource(content.data);
      case 'playbook':
        return renderPlaybookStep(content.data);
      case 'reminder':
        return renderReminderInfo(content.data);
      default:
        return (
          <div className="text-center py-4 text-gray-500">
            <p>Contextual information not available</p>
          </div>
        );
    }
  };

  return (
    <Card className="w-full max-w-sm sm:max-w-md mx-auto shadow-lg border-l-4 border-l-blue-500 bg-white contextual-enter">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2 px-3 sm:px-6 py-2 sm:py-6">
        <div className="min-w-0 flex-1">
          <CardTitle className="text-sm sm:text-base truncate">{content.title}</CardTitle>
          {content.subtitle && (
            <p className="text-xs sm:text-sm text-gray-600 truncate">{content.subtitle}</p>
          )}
        </div>
        <Button variant="ghost" size="sm" onClick={onClose} className="h-6 w-6 p-0 sm:h-8 sm:w-8 sm:p-2 flex-shrink-0 ml-2 touch-feedback bouncy-press">
          <X className="w-3 h-3 sm:w-4 sm:h-4" />
        </Button>
      </CardHeader>
      <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
        {renderContent()}
      </CardContent>
    </Card>
  );
}