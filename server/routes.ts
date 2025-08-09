import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { getChatResponse } from "./services/openai";
import { sendCallSummary } from "./services/sms";
import { handleCallStart, handleCallEnd, processVAPIWebhook } from "./services/voice-agent";
import { insertUserProgressSchema, insertChatMessageSchema, insertCallSchema, insertCallResourceSchema, insertCallTaskUpdateSchema, insertReminderSchema, insertUserSurveySchema } from "@shared/schema";
import { z } from "zod";
import type { PlaybookStep, Playbook } from "@shared/schema";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";

// Language support
type Language = 'en' | 'es';

// Translation mapping for step content
const stepTranslations: Record<Language, Record<string, Record<number, { title: string; description: string }>>> = {
  en: {
    'ids-benefits': {
      1: { title: "Gather required documents", description: "Birth certificate, Social Security card, proof of address" },
      2: { title: "Visit DMV for state ID", description: "Bring all documents and application fee ($25-50)" },
      3: { title: "Apply for SNAP benefits", description: "Visit local SNAP office or apply online" },
      4: { title: "Apply for Medicaid", description: "Health insurance through state program" },
      5: { title: "Register to vote", description: "Restore voting rights and civic participation" },
      6: { title: "Apply for housing assistance", description: "Section 8 and other housing programs" },
      7: { title: "Get library card", description: "Access to computers and internet resources" },
      8: { title: "Set up bank account", description: "Establish financial services and credit history" }
    },
    'transitional-housing': {
      1: { title: "Research transitional housing options", description: "Halfway houses, sober living, temporary shelters" },
      2: { title: "Contact housing programs", description: "Call and inquire about availability and requirements" },
      3: { title: "Submit applications", description: "Complete paperwork and provide required documentation" },
      4: { title: "Schedule interviews", description: "Meet with program coordinators and case managers" },
      5: { title: "Complete background checks", description: "Provide criminal history and references" },
      6: { title: "Move in and establish residency", description: "Sign agreements and begin program participation" }
    },
    'permanent-housing': {
      1: { title: "Build credit and rental history", description: "Establish positive financial record" },
      2: { title: "Save for security deposit", description: "Accumulate funds for upfront costs" },
      3: { title: "Research neighborhoods", description: "Find safe, affordable areas with good access" },
      4: { title: "Find housing-friendly landlords", description: "Locate landlords willing to rent to formerly incarcerated" },
      5: { title: "Complete rental applications", description: "Submit applications with all required information" },
      6: { title: "Secure rental assistance if needed", description: "Apply for vouchers and assistance programs" },
      7: { title: "Sign lease and move in", description: "Finalize rental agreement and establish residence" }
    },
    'emotional-preparedness': {
      1: { title: "Connect with counseling services", description: "Find professional mental health support and therapy" },
      2: { title: "Join support groups", description: "Connect with others who understand your journey" },
      3: { title: "Develop coping strategies", description: "Learn healthy ways to manage stress and anxiety" },
      4: { title: "Practice disclosure strategies", description: "Prepare for conversations about your background" },
      5: { title: "Build a support network", description: "Cultivate relationships with trusted friends and family" },
      6: { title: "Address shame and guilt", description: "Work through feelings of shame with professional help" },
      7: { title: "Focus on personal growth", description: "Set goals for self-improvement and healing" },
      8: { title: "Practice self-advocacy", description: "Learn to stand up for yourself respectfully" }
    }
  },
  es: {
    'ids-benefits': {
      1: { title: "Reunir documentos requeridos", description: "Acta de nacimiento, tarjeta del Seguro Social, comprobante de domicilio" },
      2: { title: "Visitar el DMV para obtener identificación estatal", description: "Traer todos los documentos y tarifa de solicitud ($25-50)" },
      3: { title: "Solicitar beneficios SNAP", description: "Visitar oficina local de SNAP o aplicar en línea" },
      4: { title: "Solicitar Medicaid", description: "Seguro médico a través del programa estatal" },
      5: { title: "Registrarse para votar", description: "Restaurar derechos de voto y participación cívica" },
      6: { title: "Solicitar asistencia de vivienda", description: "Sección 8 y otros programas de vivienda" },
      7: { title: "Obtener tarjeta de biblioteca", description: "Acceso a computadoras y recursos de internet" },
      8: { title: "Abrir cuenta bancaria", description: "Establecer servicios financieros e historial crediticio" }
    },
    'transitional-housing': {
      1: { title: "Investigar opciones de vivienda transitoria", description: "Casas de transición, vivienda sobria, refugios temporales" },
      2: { title: "Contactar programas de vivienda", description: "Llamar e informarse sobre disponibilidad y requisitos" },
      3: { title: "Enviar solicitudes", description: "Completar papeleo y proporcionar documentación requerida" },
      4: { title: "Programar entrevistas", description: "Reunirse con coordinadores de programa y trabajadores sociales" },
      5: { title: "Completar verificaciones de antecedentes", description: "Proporcionar historial criminal y referencias" },
      6: { title: "Mudarse y establecer residencia", description: "Firmar acuerdos y comenzar participación en el programa" }
    },
    'permanent-housing': {
      1: { title: "Construir crédito e historial de alquiler", description: "Establecer registro financiero positivo" },
      2: { title: "Ahorrar para depósito de seguridad", description: "Acumular fondos para costos iniciales" },
      3: { title: "Investigar vecindarios", description: "Encontrar áreas seguras y asequibles con buen acceso" },
      4: { title: "Encontrar propietarios amigables con vivienda", description: "Localizar propietarios dispuestos a alquilar a personas anteriormente encarceladas" },
      5: { title: "Completar solicitudes de alquiler", description: "Enviar solicitudes con toda la información requerida" },
      6: { title: "Asegurar asistencia de alquiler si es necesario", description: "Aplicar para vales y programas de asistencia" },
      7: { title: "Firmar contrato de arrendamiento y mudarse", description: "Finalizar acuerdo de alquiler y establecer residencia" }
    },
    'emotional-preparedness': {
      1: { title: "Conectarse con servicios de consejería", description: "Encontrar apoyo profesional de salud mental y terapia" },
      2: { title: "Unirse a grupos de apoyo", description: "Conectarse con otros que entienden tu camino" },
      3: { title: "Desarrollar estrategias de afrontamiento", description: "Aprender formas saludables de manejar el estrés y la ansiedad" },
      4: { title: "Practicar estrategias de revelación", description: "Prepararse para conversaciones sobre tu pasado" },
      5: { title: "Construir una red de apoyo", description: "Cultivar relaciones con amigos y familiares de confianza" },
      6: { title: "Abordar la vergüenza y culpa", description: "Trabajar a través de sentimientos de vergüenza con ayuda profesional" },
      7: { title: "Enfocarse en el crecimiento personal", description: "Establecer metas para la auto-mejora y sanación" },
      8: { title: "Practicar la autodefensa", description: "Aprender a defenderte a ti mismo respetuosamente" }
    }
  }
};

