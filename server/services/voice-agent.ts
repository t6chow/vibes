// Voice agent simulation service for demo purposes
// This simulates the voice agent automatically adding resources and completing tasks during calls

import { storage } from "../storage";
import type { InsertCallResource, InsertCallTaskUpdate } from "@shared/schema";
import { vapiService } from "./vapi";
import { langflowService } from "./langflow";

export interface VoiceAgentSimulation {
  callId: string;
  playbookId: string;
  intervalId?: NodeJS.Timeout;
}

const activeSimulations = new Map<string, VoiceAgentSimulation>();

// Sample resources that the voice agent might mention during calls
const sampleResources = {
  "ids-benefits": [
    {
      resourceType: "document" as const,
      title: "Birth Certificate Request Form",
      description: "Official form to request a certified copy of your birth certificate",
      url: "https://www.cdc.gov/nchs/w2w/index.htm",
    },
    {
      resourceType: "location" as const,
      title: "Local DMV Office",
      description: "Department of Motor Vehicles for state ID application",
      address: "123 Main St, Your City, State 12345",
      contactInfo: "(555) 123-4567",
    },
    {
      resourceType: "website" as const,
      title: "SNAP Benefits Online Application",
      description: "Apply for food assistance benefits online",
      url: "https://www.fns.usda.gov/snap/apply",
    },
    {
      resourceType: "contact" as const,
      title: "Medicaid Customer Service",
      description: "Get help with health insurance enrollment",
      contactInfo: "1-800-MEDICAID",
    },
    {
      resourceType: "location" as const,
      title: "Public Library - Internet Access",
      description: "Free computer and internet access for job searches",
      address: "456 Library Ave, Your City, State 12345",
    },
  ],
  "transitional-housing": [
    {
      resourceType: "contact" as const,
      title: "Transitional Housing Program",
      description: "Safe, supportive housing for individuals in transition",
      contactInfo: "(555) 987-6543",
    },
    {
      resourceType: "location" as const,
      title: "Hope Recovery Center",
      description: "Residential treatment and housing assistance",
      address: "789 Recovery Rd, Your City, State 12345",
    },
    {
      resourceType: "document" as const,
      title: "Housing Application Checklist",
      description: "Required documents for transitional housing applications",
    },
    {
      resourceType: "website" as const,
      title: "National Safe Housing Directory",
      description: "Find safe housing options in your area",
      url: "https://www.safehousedirectory.org",
    },
  ],
  "permanent-housing": [
    {
      resourceType: "website" as const,
      title: "Credit Building Resources",
      description: "Free tools to build and monitor your credit score",
      url: "https://www.creditkarma.com",
    },
    {
      resourceType: "contact" as const,
      title: "Housing Assistance Hotline",
      description: "Get help finding affordable housing",
      contactInfo: "1-800-HOUSING",
    },
    {
      resourceType: "location" as const,
      title: "Fair Housing Office",
      description: "Report discrimination and get tenant rights information",
      address: "321 Justice St, Your City, State 12345",
    },
    {
      resourceType: "document" as const,
      title: "Rental History Verification Form",
      description: "Document your rental history for landlord applications",
    },
  ],
};

// Simulate adding resources during a call
export function startVoiceAgentSimulation(callId: string, playbookId: string): void {
  if (activeSimulations.has(callId)) {
    return; // Already running
  }

  console.log(`[Voice Agent] Starting simulation for call ${callId}`);
  
  const resources = sampleResources[playbookId as keyof typeof sampleResources] || [];
  let resourceIndex = 0;

  const simulation: VoiceAgentSimulation = {
    callId,
    playbookId,
  };

  // Add resources every 15-30 seconds during the call
  const intervalId = setInterval(async () => {
    if (resourceIndex < resources.length) {
      const resource = resources[resourceIndex];
      
      try {
        await storage.addCallResource({
          callId,
          ...resource,
        });
        
        console.log(`[Voice Agent] Added resource: ${resource.title}`);
        resourceIndex++;
        
        // Occasionally simulate task completion (30% chance)
        if (Math.random() < 0.3 && resourceIndex > 1) {
          await simulateTaskCompletion(callId, playbookId);
        }
      } catch (error) {
        console.error("[Voice Agent] Error adding resource:", error);
      }
    } else {
      // All resources added, stop simulation
      stopVoiceAgentSimulation(callId);
    }
  }, Math.random() * 15000 + 10000); // 10-25 seconds

  simulation.intervalId = intervalId;
  activeSimulations.set(callId, simulation);
}

