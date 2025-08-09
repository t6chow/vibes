import { z } from "zod";

// Pydantic-style schemas for Langflow integration
export const LangflowInputSchema = z.object({
  input_value: z.string(),
  chat_input: z.string().optional(),
  system_message: z.string().optional(),
});

export const LangflowOutputSchema = z.object({
  session_id: z.string(),
  outputs: z.array(z.object({
    inputs: z.record(z.any()),
    outputs: z.array(z.object({
      results: z.object({
        message: z.object({
          text: z.string(),
          sender: z.string(),
          sender_name: z.string(),
          session_id: z.string(),
          timestamp: z.string(),
        }),
      }),
      artifacts: z.record(z.any()).optional(),
      messages: z.array(z.any()).optional(),
      component_display_name: z.string(),
      component_id: z.string(),
    })),
  })),
});

export const LangflowFlowSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  data: z.record(z.any()),
  is_component: z.boolean().optional(),
  updated_at: z.string(),
  folder_id: z.string().optional(),
});

export type LangflowInput = z.infer<typeof LangflowInputSchema>;
export type LangflowOutput = z.infer<typeof LangflowOutputSchema>;
export type LangflowFlow = z.infer<typeof LangflowFlowSchema>;

export class LangflowService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.LANGFLOW_API_KEY || "";
    this.baseUrl = process.env.LANGFLOW_BASE_URL || "http://localhost:7860";
    
    if (!this.apiKey) {
      console.warn("LANGFLOW_API_KEY not found - Langflow integration disabled");
    }
  }

  async runFlow(flowId: string, inputs: LangflowInput, sessionId?: string): Promise<LangflowOutput | null> {
    if (!this.apiKey) {
      console.log("Langflow not configured, skipping workflow");
      return null;
    }

    try {
      const payload = {
        ...inputs,
        session_id: sessionId,
      };

      const response = await fetch(`${this.baseUrl}/api/v1/run/${flowId}`, {
        method: "POST",
        headers: {
          "x-api-key": this.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Langflow API error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      return LangflowOutputSchema.parse(result);
    } catch (error) {
      console.error("Failed to run Langflow workflow:", error);
      return null;
    }
  }

  async getFlows(): Promise<LangflowFlow[]> {
    if (!this.apiKey) {
      return [];
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/v1/flows/`, {
        headers: {
          "x-api-key": this.apiKey,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Langflow API error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      return z.array(LangflowFlowSchema).parse(result);
    } catch (error) {
      console.error("Failed to get Langflow flows:", error);
      return [];
    }
  }

  // Workflow runners for specific reentry tasks
  async processResourceQuery(playbookId: string, query: string, userContext: any): Promise<string | null> {
    const flowId = this.getFlowIdForPlaybook(playbookId);
    if (!flowId) return null;

    const inputs: LangflowInput = {
      input_value: query,
      system_message: this.getSystemMessageForPlaybook(playbookId),
      chat_input: JSON.stringify(userContext),
    };

    const result = await this.runFlow(flowId, inputs);
    if (result?.outputs[0]?.outputs[0]?.results?.message?.text) {
      return result.outputs[0].outputs[0].results.message.text;
    }

    return null;
  }

  async analyzeTaskCompletion(playbookId: string, taskDescription: string, userResponse: string): Promise<{
    isComplete: boolean;
    confidence: number;
    nextSteps: string[];
  } | null> {
    const flowId = this.getAnalysisFlowId();
    if (!flowId) return null;

    const inputs: LangflowInput = {
      input_value: `Task: ${taskDescription}\nUser Response: ${userResponse}`,
      system_message: "Analyze if the user has completed the given task based on their response. Provide completion status, confidence level, and suggested next steps.",
    };

    const result = await this.runFlow(flowId, inputs);
    if (result?.outputs[0]?.outputs[0]?.results?.message?.text) {
      try {
        return JSON.parse(result.outputs[0].outputs[0].results.message.text);
      } catch {
        return null;
      }
    }

    return null;
  }

  private getFlowIdForPlaybook(playbookId: string): string | null {
    // These would be configured based on your Langflow setup
    const flowMapping = {
      "ids-benefits": process.env.LANGFLOW_IDS_FLOW_ID,
      "transitional-housing": process.env.LANGFLOW_HOUSING_FLOW_ID,
      "permanent-housing": process.env.LANGFLOW_PERMANENT_FLOW_ID,
    };

    return flowMapping[playbookId as keyof typeof flowMapping] || null;
  }

  private getAnalysisFlowId(): string | null {
    return process.env.LANGFLOW_ANALYSIS_FLOW_ID || null;
  }

  private getSystemMessageForPlaybook(playbookId: string): string {
    const systemMessages = {
      "ids-benefits": "You are an expert in helping formerly incarcerated individuals obtain identification documents and government benefits. Provide specific, actionable guidance with local resources and step-by-step instructions.",
      
      "transitional-housing": "You are an expert in transitional housing options for individuals recently released from incarceration. Help them find immediate shelter, understand program requirements, and navigate application processes.",
      
      "permanent-housing": "You are an expert in permanent housing solutions for formerly incarcerated individuals. Help them with affordable housing applications, rental assistance, and strategies for overcoming housing barriers.",
    };

    return systemMessages[playbookId as keyof typeof systemMessages] || systemMessages["ids-benefits"];
  }
}

export const langflowService = new LangflowService();