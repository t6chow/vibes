import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { FileText, MapPin, ExternalLink, Clock, Phone, Calendar } from "lucide-react";
import type { Call, CallResource } from "@shared/schema";

interface CallResourcesHistoryProps {
  className?: string;
}

interface CallWithResources {
  call: Call;
  resources: CallResource[];
}

export default function CallResourcesHistory({ className }: CallResourcesHistoryProps) {
  // Get all user's call resources
  const { data: callHistory = [], isLoading } = useQuery<CallWithResources[]>({
    queryKey: ["/api/user/call-resources"],
  });

  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'document': return <FileText className="w-4 h-4" />;
      case 'location': return <MapPin className="w-4 h-4" />;
      case 'website': return <ExternalLink className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  const getResourceTypeColor = (type: string) => {
    switch (type) {
      case 'document': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'contact': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'location': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'website': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'benefit': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  const formatCallDuration = (startTime: string | Date, endTime: string | Date | null) => {
    if (!endTime) return "Active";
    
    const start = new Date(startTime);
    const end = new Date(endTime);
    const durationMs = end.getTime() - start.getTime();
    const durationMin = Math.round(durationMs / (1000 * 60));
    
    return `${durationMin} min`;
  };

  const formatCallDate = (dateString: string | Date) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    
    return date.toLocaleDateString();
  };

  // Get most recent call
  const mostRecentCall = callHistory.length > 0 ? callHistory[0] : null;

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5" />
            Call Resources
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            Loading call history...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (callHistory.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5" />
            Call Resources
          </CardTitle>
          <CardDescription>
            Resources from your voice assistance calls will appear here
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Phone className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="font-medium">No call history yet</p>
            <p className="text-sm">Start a voice call to see resources here</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Phone className="w-5 h-5" />
          Call Resources
          <Badge variant="secondary">{callHistory.length}</Badge>
        </CardTitle>
        <CardDescription>
          Resources from your voice assistance calls
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-96">
          <div className="space-y-6">
            {callHistory.map((callData, index) => (
              <div key={callData.call.id}>
                {/* Call Header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 text-sm font-medium">
                      <Calendar className="w-4 h-4" />
                      {formatCallDate(callData.call.startTime)}
                    </div>
                    {index === 0 && mostRecentCall && (
                      <Badge variant="default" className="text-xs">
                        Most Recent
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    {formatCallDuration(callData.call.startTime, callData.call.endTime)}
                  </div>
                </div>

                {/* Call Summary */}
                {callData.call.summary && (
                  <div className="mb-3 p-3 bg-muted rounded-md">
                    <p className="text-sm text-muted-foreground mb-1">Call Summary:</p>
                    <p className="text-sm">{callData.call.summary}</p>
                  </div>
                )}

                {/* Resources */}
                {callData.resources.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">
                      Resources Discussed ({callData.resources.length})
                    </p>
                    {callData.resources.map((resource) => (
                      <div key={resource.id} className="p-3 border rounded-lg">
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 mt-1">
                            {getResourceIcon(resource.resourceType)}
                          </div>
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium text-sm">{resource.title}</h4>
                              <Badge 
                                variant="secondary" 
                                className={`text-xs ${getResourceTypeColor(resource.resourceType)}`}
                              >
                                {resource.resourceType}
                              </Badge>
                            </div>
                            {resource.description && (
                              <p className="text-xs text-muted-foreground">{resource.description}</p>
                            )}
                            {resource.contactInfo && (
                              <div className="text-xs">
                                <span className="font-medium">Contact: </span>
                                <span className="font-mono bg-muted px-1 py-0.5 rounded">
                                  {resource.contactInfo}
                                </span>
                              </div>
                            )}
                            {resource.address && (
                              <p className="text-xs text-muted-foreground flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {resource.address}
                              </p>
                            )}
                            {resource.url && (
                              <a 
                                href={resource.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-xs text-primary hover:underline flex items-center gap-1"
                              >
                                <ExternalLink className="w-3 h-3" />
                                Visit Website
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-muted-foreground text-sm">
                    No resources discussed in this call
                  </div>
                )}

                {/* Separator between calls (except last one) */}
                {index < callHistory.length - 1 && (
                  <Separator className="mt-6" />
                )}
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}