// Function to translate playbook content
function translatePlaybook(playbook: Playbook, language: Language): Playbook {
  if (language === 'en') {
    return playbook; // Return as-is for English
  }
  
  const translations = stepTranslations[language]?.[playbook.id];
  if (!translations) {
    return playbook; // Fallback to English if no translations
  }
  
  const translatedSteps = (playbook.steps as PlaybookStep[]).map(step => ({
    ...step,
    title: translations[step.id]?.title || step.title,
    description: translations[step.id]?.description || step.description
  }));
  
  return {
    ...playbook,
    steps: translatedSteps
  };
}

// Helper function to detect completion requests in user messages
function detectCompletionRequest(message: string): boolean {
  const completionPhrases = [
    "mark", "complete", "done", "finished", "completed", "check off",
    "i completed", "i finished", "i did", "i have done", "just finished",
    "mark as complete", "mark complete", "mark as done", "set as complete"
  ];
  
  const lowerMessage = message.toLowerCase();
  const detected = completionPhrases.some(phrase => lowerMessage.includes(phrase));
  console.log(`[DEBUG] Completion detection for "${message}": ${detected}`);
  return detected;
}

// Helper function to find matching step based on user description
function findMatchingStep(message: string, steps: PlaybookStep[], completedSteps: number[]): PlaybookStep | null {
  const lowerMessage = message.toLowerCase();
  console.log(`[DEBUG] Looking for step match in message: "${message}"`);
  
  // Find incomplete steps
  const incompleteSteps = steps.filter(step => !completedSteps.includes(step.id));
  console.log(`[DEBUG] ${incompleteSteps.length} incomplete steps available`);
  
  // Try exact phrase matches first (most reliable)
  for (const step of incompleteSteps) {
    const stepTitle = step.title.toLowerCase();
    console.log(`[DEBUG] Checking step ${step.id}: "${step.title}"`);
    
    // Check if the message contains the step title or key phrases
    if (lowerMessage.includes(stepTitle)) {
      console.log(`[DEBUG] Found exact title match for step ${step.id}: "${step.title}"`);
      return step;
    }
    
    // Check for key words that uniquely identify this step
    const stepWords = stepTitle.split(/\s+/).filter(word => word.length > 2);
    const messageWords = lowerMessage.split(/\s+/);
    
    // Count how many significant words from the step title appear in the message
    const matchingWords = stepWords.filter(stepWord => 
      messageWords.some(msgWord => msgWord.includes(stepWord) || stepWord.includes(msgWord))
    );
    
    console.log(`[DEBUG] Step "${step.title}" has ${matchingWords.length} matching words:`, matchingWords);
    
    // If most of the step title words are in the message, it's a match
    if (matchingWords.length >= Math.ceil(stepWords.length * 0.6) && matchingWords.length >= 1) {
      console.log(`[DEBUG] Found word match for step ${step.id}: "${step.title}"`);
      return step;
    }
  }
  
  // Try description matching as fallback
  for (const step of incompleteSteps) {
    const descWords = step.description.toLowerCase().split(/\s+/).filter(word => word.length > 3);
    const messageWords = lowerMessage.split(/\s+/);
    
    const descMatches = descWords.filter(descWord => 
      messageWords.some(msgWord => msgWord.includes(descWord) || descWord.includes(msgWord))
    );
    
    if (descMatches.length >= 2) {
      console.log(`[DEBUG] Found description match for step ${step.id}: "${step.title}"`);
      return step;
    }
  }
  
  console.log(`[DEBUG] No matching step found for message: "${message}"`);
  return null;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Get current user (for demo, always return default user)
  app.get("/api/user", async (req, res) => {
    try {
      const user = await storage.getUser("default-user");
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const overallProgress = await storage.getUserOverallProgress(user.id);
      res.json({ ...user, overallProgress });
    } catch (error) {
      res.status(500).json({ message: "Failed to get user" });
    }
  });

  // Get all playbooks
  app.get("/api/playbooks", async (req, res) => {
    try {
      const language = (req.query.lang as Language) || 'en';
      const playbooks = await storage.getPlaybooks();
      const translatedPlaybooks = playbooks.map(playbook => translatePlaybook(playbook, language));
      res.json(translatedPlaybooks);
    } catch (error) {
      res.status(500).json({ message: "Failed to get playbooks" });
    }
  });

  // Get specific playbook
  app.get("/api/playbooks/:id", async (req, res) => {
    try {
      const language = (req.query.lang as Language) || 'en';
      const playbook = await storage.getPlaybook(req.params.id);
      if (!playbook) {
        return res.status(404).json({ message: "Playbook not found" });
      }
      const translatedPlaybook = translatePlaybook(playbook, language);
      res.json(translatedPlaybook);
    } catch (error) {
      res.status(500).json({ message: "Failed to get playbook" });
    }
  });

  // Get user progress for a playbook
  app.get("/api/progress/:playbookId", async (req, res) => {
    try {
      const progress = await storage.getUserProgress("default-user", req.params.playbookId);
      res.json(progress || { completedSteps: [], progressPercentage: 0 });
    } catch (error) {
      res.status(500).json({ message: "Failed to get progress" });
    }
  });

  // Update user progress
  app.post("/api/progress", async (req, res) => {
    try {
      const progressData = insertUserProgressSchema.parse({
        ...req.body,
        userId: "default-user"
      });
      
      const progress = await storage.updateUserProgress(progressData);
      res.json(progress);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid progress data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update progress" });
    }
  });

  // Get chat messages
  app.get("/api/chat/:playbookId?", async (req, res) => {
    try {
      const messages = await storage.getChatMessages("default-user", req.params.playbookId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to get chat messages" });
    }
  });

  // Send chat message
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, playbookId, language = 'en' } = req.body;
      
      if (!message) {
        return res.status(400).json({ message: "Message is required" });
      }

      // Save user message
      const userMessage = await storage.addChatMessage({
        userId: "default-user",
        playbookId,
        message,
        isUser: true
      });

      // Get playbook context
      const playbook = playbookId ? await storage.getPlaybook(playbookId) : undefined;
      const userProgress = playbookId ? await storage.getUserProgress("default-user", playbookId) : undefined;

      // Check for step completion request
      let stepCompletionUpdate = null;
      if (playbook && userProgress && detectCompletionRequest(message)) {
        const steps = playbook.steps as PlaybookStep[];
        const completedSteps = Array.isArray(userProgress.completedSteps) ? userProgress.completedSteps : [];
        const matchedStep = findMatchingStep(message, steps, completedSteps);
        if (matchedStep) {
          const newCompletedSteps = [...completedSteps, matchedStep.id];
          const progressPercentage = Math.round((newCompletedSteps.length / steps.length) * 100);
          
          stepCompletionUpdate = await storage.updateUserProgress({
            userId: "default-user",
            playbookId: playbook.id,
            completedSteps: newCompletedSteps,
            progressPercentage
          });
        }
      }

      // Get AI response
      const aiResponse = await getChatResponse(
        message,
        playbook?.title,
        Array.isArray(userProgress?.completedSteps) ? userProgress.completedSteps : [],
        language
      );

      // Save AI message
      const aiMessage = await storage.addChatMessage({
        userId: "default-user",
        playbookId,
        message: aiResponse.message,
        isUser: false
      });

      res.json({
        userMessage,
        aiMessage,
        suggestions: aiResponse.suggestions,
        stepCompleted: stepCompletionUpdate ? {
          stepId: Array.isArray(stepCompletionUpdate.completedSteps) ? 
            stepCompletionUpdate.completedSteps[stepCompletionUpdate.completedSteps.length - 1] : 0,
          progressPercentage: stepCompletionUpdate.progressPercentage || 0
        } : null
      });
    } catch (error) {
      console.error("Chat error:", error);
      res.status(500).json({ message: "Failed to process chat message" });
    }
  });

  // ==== CALL MANAGEMENT ROUTES ====
  
  // Start a new call
  app.post("/api/calls", async (req, res) => {
    try {
      const callData = insertCallSchema.parse({
        ...req.body,
        userId: "default-user"
      });
      
      const call = await storage.createCall(callData);
      
      // Start voice agent (VAPI or simulation)
      const vapiCallId = await handleCallStart(call.id, call.playbookId, callData.phoneNumber || undefined);
      
      // Store VAPI call ID if available
      if (vapiCallId) {
        console.log(`[Routes] Call ${call.id} linked to VAPI call ${vapiCallId}`);
      }
      
      res.json(call);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid call data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create call" });
    }
  });

  // Get active calls for user
  app.get("/api/calls/active", async (req, res) => {
    try {
      const activeCalls = await storage.getActiveCalls("default-user");
      res.json(activeCalls);
    } catch (error) {
      res.status(500).json({ message: "Failed to get active calls" });
    }
  });

  // Get call details
  app.get("/api/calls/:callId", async (req, res) => {
    try {
      const call = await storage.getCall(req.params.callId);
      if (!call) {
        return res.status(404).json({ message: "Call not found" });
      }
      res.json(call);
    } catch (error) {
      res.status(500).json({ message: "Failed to get call" });
    }
  });

  // End a call
  app.post("/api/calls/:callId/end", async (req, res) => {
    try {
      const { summary, transcript } = req.body;
      
      if (!summary) {
        return res.status(400).json({ message: "Summary is required" });
      }

      const call = await storage.endCall(req.params.callId, summary, transcript);
      
      // Stop voice agent (VAPI or simulation)
      await handleCallEnd(req.params.callId);
      
      // Send SMS summary if phone number is available
      if (call.phoneNumber) {
        try {
          const resources = await storage.getCallResources(req.params.callId);
          const resourceTitles = resources.map(r => r.title);
          
          await sendCallSummary(call.phoneNumber, summary, resourceTitles);
        } catch (smsError) {
          console.error("Failed to send SMS summary:", smsError);
          // Don't fail the entire request if SMS fails
        }
      }
      
      res.json(call);
    } catch (error) {
      res.status(500).json({ message: "Failed to end call" });
    }
  });

  // ==== CALL RESOURCES ROUTES ====
  
  // Add resource during call
  app.post("/api/calls/:callId/resources", async (req, res) => {
    try {
      const resourceData = insertCallResourceSchema.parse({
        ...req.body,
        callId: req.params.callId
      });
      
      const resource = await storage.addCallResource(resourceData);
      res.json(resource);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid resource data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to add resource" });
    }
  });

  // Get resources for a call
  app.get("/api/calls/:callId/resources", async (req, res) => {
    try {
      const resources = await storage.getCallResources(req.params.callId);
      res.json(resources);
    } catch (error) {
      res.status(500).json({ message: "Failed to get call resources" });
    }
  });

  // Get all user's call resources
  app.get("/api/user/call-resources", async (req, res) => {
    try {
      const userCallResources = await storage.getUserCallResources("default-user");
      res.json(userCallResources);
    } catch (error) {
      res.status(500).json({ message: "Failed to get user call resources" });
    }
  });

  // ==== CALL TASK UPDATES ROUTES ====
  
  // Record task completion during call
  app.post("/api/calls/:callId/task-updates", async (req, res) => {
    try {
      const updateData = insertCallTaskUpdateSchema.parse({
        ...req.body,
        callId: req.params.callId
      });
      
      const taskUpdate = await storage.addCallTaskUpdate(updateData);
      
      // Also update the actual user progress
      const existingProgress = await storage.getUserProgress("default-user", updateData.playbookId);
      const completedSteps = Array.isArray(existingProgress?.completedSteps) ? [...existingProgress.completedSteps] : [];
      
      if (!completedSteps.includes(updateData.stepId)) {
        completedSteps.push(updateData.stepId);
        
        // Update progress percentage
        const playbook = await storage.getPlaybook(updateData.playbookId);
        const totalSteps = Array.isArray(playbook?.steps) ? playbook.steps.length : 1;
        const progressPercentage = Math.round((completedSteps.length / totalSteps) * 100);
        
        await storage.updateUserProgress({
          userId: "default-user",
          playbookId: updateData.playbookId,
          completedSteps,
          progressPercentage
        });
      }
      
      res.json(taskUpdate);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid task update data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to record task update" });
    }
  });

  // Get task updates for a call
  app.get("/api/calls/:callId/task-updates", async (req, res) => {
    try {
      const taskUpdates = await storage.getCallTaskUpdates(req.params.callId);
      res.json(taskUpdates);
    } catch (error) {
      res.status(500).json({ message: "Failed to get task updates" });
    }
  });

  // ==== WEBHOOK ENDPOINTS ====
  
  // VAPI webhook endpoint for call events
  app.post("/api/webhooks/vapi", async (req, res) => {
    try {
      await processVAPIWebhook(req.body);
      res.status(200).json({ message: "Webhook processed successfully" });
    } catch (error) {
      console.error("VAPI webhook error:", error);
      res.status(500).json({ message: "Failed to process webhook" });
    }
  });

  // ==== TEST ENDPOINTS ====
  
  // Simple VAPI info endpoint
  app.get("/api/vapi-info", async (req, res) => {
    const apiKey = process.env.VAPI_API_KEY;
    const assistantId = process.env.VAPI_ASSISTANT_ID;
    const phoneNumber = process.env.VAPI_PHONE_NUMBER;
    
    res.json({
      configured: {
        apiKey: !!apiKey,
        assistantId: !!assistantId,
        phoneNumber: !!phoneNumber
      },
      apiKeyPrefix: apiKey ? apiKey.substring(0, 15) + "..." : "not configured",
      keyType: apiKey ? (apiKey.startsWith('sk-') ? 'private' : apiKey.startsWith('pk-') ? 'public' : 'unknown') : 'none',
      assistantId: assistantId || "not configured",
      phoneNumber: phoneNumber || "not configured",
      issue: "VAPI returns 401: Invalid Key. Hot tip, you may be using the private key instead of the public key, or vice versa."
    });
  });
  
  // Test VAPI credentials and connection
  app.get("/api/test/vapi", async (req, res) => {
    try {
      const apiKey = process.env.VAPI_API_KEY;
      const assistantId = process.env.VAPI_ASSISTANT_ID;
      const phoneNumber = process.env.VAPI_PHONE_NUMBER;
      
      if (!apiKey) {
        return res.json({
          status: "error",
          message: "VAPI_API_KEY not configured",
          configured: { apiKey: false, assistantId: !!assistantId, phoneNumber: !!phoneNumber }
        });
      }

      console.log(`[VAPI Test] Testing with API key: ${apiKey.substring(0, 10)}...`);
      console.log(`[VAPI Test] Assistant ID: ${assistantId}`);
      console.log(`[VAPI Test] Phone Number: ${phoneNumber}`);

      // Test 1: List assistants
      const assistantsResponse = await fetch("https://api.vapi.ai/assistant", {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
      });

      console.log(`[VAPI Test] Assistants endpoint status: ${assistantsResponse.status}`);
      
      if (!assistantsResponse.ok) {
        const errorText = await assistantsResponse.text();
        console.error(`[VAPI Test] Assistants error:`, errorText);
        return res.json({
          status: "error",
          message: `Authentication failed: ${assistantsResponse.status} ${assistantsResponse.statusText}`,
          details: errorText,
          configured: { apiKey: true, assistantId: !!assistantId, phoneNumber: !!phoneNumber }
        });
      }

      const assistants = await assistantsResponse.json();
      console.log(`[VAPI Test] Found ${assistants.length} assistants`);

      // Test 2: Validate specific assistant if provided
      let assistantValid = false;
      if (assistantId) {
        const assistantResponse = await fetch(`https://api.vapi.ai/assistant/${assistantId}`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
        });

        console.log(`[VAPI Test] Assistant validation status: ${assistantResponse.status}`);
        assistantValid = assistantResponse.ok;
        
        if (!assistantValid) {
          const errorText = await assistantResponse.text();
          console.error(`[VAPI Test] Assistant validation error:`, errorText);
        }
      }

      // Test 3: Try creating a simple call
      const callData = {
        type: "webCall",
        assistantId: assistantId,
      };

      console.log(`[VAPI Test] Testing call creation with data:`, callData);
      
      const callResponse = await fetch("https://api.vapi.ai/call", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(callData),
      });

      console.log(`[VAPI Test] Call creation status: ${callResponse.status}`);
      
      let callResult = null;
      let callError = null;
      
      if (callResponse.ok) {
        callResult = await callResponse.json();
        console.log(`[VAPI Test] Call created successfully:`, callResult);
      } else {
        callError = await callResponse.text();
        console.error(`[VAPI Test] Call creation error:`, callError);
      }

      res.json({
        status: "success",
        message: "VAPI credentials tested",
        configured: { 
          apiKey: true, 
          assistantId: !!assistantId, 
          phoneNumber: !!phoneNumber 
        },
        tests: {
          authentication: assistantsResponse.ok,
          assistantCount: assistants.length,
          assistantValid: assistantValid,
          callCreation: callResponse.ok,
          callResult: callResult,
          callError: callError
        },
        apiKeyPrefix: apiKey.substring(0, 10) + "...",
        assistantId: assistantId,
        phoneNumber: phoneNumber
      });

    } catch (error) {
      console.error("VAPI test error:", error);
      res.status(500).json({ 
        status: "error", 
        message: "Test failed", 
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Get user reminders
  app.get("/api/reminders", async (req, res) => {
    try {
      const status = req.query.status as string | undefined;
      const reminders = await storage.getUserReminders("default-user", status);
      res.json(reminders);
    } catch (error) {
      res.status(500).json({ message: "Failed to get reminders" });
    }
  });

  // Get due reminders
  app.get("/api/reminders/due", async (req, res) => {
    try {
      const reminders = await storage.getDueReminders("default-user");
      res.json(reminders);
    } catch (error) {
      res.status(500).json({ message: "Failed to get due reminders" });
    }
  });

  // Create reminder
  app.post("/api/reminders", async (req, res) => {
    try {
      // Preprocess the request body to handle date strings
      const processedBody = {
        ...req.body,
        userId: "default-user",
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : undefined,
        playbookId: req.body.playbookId && req.body.playbookId.trim() !== '' ? req.body.playbookId : null,
        stepId: req.body.stepId && req.body.stepId > 0 ? req.body.stepId : null,
        status: req.body.status || 'active'
      };
      
      const reminderData = insertReminderSchema.parse(processedBody);
      
      const reminder = await storage.createReminder(reminderData);
      res.json(reminder);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid reminder data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create reminder" });
    }
  });

  // Get specific reminder
  app.get("/api/reminders/:id", async (req, res) => {
    try {
      const reminder = await storage.getReminder(req.params.id);
      if (!reminder) {
        return res.status(404).json({ message: "Reminder not found" });
      }
      res.json(reminder);
    } catch (error) {
      res.status(500).json({ message: "Failed to get reminder" });
    }
  });

  // Update reminder
  app.put("/api/reminders/:id", async (req, res) => {
    try {
      const updates = insertReminderSchema.partial().parse(req.body);
      const reminder = await storage.updateReminder(req.params.id, updates);
      res.json(reminder);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid reminder data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update reminder" });
    }
  });

  // Delete reminder
  app.delete("/api/reminders/:id", async (req, res) => {
    try {
      await storage.deleteReminder(req.params.id);
      res.json({ message: "Reminder deleted" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete reminder" });
    }
  });

  // Mark notification as sent
  app.post("/api/reminders/:id/notification-sent", async (req, res) => {
    try {
      await storage.markNotificationSent(req.params.id);
      res.json({ message: "Notification marked as sent" });
    } catch (error) {
      res.status(500).json({ message: "Failed to mark notification" });
    }
  });

  // ==== SURVEY ENDPOINTS ====

  // Get user surveys
  app.get("/api/surveys", async (req, res) => {
    try {
      const surveys = await storage.getUserSurveys("default-user");
      res.json(surveys);
    } catch (error) {
      res.status(500).json({ message: "Failed to get surveys" });
    }
  });

  // Get specific survey by type
  app.get("/api/surveys/:type", async (req, res) => {
    try {
      const survey = await storage.getUserSurvey("default-user", req.params.type);
      if (!survey) {
        return res.status(404).json({ message: "Survey not found" });
      }
      res.json(survey);
    } catch (error) {
      res.status(500).json({ message: "Failed to get survey" });
    }
  });

  // Create or update survey
  app.post("/api/surveys", async (req, res) => {
    try {
      const surveyData = insertUserSurveySchema.parse({
        ...req.body,
        userId: "default-user"
      });
      
      // Check if survey already exists
      const existingSurvey = await storage.getUserSurvey("default-user", surveyData.surveyType);
      
      let survey;
      if (existingSurvey) {
        survey = await storage.updateUserSurvey(existingSurvey.id, surveyData.responses);
      } else {
        survey = await storage.createUserSurvey(surveyData);
      }
      
      res.json(survey);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid survey data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to save survey" });
    }
  });

  // Survey questions endpoint - returns available survey questions
  app.get("/api/surveys/questions/:type", async (req, res) => {
    const surveyType = req.params.type;
    const language = (req.query.language || 'en') as Language;
    
    try {
      let questions;
      
      switch (surveyType) {
        case 'demographics':
          questions = [
            {
              id: 'raceEthnicity',
              type: 'multiple',
              question: language === 'es' 
                ? '¿Cómo se identifica en términos de raza/etnia? (Seleccione todas las que apliquen)'
                : 'How do you identify in terms of race/ethnicity? (Select all that apply)',
              options: language === 'es'
                ? ['Afroamericano/Negro', 'Asiático', 'Blanco/Caucásico', 'Hispano/Latino', 'Nativo Americano', 'Isleño del Pacífico', 'Multirracial', 'Otro', 'Prefiero no decir']
                : ['African American/Black', 'Asian', 'White/Caucasian', 'Hispanic/Latino', 'Native American', 'Pacific Islander', 'Multiracial', 'Other', 'Prefer not to say'],
              required: false
            },
            {
              id: 'age',
              type: 'single',
              question: language === 'es' ? '¿Cuál es su rango de edad?' : 'What is your age range?',
              options: language === 'es'
                ? ['18-24', '25-34', '35-44', '45-54', '55-64', '65+', 'Prefiero no decir']
                : ['18-24', '25-34', '35-44', '45-54', '55-64', '65+', 'Prefer not to say'],
              required: false
            },
            {
              id: 'gender',
              type: 'single',
              question: language === 'es' ? '¿Cómo se identifica en términos de género?' : 'How do you identify in terms of gender?',
              options: language === 'es'
                ? ['Masculino', 'Femenino', 'No binario', 'Otro', 'Prefiero no decir']
                : ['Male', 'Female', 'Non-binary', 'Other', 'Prefer not to say'],
              required: false
            },
            {
              id: 'education',
              type: 'single',
              question: language === 'es' ? '¿Cuál es su nivel educativo más alto?' : 'What is your highest level of education?',
              options: language === 'es'
                ? ['Menos que preparatoria', 'Diploma de preparatoria/GED', 'Algo de universidad', 'Licenciatura', 'Postgrado', 'Prefiero no decir']
                : ['Less than high school', 'High school diploma/GED', 'Some college', 'Bachelor\'s degree', 'Graduate degree', 'Prefer not to say'],
              required: false
            }
          ];
          break;
          
        case 'supervision':
          questions = [
            {
              id: 'supervisionLevel',
              type: 'single',
              question: language === 'es' 
                ? '¿Cuál es su nivel actual de supervisión?' 
                : 'What is your current level of supervision?',
              options: language === 'es'
                ? ['Libertad condicional', 'Libertad bajo palabra', 'Pretrial', 'Supervisión comunitaria', 'Ninguna supervisión', 'Prefiero no decir']
                : ['Probation', 'Parole', 'Pretrial', 'Community supervision', 'No supervision', 'Prefer not to say'],
              required: true
            },
            {
              id: 'reportingFrequency',
              type: 'single',
              question: language === 'es'
                ? '¿Con qué frecuencia debe reportarse?'
                : 'How often are you required to report?',
              options: language === 'es'
                ? ['Diario', 'Semanal', 'Bisemanal', 'Mensual', 'Según necesidad', 'No aplica']
                : ['Daily', 'Weekly', 'Bi-weekly', 'Monthly', 'As needed', 'Not applicable'],
              required: false
            },
            {
              id: 'restrictions',
              type: 'multiple',
              question: language === 'es'
                ? '¿Cuáles de las siguientes restricciones se aplican a usted? (Seleccione todas las que apliquen)'
                : 'Which of the following restrictions apply to you? (Select all that apply)',
              options: language === 'es'
                ? ['Toque de queda', 'Restricciones de viaje', 'Prohibición de alcohol/drogas', 'Restricciones de empleo', 'Restricciones de asociación', 'Monitoreo electrónico', 'Ninguna', 'Prefiero no decir']
                : ['Curfew', 'Travel restrictions', 'Alcohol/drug prohibition', 'Employment restrictions', 'Association restrictions', 'Electronic monitoring', 'None', 'Prefer not to say'],
              required: false
            }
          ];
          break;
          
        default:
          return res.status(400).json({ message: "Invalid survey type" });
      }
      
      res.json({ questions });
    } catch (error) {
      res.status(500).json({ message: "Failed to get survey questions" });
    }
  });

  // ==== RESOURCE LOCATOR ENDPOINTS ====

  // Get all local resources with optional filters
  app.get("/api/resources", async (req, res) => {
    try {
      const filters = {
        category: req.query.category as string,
        city: req.query.city as string,
        zipCode: req.query.zipCode as string,
        searchTerm: req.query.search as string,
      };
      
      // Remove undefined values
      Object.keys(filters).forEach(key => {
        if (filters[key as keyof typeof filters] === undefined) {
          delete filters[key as keyof typeof filters];
        }
      });
      
      const resources = await storage.getLocalResources(Object.keys(filters).length > 0 ? filters : undefined);
      res.json(resources);
    } catch (error) {
      res.status(500).json({ message: "Failed to get resources" });
    }
  });

  // Search resources
  app.get("/api/resources/search", async (req, res) => {
    try {
      const query = req.query.q as string;
      const city = req.query.city as string;
      const zipCode = req.query.zipCode as string;
      
      if (!query) {
        return res.status(400).json({ message: "Search query is required" });
      }
      
      const location = (city || zipCode) ? { city, zipCode } : undefined;
      const resources = await storage.searchLocalResources(query, location);
      res.json(resources);
    } catch (error) {
      res.status(500).json({ message: "Failed to search resources" });
    }
  });

  // Get specific resource
  app.get("/api/resources/:id", async (req, res) => {
    try {
      const resource = await storage.getLocalResource(req.params.id);
      if (!resource) {
        return res.status(404).json({ message: "Resource not found" });
      }
      res.json(resource);
    } catch (error) {
      res.status(500).json({ message: "Failed to get resource" });
    }
  });

  // Save/unsave resource for user
  app.post("/api/resources/:id/save", async (req, res) => {
    try {
      const resourceId = req.params.id;
      const userId = "default-user";
      
      // Check if already saved
      const isSaved = await storage.isResourceSaved(userId, resourceId);
      
      if (isSaved) {
        await storage.removeUserResourceSave(userId, resourceId);
        res.json({ saved: false, message: "Resource removed from saved list" });
      } else {
        await storage.saveUserResource({ userId, resourceId });
        res.json({ saved: true, message: "Resource saved successfully" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to save/unsave resource" });
    }
  });

  // Get user's saved resources
  app.get("/api/user/saved-resources", async (req, res) => {
    try {
      const userId = "default-user";
      const savedResources = await storage.getUserResourceSaves(userId);
      
      // Get full resource data for each saved resource
      const resources = await Promise.all(
        savedResources.map(async (save) => {
          const resource = await storage.getLocalResource(save.resourceId);
          return resource ? { ...resource, savedAt: save.createdAt } : null;
        })
      );
      
      // Filter out any null values
      const validResources = resources.filter(r => r !== null);
      res.json(validResources);
    } catch (error) {
      res.status(500).json({ message: "Failed to get saved resources" });
    }
  });

  // Create resource review
  app.post("/api/resources/:id/reviews", async (req, res) => {
    try {
      const resourceId = req.params.id;
      const userId = "default-user";
      
      const reviewData = {
        userId,
        resourceId,
        rating: req.body.rating,
        comment: req.body.comment,
        wouldRecommend: req.body.wouldRecommend,
      };
      
      const review = await storage.createResourceReview(reviewData);
      res.json(review);
    } catch (error) {
      res.status(500).json({ message: "Failed to create review" });
    }
  });

  // Get resource reviews
  app.get("/api/resources/:id/reviews", async (req, res) => {
    try {
      const resourceId = req.params.id;
      const reviews = await storage.getResourceReviews(resourceId);
      res.json(reviews);
    } catch (error) {
      res.status(500).json({ message: "Failed to get reviews" });
    }
  });

  // Image upload and serving endpoints
  const objectStorageService = new ObjectStorageService();

  // Get upload URL for images
  app.post("/api/images/upload", async (req, res) => {
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // Serve uploaded images
  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      await objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving image:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "Image not found" });
      }
      return res.status(500).json({ error: "Failed to serve image" });
    }
  });

  // Serve public images
  app.get("/public-objects/:filePath(*)", async (req, res) => {
    try {
      const filePath = req.params.filePath;
      const file = await objectStorageService.searchPublicObject(filePath);
      if (!file) {
        return res.status(404).json({ error: "File not found" });
      }
      await objectStorageService.downloadObject(file, res);
    } catch (error) {
      console.error("Error serving public image:", error);
      return res.status(500).json({ error: "Failed to serve image" });
    }
  });

  // Image analysis endpoints
  const { analyzeImageForData, analyzeTextForData, suggestFormFields } = await import("./services/image-analysis");
  
  // Analyze image for demographic data and activity history
  app.post("/api/images/analyze", async (req, res) => {
    try {
      const { imageUrl, imageData } = req.body;
      
      if (!imageUrl && !imageData) {
        return res.status(400).json({ error: "Image URL or base64 data required" });
      }
      
      const analysisResult = await analyzeImageForData(imageUrl || imageData);
      const fieldSuggestions = suggestFormFields(analysisResult);
      
      res.json({
        ...analysisResult,
        fieldSuggestions
      });
    } catch (error) {
      console.error("Error analyzing image:", error);
      res.status(500).json({ error: "Failed to analyze image" });
    }
  });

  // Analyze text for demographic data
  app.post("/api/text/analyze", async (req, res) => {
    try {
      const { text } = req.body;
      
      if (!text) {
        return res.status(400).json({ error: "Text content required" });
      }
      
      const analysisResult = await analyzeTextForData(text);
      const fieldSuggestions = suggestFormFields(analysisResult);
      
      res.json({
        ...analysisResult,
        fieldSuggestions
      });
    } catch (error) {
      console.error("Error analyzing text:", error);
      res.status(500).json({ error: "Failed to analyze text" });
    }
  });

  // Submit contextual survey responses
  app.post("/api/surveys/contextual", async (req, res) => {
    try {
      const { context, responses, triggeredBy } = req.body;
      const userId = "default-user";
      
      if (!context || !responses) {
        return res.status(400).json({ error: "Context and responses required" });
      }
      
      // Save the contextual survey data
      const surveyData = {
        ...responses,
        surveyContext: context,
        triggeredBy,
        completedAt: new Date().toISOString()
      };
      
      try {
        // Check if survey exists
        const existingSurvey = await storage.getUserSurvey(userId, context);
        if (existingSurvey) {
          // Update existing survey
          await storage.updateUserSurvey(existingSurvey.id, surveyData);
          res.json({ message: "Contextual survey updated", context, data: surveyData });
        } else {
          // Create new survey
          await storage.createUserSurvey({ userId, surveyType: context, responses: surveyData });
          res.json({ message: "Contextual survey saved", context, data: surveyData });
        }
      } catch (storageError) {
        // If survey storage not available, just acknowledge receipt
        console.log("Survey data received:", surveyData);
        res.json({ message: "Survey data received", context, data: surveyData });
      }
      
    } catch (error) {
      console.error("Error saving contextual survey:", error);
      res.status(500).json({ error: "Failed to save survey" });
    }
  });

  // Auto-fill survey based on extracted data
  app.post("/api/surveys/auto-fill", async (req, res) => {
    try {
      const { extractedData, surveyType } = req.body;
      const userId = "default-user";
      
      if (!extractedData || !surveyType) {
        return res.status(400).json({ error: "Extracted data and survey type required" });
      }
      
      // Map extracted data to survey fields
      const surveyData: any = {};
      
      if (surveyType === 'demographics') {
        const { demographics } = extractedData;
        
        if (demographics.name) {
          const nameParts = demographics.name.split(' ');
          surveyData.firstName = nameParts[0];
          if (nameParts.length > 1) {
            surveyData.lastName = nameParts.slice(-1)[0];
          }
        }
        
        if (demographics.dateOfBirth) surveyData.dateOfBirth = demographics.dateOfBirth;
        if (demographics.gender) surveyData.gender = demographics.gender.toLowerCase();
        if (demographics.race) {
          // Map common race/ethnicity values
          const raceMapping: Record<string, string> = {
            'white': 'white',
            'black': 'black',
            'african american': 'black', 
            'hispanic': 'hispanic',
            'latino': 'hispanic',
            'asian': 'asian',
            'native american': 'native',
            'american indian': 'native'
          };
          surveyData.race = raceMapping[demographics.race.toLowerCase()] || 'other';
        }
        if (demographics.address) surveyData.address = demographics.address;
        if (demographics.phoneNumber) surveyData.phoneNumber = demographics.phoneNumber;
        
        // Employment and education from activity history
        if (extractedData.activityHistory) {
          const employment = extractedData.activityHistory.flatMap((h: any) => h.employmentHistory || []);
          const education = extractedData.activityHistory.flatMap((h: any) => h.educationHistory || []);
          
          if (employment.length > 0) {
            surveyData.employmentStatus = 'employed';
            surveyData.currentEmployer = employment[0].employer;
          }
          
          if (education.length > 0) {
            const highestEd = education[0];
            if (highestEd.degree) {
              if (highestEd.degree.toLowerCase().includes('high school')) {
                surveyData.educationLevel = 'highSchool';
              } else if (highestEd.degree.toLowerCase().includes('bachelor')) {
                surveyData.educationLevel = 'bachelors';
              } else if (highestEd.degree.toLowerCase().includes('master')) {
                surveyData.educationLevel = 'masters';
              } else if (highestEd.degree.toLowerCase().includes('associate')) {
                surveyData.educationLevel = 'associates';
              }
            }
          }
        }
      }
      
      // Save the survey data
      try {
        const existingSurvey = await storage.getUserSurvey(userId, surveyType);
        if (existingSurvey) {
          // Update existing survey
          const updatedData = { ...existingSurvey.responses, ...surveyData, extractedFrom: 'image_analysis' };
          await storage.updateUserSurvey(existingSurvey.id, updatedData);
          res.json({ message: "Survey updated with extracted data", data: updatedData });
        } else {
          // Create new survey
          const newSurveyData = { ...surveyData, extractedFrom: 'image_analysis' };
          await storage.createUserSurvey({ userId, surveyType, responses: newSurveyData });
          res.json({ message: "Survey created with extracted data", data: newSurveyData });
        }
      } catch (surveyError) {
        // If survey functionality not available, just return the mapped data
        res.json({ message: "Data extracted and mapped successfully", data: surveyData });
      }
      
    } catch (error) {
      console.error("Error auto-filling survey:", error);
      res.status(500).json({ error: "Failed to auto-fill survey" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
