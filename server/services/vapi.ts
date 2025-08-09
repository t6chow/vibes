import { z } from "zod";

// Pydantic-style schemas for VAPI integration
export const VAPICallSchema = z.object({
  id: z.string(),
  type: z.literal("webCall"),
  assistant: z.object({
    model: z.object({
      provider: z.literal("openai"),
      model: z.literal("gpt-4o"),
      messages: z.array(z.object({
        role: z.enum(["system", "user", "assistant"]),
        content: z.string(),
      })),
    }),
    voice: z.object({
      provider: z.literal("11labs"),
      voiceId: z.string().default("sarah"),
    }),
    firstMessage: z.string(),
  }),
  phoneNumberId: z.string().optional(),
  customer: z.object({
    number: z.string().optional(),
  }).optional(),
});

export const VAPIWebhookSchema = z.object({
  message: z.object({
    type: z.enum(["conversation-update", "function-call", "hang", "speech-update"]),
    conversation: z.array(z.object({
      role: z.enum(["system", "user", "assistant"]),
      content: z.string(),
      timestamp: z.string(),
    })).optional(),
    functionCall: z.object({
      name: z.string(),
      parameters: z.record(z.any()),
    }).optional(),
  }),
  call: z.object({
    id: z.string(),
    status: z.enum(["queued", "ringing", "in-progress", "forwarding", "ended"]),
  }),
});

export type VAPICall = z.infer<typeof VAPICallSchema>;
export type VAPIWebhook = z.infer<typeof VAPIWebhookSchema>;

export class VAPIService {
  private apiKey: string;
  private baseUrl = "https://api.vapi.ai";

  constructor() {
    this.apiKey = process.env.VAPI_API_KEY || "";
    if (!this.apiKey) {
      console.warn("VAPI_API_KEY not found - VAPI integration disabled");
    }
  }

  async createCall(playbookId: string, phoneNumber?: string): Promise<VAPICall | null> {
    if (!this.apiKey) {
      console.log("VAPI not configured, using simulation");
      return null;
    }

    try {
      // Use existing assistant ID if configured, otherwise create one
      const assistantId = process.env.VAPI_ASSISTANT_ID;
      
      // For web calls, we can use assistantId directly
      const callData = {
        type: "webCall",
        assistantId: assistantId,
        // Remove phoneNumberId and customer for web calls
      };

      console.log(`[VAPI] Creating web call with assistantId: ${assistantId}`);
      
      const response = await fetch(`${this.baseUrl}/call`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(callData),
      });
      
      console.log(`[VAPI] Response status: ${response.status} ${response.statusText}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[VAPI] Error response body:`, errorText);
        
        // For now, return null to fallback to simulation while we debug
        console.log(`[VAPI] Falling back to simulation due to API error`);
        return null;
      }

      const result = await response.json();
      console.log(`[VAPI] Successfully created call:`, result);
      return result; // Return raw result since VAPICallSchema might not match exactly
    } catch (error) {
      console.error("Failed to create VAPI call:", error);
      return null;
    }
  }

  private async createAssistant(playbookId: string) {
    const systemPrompts = {
      "ids-benefits": `You are a helpful assistant for individuals navigating reentry after incarceration. You specialize in helping with identification documents and government benefits. 

Key areas you help with:
- Obtaining birth certificates, state IDs, and social security cards
- Applying for SNAP, Medicaid, and housing assistance
- Understanding eligibility requirements
- Connecting people with local resources

Always be empathetic, clear, and practical. When you mention a resource, call the function 'add_resource' with the details.

Available functions:
- add_resource(title, type, description, contact_info, location, website)
- mark_task_complete(task_id, notes)`,

      "transitional-housing": `You are a helpful assistant for individuals finding transitional housing after incarceration. 

Key areas you help with:
- Emergency shelter options
- Transitional housing programs
- Halfway houses and sober living
- Application processes and requirements
- Financial assistance for housing

Always be supportive and provide actionable guidance. When you mention a resource, call the function 'add_resource' with the details.

Available functions:
- add_resource(title, type, description, contact_info, location, website)
- mark_task_complete(task_id, notes)`,

      "permanent-housing": `You are a helpful assistant for individuals seeking permanent housing after incarceration.

Key areas you help with:
- Affordable housing applications
- Rental assistance programs  
- Housing vouchers and subsidies
- Landlord communication strategies
- Credit and background check assistance

Be encouraging and help break down complex processes into manageable steps. When you mention a resource, call the function 'add_resource' with the details.

Available functions:
- add_resource(title, type, description, contact_info, location, website)
- mark_task_complete(task_id, notes)`,
    };

    return {
      model: {
        provider: "openai",
        model: "gpt-4o",
        messages: [{
          role: "system",
          content: systemPrompts[playbookId as keyof typeof systemPrompts] || systemPrompts["ids-benefits"],
        }],
        functions: [
          {
            name: "add_resource",
            description: "Add a helpful resource that was discussed",
            parameters: {
              type: "object",
              properties: {
                title: { type: "string", description: "Name of the resource" },
                type: { type: "string", enum: ["document", "contact", "location", "website", "program"] },
                description: { type: "string", description: "What this resource provides" },
                contact_info: { type: "string", description: "Phone number or email" },
                location: { type: "string", description: "Physical address if applicable" },
                website: { type: "string", description: "Website URL if applicable" },
              },
              required: ["title", "type", "description"],
            },
          },
          {
            name: "mark_task_complete",
            description: "Mark a task as completed when the user confirms they've done it",
            parameters: {
              type: "object",
              properties: {
                task_id: { type: "number", description: "The task number that was completed" },
                notes: { type: "string", description: "Any notes about the completion" },
              },
              required: ["task_id"],
            },
          },
        ],
      },
      voice: {
        provider: "11labs",
        voiceId: "sarah",
      },
      firstMessage: "Hi! I'm here to help you with your reentry journey. What can I assist you with today?",
    };
  }

  async endCall(callId: string): Promise<boolean> {
    if (!this.apiKey) {
      return true; // Simulation mode
    }

    try {
      const response = await fetch(`${this.baseUrl}/call/${callId}`, {
        method: "PATCH",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "ended" }),
      });

      return response.ok;
    } catch (error) {
      console.error("Failed to end VAPI call:", error);
      return false;
    }
  }

  parseWebhook(payload: any): VAPIWebhook | null {
    try {
      return VAPIWebhookSchema.parse(payload);
    } catch (error) {
      console.error("Invalid VAPI webhook payload:", error);
      return null;
    }
  }
}

export const vapiService = new VAPIService();