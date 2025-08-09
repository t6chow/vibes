import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Phone, PhoneOff, FileText, MapPin, ExternalLink, Clock } from "lucide-react";
import type { Call, CallResource } from "@shared/schema";

interface CallInterfaceProps {
  playbookId: string;
  playbookTitle: string;
}

export default function CallInterface({ playbookId, playbookTitle }: CallInterfaceProps) {
  const [activeCallId, setActiveCallId] = useState<string | null>(null);
  const [isCallActive, setIsCallActive] = useState(false);
  const queryClient = useQueryClient();

  // Get active calls
  const { data: activeCalls = [] } = useQuery<Call[]>({
    queryKey: ["/api/calls/active"],
    refetchInterval: 2000, // Poll every 2 seconds during active call
    enabled: isCallActive,
  });

  // Get call resources (real-time during call)
  const { data: callResources = [] } = useQuery<CallResource[]>({
    queryKey: ["/api/calls", activeCallId, "resources"],
    enabled: !!activeCallId,
    refetchInterval: 1000, // Poll every second for real-time resources
  });

  // Start call mutation
  const startCallMutation = useMutation({
    mutationFn: async (phoneNumber?: string) => {
      const response = await apiRequest("POST", "/api/calls", {
        playbookId,
        phoneNumber,
      });
      return response.json() as Promise<Call>;
    },
    onSuccess: (call: Call) => {
      setActiveCallId(call.id);
      setIsCallActive(true);
      queryClient.invalidateQueries({ queryKey: ["/api/calls/active"] });
    },
  });

  // End call mutation
  const endCallMutation = useMutation({
    mutationFn: async ({ callId, summary }: { callId: string; summary: string }) => {
      const response = await apiRequest("POST", `/api/calls/${callId}/end`, {
        summary,
        transcript: "Voice call transcript placeholder",
      });
      return response.json() as Promise<Call>;
    },
    onSuccess: () => {
      setActiveCallId(null);
      setIsCallActive(false);
      queryClient.invalidateQueries({ queryKey: ["/api/calls/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/call-resources"] });
    },
  });

  // Find current active call
  useEffect(() => {
    const currentCall = activeCalls.find(call => 
      call.status === "active" && call.playbookId === playbookId
    );
    if (currentCall && !activeCallId) {
      setActiveCallId(currentCall.id);
      setIsCallActive(true);
    }
  }, [activeCalls, playbookId, activeCallId]);

  const handleStartCall = (phoneNumber?: string) => {
    startCallMutation.mutate(phoneNumber);
  };

  const handleEndCall = () => {
    if (activeCallId) {
      const summary = `Voice call completed for ${playbookTitle}. Discussed ${callResources.length} resources and provided guidance on reentry navigation.`;
      endCallMutation.mutate({ callId: activeCallId, summary });
    }
  };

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
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  return (
    <div className="space-y-4">
      {/* Call Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5" />
            Voice Assistant Call
          </CardTitle>
          <CardDescription>
            Start a voice call to get personalized guidance for {playbookTitle}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!isCallActive ? (
            <div className="space-y-3">
              <Button 
                onClick={() => handleStartCall()}
                className="w-full"
                disabled={startCallMutation.isPending}
              >
                {startCallMutation.isPending ? "Starting Call..." : "Start Voice Call"}
              </Button>
              <p className="text-sm text-muted-foreground text-center">
                Our voice assistant will help you navigate your {playbookTitle.toLowerCase()} journey
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-center gap-2 text-green-600 dark:text-green-400">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="font-medium">Call Active</span>
              </div>
              <Button 
                onClick={handleEndCall}
                variant="destructive"
                className="w-full"
                disabled={endCallMutation.isPending}
              >
                <PhoneOff className="w-4 h-4 mr-2" />
                {endCallMutation.isPending ? "Ending Call..." : "End Call"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Real-time Resources During Call */}
      {isCallActive && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Resources Being Discussed
              <Badge variant="secondary">{callResources.length}</Badge>
            </CardTitle>
            <CardDescription>
              Resources mentioned during your current call
            </CardDescription>
          </CardHeader>
          <CardContent>
            {callResources.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No resources discussed yet</p>
                <p className="text-sm">Resources will appear here as they're mentioned</p>
              </div>
            ) : (
              <ScrollArea className="h-64">
                <div className="space-y-2">
                  {callResources.map((resource) => (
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
                            <p className="text-xs font-mono bg-muted px-2 py-1 rounded">
                              {resource.contactInfo}
                            </p>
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
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="w-3 h-3" />
                            {new Date(resource.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}