// Simulate the voice agent updating task completion
async function simulateTaskCompletion(callId: string, playbookId: string): Promise<void> {
  try {
    // Get current progress to see what's not completed yet
    const progress = await storage.getUserProgress("default-user", playbookId);
    const completedSteps = Array.isArray(progress?.completedSteps) ? progress.completedSteps : [];
    
    // Get the playbook to find available steps
    const playbook = await storage.getPlaybook(playbookId);
    if (!playbook || !Array.isArray(playbook.steps)) {
      return;
    }
    
    // Find a step that's not completed yet
    const availableSteps = playbook.steps.filter(step => !completedSteps.includes(step.id));
    if (availableSteps.length === 0) {
      return; // All steps completed
    }
    
    // Pick a random uncompleted step
    const randomStep = availableSteps[Math.floor(Math.random() * availableSteps.length)];
    
    // Record the task update
    await storage.addCallTaskUpdate({
      callId,
      playbookId,
      stepId: randomStep.id.toString(),
      actionIndex: 0,
    });
    
    console.log(`[Voice Agent] Marked step "${randomStep.title}" as completed`);
  } catch (error) {
    console.error("[Voice Agent] Error completing task:", error);
  }
}

// Stop the voice agent simulation
export function stopVoiceAgentSimulation(callId: string): void {
  const simulation = activeSimulations.get(callId);
  if (simulation?.intervalId) {
    clearInterval(simulation.intervalId);
    activeSimulations.delete(callId);
    console.log(`[Voice Agent] Stopped simulation for call ${callId}`);
  }
}

// Enhanced call handler that works with real VAPI or simulation
export async function handleCallStart(callId: string, playbookId: string, phoneNumber?: string): Promise<string | null> {
  try {
    // Try to create a real VAPI call first
    const vapiCall = await vapiService.createCall(playbookId, phoneNumber);
    
    if (vapiCall) {
      console.log(`[Voice Agent] Created VAPI call: ${vapiCall.id}`);
      return vapiCall.id; // Return VAPI call ID
    } else {
      // Fallback to simulation if VAPI is not configured
      console.log(`[Voice Agent] VAPI not available, using simulation for call ${callId}`);
      setTimeout(() => {
        startVoiceAgentSimulation(callId, playbookId);
      }, 5000);
      return null;
    }
  } catch (error) {
    console.error("[Voice Agent] Error starting call:", error);
    // Fallback to simulation on error
    setTimeout(() => {
      startVoiceAgentSimulation(callId, playbookId);
    }, 5000);
    return null;
  }
}

// Enhanced call end handler that works with VAPI or simulation
export async function handleCallEnd(callId: string, vapiCallId?: string): Promise<void> {
  if (vapiCallId) {
    // End the real VAPI call
    await vapiService.endCall(vapiCallId);
    console.log(`[Voice Agent] Ended VAPI call: ${vapiCallId}`);
  }
  
  // Stop any running simulation
  stopVoiceAgentSimulation(callId);
}

// Process VAPI webhook for function calls and conversation updates
export async function processVAPIWebhook(payload: any): Promise<void> {
  const webhook = vapiService.parseWebhook(payload);
  if (!webhook) {
    return;
  }

  const { message, call } = webhook;

  // Handle function calls from the voice agent
  if (message.type === "function-call" && message.functionCall) {
    await handleVAPIFunctionCall(call.id, message.functionCall);
  }

  // Handle conversation updates for Langflow processing
  if (message.type === "conversation-update" && message.conversation) {
    await processConversationWithLangflow(call.id, message.conversation);
  }
}

// Handle function calls from VAPI (add_resource, mark_task_complete)
async function handleVAPIFunctionCall(callId: string, functionCall: any): Promise<void> {
  try {
    const { name, parameters } = functionCall;
    
    if (name === "add_resource") {
      const { title, type, description, contact_info, location, website } = parameters;
      
      await storage.addCallResource({
        callId,
        resourceType: type,
        title,
        description,
        contactInfo: contact_info,
        address: location,
        url: website,
      });
      
      console.log(`[VAPI] Added resource: ${title}`);
    }
    
    if (name === "mark_task_complete") {
      const { task_id, notes } = parameters;
      
      // Find the playbook for this call
      const call = await storage.getCall(callId);
      if (call) {
        await storage.addCallTaskUpdate({
          callId,
          playbookId: call.playbookId,
          stepId: task_id.toString(),
          actionIndex: 0,
        });
        
        console.log(`[VAPI] Marked task ${task_id} as completed: ${notes || "No notes"}`);
      }
    }
  } catch (error) {
    console.error("[VAPI] Error handling function call:", error);
  }
}

// Process conversation with Langflow for enhanced AI responses
async function processConversationWithLangflow(callId: string, conversation: any[]): Promise<void> {
  try {
    const call = await storage.getCall(callId);
    if (!call) return;

    // Get the latest user message
    const userMessages = conversation.filter(msg => msg.role === "user");
    if (userMessages.length === 0) return;
    
    const latestMessage = userMessages[userMessages.length - 1];
    
    // Process with Langflow for additional resource recommendations
    const langflowResponse = await langflowService.processResourceQuery(
      call.playbookId,
      latestMessage.content,
      { callId, conversation }
    );
    
    if (langflowResponse) {
      console.log(`[Langflow] Processed query: ${latestMessage.content}`);
      // The Langflow response could trigger additional resource additions
      // This would be handled by the Langflow workflow itself
    }
  } catch (error) {
    console.error("[Langflow] Error processing conversation:", error);
  }
}