import { type User, type InsertUser, type Playbook, type UserProgress, type InsertUserProgress, type ChatMessage, type InsertChatMessage, type Call, type InsertCall, type CallResource, type InsertCallResource, type CallTaskUpdate, type InsertCallTaskUpdate, type PlaybookStep, type Reminder, type InsertReminder, type UserSurvey, type InsertUserSurvey, type LocalResource, type InsertLocalResource, type ResourceReview, type InsertResourceReview, type UserResourceSave, type InsertUserResourceSave } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getPlaybooks(): Promise<Playbook[]>;
  getPlaybook(id: string): Promise<Playbook | undefined>;
  
  getUserProgress(userId: string, playbookId: string): Promise<UserProgress | undefined>;
  updateUserProgress(progress: InsertUserProgress): Promise<UserProgress>;
  getUserOverallProgress(userId: string): Promise<number>;
  
  getChatMessages(userId: string, playbookId?: string): Promise<ChatMessage[]>;
  addChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  
  // Call management
  createCall(call: InsertCall): Promise<Call>;
  getCall(callId: string): Promise<Call | undefined>;
  getActiveCalls(userId: string): Promise<Call[]>;
  endCall(callId: string, summary: string, transcript?: string): Promise<Call>;
  
  // Call resources
  addCallResource(resource: InsertCallResource): Promise<CallResource>;
  getCallResources(callId: string): Promise<CallResource[]>;
  getUserCallResources(userId: string): Promise<{ call: Call; resources: CallResource[] }[]>;
  
  // Call task updates
  addCallTaskUpdate(update: InsertCallTaskUpdate): Promise<CallTaskUpdate>;
  getCallTaskUpdates(callId: string): Promise<CallTaskUpdate[]>;
  
  // Reminders
  createReminder(reminder: InsertReminder): Promise<Reminder>;
  getUserReminders(userId: string, status?: string): Promise<Reminder[]>;
  getReminder(id: string): Promise<Reminder | undefined>;
  updateReminder(id: string, updates: Partial<InsertReminder>): Promise<Reminder>;
  deleteReminder(id: string): Promise<void>;
  getDueReminders(userId: string): Promise<Reminder[]>;
  markNotificationSent(id: string): Promise<void>;

  // Surveys
  createUserSurvey(survey: InsertUserSurvey): Promise<UserSurvey>;
  getUserSurvey(userId: string, surveyType: string): Promise<UserSurvey | undefined>;
  updateUserSurvey(id: string, responses: any): Promise<UserSurvey>;
  getUserSurveys(userId: string): Promise<UserSurvey[]>;

  // Local Resources
  getLocalResources(filters?: { category?: string; city?: string; zipCode?: string; searchTerm?: string }): Promise<LocalResource[]>;
  getLocalResource(id: string): Promise<LocalResource | undefined>;
  createLocalResource(resource: InsertLocalResource): Promise<LocalResource>;
  updateLocalResource(id: string, updates: Partial<InsertLocalResource>): Promise<LocalResource>;
  deleteLocalResource(id: string): Promise<void>;
  searchLocalResources(query: string, location?: { city?: string; zipCode?: string }): Promise<LocalResource[]>;

  // Resource Reviews
  createResourceReview(review: InsertResourceReview): Promise<ResourceReview>;
  getResourceReviews(resourceId: string): Promise<ResourceReview[]>;
  getUserResourceReviews(userId: string): Promise<ResourceReview[]>;
  updateResourceReview(id: string, updates: Partial<InsertResourceReview>): Promise<ResourceReview>;
  deleteResourceReview(id: string): Promise<void>;

  // User Resource Saves
  saveUserResource(save: InsertUserResourceSave): Promise<UserResourceSave>;
  getUserResourceSaves(userId: string): Promise<UserResourceSave[]>;
  removeUserResourceSave(userId: string, resourceId: string): Promise<void>;
  isResourceSaved(userId: string, resourceId: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private playbooks: Map<string, Playbook>;
  private userProgress: Map<string, UserProgress>;
  private chatMessages: Map<string, ChatMessage>;
  private calls: Map<string, Call>;
  private callResources: Map<string, CallResource>;
  private callTaskUpdates: Map<string, CallTaskUpdate>;
  private reminders: Map<string, Reminder>;
  private userSurveys: Map<string, UserSurvey>;
  private localResources: Map<string, LocalResource>;
  private resourceReviews: Map<string, ResourceReview>;
  private userResourceSaves: Map<string, UserResourceSave>;

  constructor() {
    this.users = new Map();
    this.playbooks = new Map();
    this.userProgress = new Map();
    this.chatMessages = new Map();
    this.calls = new Map();
    this.callResources = new Map();
    this.callTaskUpdates = new Map();
    this.reminders = new Map();
    this.userSurveys = new Map();
    this.localResources = new Map();
    this.resourceReviews = new Map();
    this.userResourceSaves = new Map();
    
    // Initialize default playbooks
    this.initializePlaybooks();
    
    // Initialize sample local resources
    this.initializeSampleResources();
    
    // Create a default user for demo
    this.initializeDefaultUser();
  }

  private initializePlaybooks() {
    const defaultPlaybooks: Playbook[] = [
      {
        id: "ids-benefits",
        title: "IDs & Benefits",
        description: "Essential documents and assistance programs",
        icon: "fas fa-id-card",
        category: "documents",
        steps: [
          { 
            id: 1, 
            title: "Gather required documents", 
            description: "Birth certificate, Social Security card, proof of address",
            actions: [
              "Request certified birth certificate from vital records office",
              "Contact Social Security Administration for replacement card",
              "Obtain utility bill or lease agreement for proof of address",
              "Create copies of all documents for backup"
            ]
          },
          { 
            id: 2, 
            title: "Visit DMV for state ID", 
            description: "Bring all documents and application fee ($25-50)",
            actions: [
              "Fill out application form online or at DMV",
              "Bring birth certificate, Social Security card, and 2 proofs of address",
              "Pay application fee (check, cash, or money order)",
              "Take vision test and photo at DMV",
              "Wait 7-10 business days for ID to arrive by mail"
            ]
          },
          { 
            id: 3, 
            title: "Apply for SNAP benefits", 
            description: "Visit local SNAP office or apply online",
            actions: [
              "Complete SNAP application online or in person",
              "Provide proof of identity, income, and housing costs",
              "Schedule interview appointment with caseworker",
              "Submit all required documentation",
              "Receive EBT card within 7-30 days if approved"
            ]
          },
          { 
            id: 4, 
            title: "Apply for Medicaid", 
            description: "Health insurance through state program",
            actions: [
              "Visit Healthcare.gov or your state Medicaid office",
              "Complete Medicaid application with income information",
              "Provide proof of citizenship and state residency",
              "Submit application and wait for approval letter",
              "Choose a primary care doctor and health plan"
            ]
          },
          { 
            id: 5, 
            title: "Register to vote", 
            description: "Restore voting rights and civic participation",
            actions: [
              "Check your state's voting rights restoration process",
              "Complete voter registration form with current address",
              "Provide valid state ID or driver's license",
              "Submit registration at DMV, post office, or online",
              "Receive voter registration card by mail"
            ]
          },
          { 
            id: 6, 
            title: "Apply for housing assistance", 
            description: "Section 8 and other housing programs",
            actions: [
              "Contact local Public Housing Authority (PHA)",
              "Complete Section 8 Housing Choice Voucher application",
              "Join waiting list and provide all required documentation",
              "Apply for transitional housing programs",
              "Research low-income housing tax credit properties"
            ]
          },
          { 
            id: 7, 
            title: "Get library card", 
            description: "Access to computers and internet resources",
            actions: [
              "Visit local library with valid photo ID",
              "Complete library card application form",
              "Provide current address verification",
              "Learn about computer classes and job search resources",
              "Sign up for internet access and printing services"
            ]
          },
          { 
            id: 8, 
            title: "Set up bank account", 
            description: "Establish financial services and credit history",
            actions: [
              "Research banks that offer second chance banking",
              "Bring two forms of ID and initial deposit",
              "Open checking account with low or no fees",
              "Set up direct deposit for benefits or paychecks",
              "Request debit card and learn online banking"
            ]
          }
        ]
      },
      {
        id: "transitional-housing",
        title: "Transitional Housing",
        description: "Temporary safe housing solutions",
        icon: "fas fa-building",
        category: "housing",
        steps: [
          { 
            id: 1, 
            title: "Research transitional housing options", 
            description: "Halfway houses, sober living, temporary shelters",
            actions: [
              "Search online directories for transitional housing in your area",
              "Contact 211 (dial 2-1-1) for housing resource information",
              "Visit local reentry organizations for recommendations",
              "Check with your parole/probation officer for approved facilities",
              "Research program requirements and eligibility criteria"
            ]
          },
          { 
            id: 2, 
            title: "Contact housing programs", 
            description: "Call and inquire about availability and requirements",
            actions: [
              "Make a list of 5-10 potential housing programs",
              "Call during business hours to speak with intake coordinators",
              "Ask about current availability and waiting list status",
              "Inquire about program fees, rules, and expectations",
              "Request information packets and applications"
            ]
          },
          { 
            id: 3, 
            title: "Submit applications", 
            description: "Complete paperwork and provide required documentation",
            actions: [
              "Fill out applications completely and accurately",
              "Gather required documents (ID, criminal history, references)",
              "Write a personal statement explaining your housing needs",
              "Submit applications by deadline or as soon as possible",
              "Follow up within one week to confirm receipt"
            ]
          },
          { 
            id: 4, 
            title: "Schedule interviews", 
            description: "Meet with program coordinators and case managers",
            actions: [
              "Prepare for interview questions about your background",
              "Dress professionally and arrive 10 minutes early",
              "Bring all required documentation and references",
              "Ask questions about the program structure and expectations",
              "Be honest about your needs and commitment to the program"
            ]
          },
          { 
            id: 5, 
            title: "Complete background checks", 
            description: "Provide criminal history and references",
            actions: [
              "Obtain official criminal background check from state agency",
              "Provide contact information for 3-5 references",
              "Include employment history and previous housing information",
              "Submit any required medical or mental health documentation",
              "Pay any required background check or application fees"
            ]
          },
          { 
            id: 6, 
            title: "Move in and establish residency", 
            description: "Sign agreements and begin program participation",
            actions: [
              "Read and sign housing agreement and program rules",
              "Pay any required deposits or first month fees",
              "Attend orientation and meet with your case manager",
              "Set up automatic payment for program fees if possible",
              "Begin participating in required programs and meetings"
            ]
          }
        ]
      },
      {
        id: "permanent-housing",
        title: "Permanent Housing",
        description: "Long-term housing solutions",
        icon: "fas fa-home",
        category: "housing",
        steps: [
          { id: 1, title: "Build credit and rental history", description: "Establish positive financial record" },
          { id: 2, title: "Save for security deposit", description: "Accumulate funds for upfront costs" },
          { id: 3, title: "Research neighborhoods", description: "Find safe, affordable areas with good access" },
          { id: 4, title: "Find housing-friendly landlords", description: "Locate landlords willing to rent to formerly incarcerated" },
          { id: 5, title: "Complete rental applications", description: "Submit applications with all required information" },
          { id: 6, title: "Secure rental assistance if needed", description: "Apply for vouchers and assistance programs" },
          { id: 7, title: "Sign lease and move in", description: "Finalize rental agreement and establish residence" }
        ]
      },
      {
        id: "emotional-preparedness",
        title: "Emotional Preparedness",
        description: "Mental health and overcoming stigma",
        icon: "fas fa-heart",
        category: "wellness",
        steps: [
          { id: 1, title: "Connect with counseling services", description: "Find professional mental health support and therapy" },
          { id: 2, title: "Join support groups", description: "Connect with others who understand your journey" },
          { id: 3, title: "Develop coping strategies", description: "Learn healthy ways to manage stress and anxiety" },
          { id: 4, title: "Practice disclosure strategies", description: "Prepare for conversations about your background" },
          { id: 5, title: "Build a support network", description: "Cultivate relationships with trusted friends and family" },
          { id: 6, title: "Address shame and guilt", description: "Work through feelings of shame with professional help" },
          { id: 7, title: "Focus on personal growth", description: "Set goals for self-improvement and healing" },
          { id: 8, title: "Practice self-advocacy", description: "Learn to stand up for yourself respectfully" }
        ]
      }
    ];

    defaultPlaybooks.forEach(playbook => {
      this.playbooks.set(playbook.id, playbook);
    });
  }

  private initializeDefaultUser() {
    const defaultUser: User = {
      id: "default-user",
      username: "alex",
      password: "password",
      name: "Alex",
      daysProgress: 23,
      createdAt: new Date(),
    };
    this.users.set(defaultUser.id, defaultUser);

    // Initialize some progress for the default user
    const idsProgress: UserProgress = {
      id: randomUUID(),
      userId: "default-user",
      playbookId: "ids-benefits",
      completedSteps: [1, 2, 3, 4, 5, 6],
      progressPercentage: 75,
      updatedAt: new Date(),
    };
    this.userProgress.set(`${idsProgress.userId}-${idsProgress.playbookId}`, idsProgress);

    const housingProgress: UserProgress = {
      id: randomUUID(),
      userId: "default-user",
      playbookId: "transitional-housing",
      completedSteps: [1, 2],
      progressPercentage: 33,
      updatedAt: new Date(),
    };
    this.userProgress.set(`${housingProgress.userId}-${housingProgress.playbookId}`, housingProgress);
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id, 
      daysProgress: 0,
      createdAt: new Date() 
    };
    this.users.set(id, user);
    return user;
  }

  async getPlaybooks(): Promise<Playbook[]> {
    return Array.from(this.playbooks.values());
  }

  async getPlaybook(id: string): Promise<Playbook | undefined> {
    return this.playbooks.get(id);
  }

  async getUserProgress(userId: string, playbookId: string): Promise<UserProgress | undefined> {
    return this.userProgress.get(`${userId}-${playbookId}`);
  }

  async updateUserProgress(progress: InsertUserProgress): Promise<UserProgress> {
    const existing = this.userProgress.get(`${progress.userId}-${progress.playbookId}`);
    const userProgress: UserProgress = {
      id: existing?.id || randomUUID(),
      userId: progress.userId,
      playbookId: progress.playbookId,
      completedSteps: progress.completedSteps,
      progressPercentage: progress.progressPercentage || 0,
      updatedAt: new Date(),
    };
    this.userProgress.set(`${progress.userId}-${progress.playbookId}`, userProgress);
    return userProgress;
  }

  async getUserOverallProgress(userId: string): Promise<number> {
    const userProgressEntries = Array.from(this.userProgress.values())
      .filter(progress => progress.userId === userId);
    
    if (userProgressEntries.length === 0) return 0;
    
    const totalProgress = userProgressEntries.reduce((sum, progress) => sum + progress.progressPercentage, 0);
    return Math.round(totalProgress / userProgressEntries.length);
  }

  async getChatMessages(userId: string, playbookId?: string): Promise<ChatMessage[]> {
    return Array.from(this.chatMessages.values())
      .filter(message => 
        message.userId === userId && 
        (!playbookId || message.playbookId === playbookId)
      )
      .sort((a, b) => (a.timestamp?.getTime() || 0) - (b.timestamp?.getTime() || 0));
  }

  async addChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const id = randomUUID();
    const chatMessage: ChatMessage = {
      id,
      userId: message.userId,
      playbookId: message.playbookId || null,
      message: message.message,
      isUser: message.isUser,
      timestamp: new Date(),
    };
    this.chatMessages.set(id, chatMessage);
    return chatMessage;
  }

  // Call management methods
  async createCall(call: InsertCall): Promise<Call> {
    const id = randomUUID();
    const newCall: Call = {
      id,
      userId: call.userId,
      playbookId: call.playbookId,
      phoneNumber: call.phoneNumber || null,
      status: "active",
      startTime: new Date(),
      endTime: null,
      summary: null,
      transcript: null,
    };
    this.calls.set(id, newCall);
    return newCall;
  }

  async getCall(callId: string): Promise<Call | undefined> {
    return this.calls.get(callId);
  }

  async getActiveCalls(userId: string): Promise<Call[]> {
    return Array.from(this.calls.values())
      .filter(call => call.userId === userId && call.status === "active");
  }

  async endCall(callId: string, summary: string, transcript?: string): Promise<Call> {
    const call = this.calls.get(callId);
    if (!call) {
      throw new Error("Call not found");
    }
    
    const updatedCall: Call = {
      ...call,
      status: "completed",
      endTime: new Date(),
      summary,
      transcript: transcript || null,
    };
    this.calls.set(callId, updatedCall);
    return updatedCall;
  }

  // Call resources methods
  async addCallResource(resource: InsertCallResource): Promise<CallResource> {
    const id = randomUUID();
    const callResource: CallResource = {
      id,
      callId: resource.callId,
      resourceType: resource.resourceType,
      title: resource.title,
      description: resource.description || null,
      url: resource.url || null,
      contactInfo: resource.contactInfo || null,
      address: resource.address || null,
      timestamp: new Date(),
    };
    this.callResources.set(id, callResource);
    return callResource;
  }

  async getCallResources(callId: string): Promise<CallResource[]> {
    return Array.from(this.callResources.values())
      .filter(resource => resource.callId === callId)
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  async getUserCallResources(userId: string): Promise<{ call: Call; resources: CallResource[] }[]> {
    const userCalls = Array.from(this.calls.values())
      .filter(call => call.userId === userId)
      .sort((a, b) => b.startTime.getTime() - a.startTime.getTime());

    return userCalls.map(call => ({
      call,
      resources: Array.from(this.callResources.values())
        .filter(resource => resource.callId === call.id)
        .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
    }));
  }

  // Call task updates methods
  async addCallTaskUpdate(update: InsertCallTaskUpdate): Promise<CallTaskUpdate> {
    const id = randomUUID();
    const taskUpdate: CallTaskUpdate = {
      id,
      callId: update.callId,
      playbookId: update.playbookId,
      stepId: update.stepId,
      actionIndex: update.actionIndex,
      completedAt: new Date(),
    };
    this.callTaskUpdates.set(id, taskUpdate);
    return taskUpdate;
  }

  async getCallTaskUpdates(callId: string): Promise<CallTaskUpdate[]> {
    return Array.from(this.callTaskUpdates.values())
      .filter(update => update.callId === callId)
      .sort((a, b) => a.completedAt.getTime() - b.completedAt.getTime());
  }

  // Reminder management methods
  async createReminder(reminder: InsertReminder): Promise<Reminder> {
    const id = randomUUID();
    const newReminder: Reminder = {
      id,
      userId: reminder.userId,
      title: reminder.title,
      description: reminder.description || null,
      dueDate: new Date(reminder.dueDate),
      reminderType: reminder.reminderType || "custom",
      status: reminder.status || "active",
      playbookId: reminder.playbookId || null,
      stepId: reminder.stepId || null,
      priority: reminder.priority || "medium",
      notificationSent: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.reminders.set(id, newReminder);
    return newReminder;
  }

  async getUserReminders(userId: string, status?: string): Promise<Reminder[]> {
    return Array.from(this.reminders.values())
      .filter(reminder => 
        reminder.userId === userId && 
        (!status || reminder.status === status)
      )
      .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  }

  async getReminder(id: string): Promise<Reminder | undefined> {
    return this.reminders.get(id);
  }

  async updateReminder(id: string, updates: Partial<InsertReminder>): Promise<Reminder> {
    const existing = this.reminders.get(id);
    if (!existing) {
      throw new Error("Reminder not found");
    }
    
    const updated: Reminder = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    this.reminders.set(id, updated);
    return updated;
  }

  async deleteReminder(id: string): Promise<void> {
    this.reminders.delete(id);
  }

  async getDueReminders(userId: string): Promise<Reminder[]> {
    const now = new Date();
    return Array.from(this.reminders.values())
      .filter(reminder => 
        reminder.userId === userId &&
        reminder.status === "active" &&
        reminder.dueDate <= now
      )
      .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  }

  async markNotificationSent(id: string): Promise<void> {
    const reminder = this.reminders.get(id);
    if (reminder) {
      reminder.notificationSent = true;
      reminder.updatedAt = new Date();
      this.reminders.set(id, reminder);
    }
  }

  // Survey methods
  async createUserSurvey(survey: InsertUserSurvey): Promise<UserSurvey> {
    const id = randomUUID();
    const newSurvey: UserSurvey = {
      id,
      userId: survey.userId,
      surveyType: survey.surveyType,
      responses: survey.responses,
      completedAt: new Date(),
      updatedAt: new Date(),
    };
    this.userSurveys.set(id, newSurvey);
    return newSurvey;
  }

  async getUserSurvey(userId: string, surveyType: string): Promise<UserSurvey | undefined> {
    return Array.from(this.userSurveys.values())
      .find(survey => survey.userId === userId && survey.surveyType === surveyType);
  }

  async updateUserSurvey(id: string, responses: any): Promise<UserSurvey> {
    const existing = this.userSurveys.get(id);
    if (!existing) {
      throw new Error("Survey not found");
    }
    
    const updated: UserSurvey = {
      ...existing,
      responses,
      updatedAt: new Date(),
    };
    this.userSurveys.set(id, updated);
    return updated;
  }

  async getUserSurveys(userId: string): Promise<UserSurvey[]> {
    return Array.from(this.userSurveys.values())
      .filter(survey => survey.userId === userId)
      .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime());
  }

  // Local Resources
  async getLocalResources(filters?: { category?: string; city?: string; zipCode?: string; searchTerm?: string }): Promise<LocalResource[]> {
    let resources = Array.from(this.localResources.values());
    
    if (filters?.category) {
      resources = resources.filter(r => r.category === filters.category);
    }
    if (filters?.city) {
      resources = resources.filter(r => r.city.toLowerCase().includes(filters.city!.toLowerCase()));
    }
    if (filters?.zipCode) {
      resources = resources.filter(r => r.zipCode === filters.zipCode);
    }
    if (filters?.searchTerm) {
      const term = filters.searchTerm.toLowerCase();
      resources = resources.filter(r => 
        r.name.toLowerCase().includes(term) || 
        r.description?.toLowerCase().includes(term) ||
        r.services?.some(s => s.toLowerCase().includes(term))
      );
    }
    
    return resources.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  }

  async getLocalResource(id: string): Promise<LocalResource | undefined> {
    return this.localResources.get(id);
  }

  async createLocalResource(resource: InsertLocalResource): Promise<LocalResource> {
    const id = randomUUID();
    const newResource: LocalResource = {
      id,
      ...resource,
      description: resource.description ?? null,
      isVerified: false,
      rating: 0,
      lastUpdated: new Date(),
      createdAt: new Date(),
    };
    this.localResources.set(id, newResource);
    return newResource;
  }

  async updateLocalResource(id: string, updates: Partial<InsertLocalResource>): Promise<LocalResource> {
    const existing = this.localResources.get(id);
    if (!existing) {
      throw new Error("Resource not found");
    }
    
    const updated: LocalResource = {
      ...existing,
      ...updates,
      lastUpdated: new Date(),
    };
    this.localResources.set(id, updated);
    return updated;
  }

  async deleteLocalResource(id: string): Promise<void> {
    this.localResources.delete(id);
  }

  async searchLocalResources(query: string, location?: { city?: string; zipCode?: string }): Promise<LocalResource[]> {
    return this.getLocalResources({
      searchTerm: query,
      city: location?.city,
      zipCode: location?.zipCode,
    });
  }

  // Resource Reviews
  async createResourceReview(review: InsertResourceReview): Promise<ResourceReview> {
    const id = randomUUID();
    const newReview: ResourceReview = {
      id,
      ...review,
      review: review.review ?? null,
      isVerified: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.resourceReviews.set(id, newReview);
    return newReview;
  }

  async getResourceReviews(resourceId: string): Promise<ResourceReview[]> {
    return Array.from(this.resourceReviews.values())
      .filter(review => review.resourceId === resourceId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getUserResourceReviews(userId: string): Promise<ResourceReview[]> {
    return Array.from(this.resourceReviews.values())
      .filter(review => review.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async updateResourceReview(id: string, updates: Partial<InsertResourceReview>): Promise<ResourceReview> {
    const existing = this.resourceReviews.get(id);
    if (!existing) {
      throw new Error("Review not found");
    }
    
    const updated: ResourceReview = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    this.resourceReviews.set(id, updated);
    return updated;
  }

  async deleteResourceReview(id: string): Promise<void> {
    this.resourceReviews.delete(id);
  }

  // User Resource Saves
  async saveUserResource(save: InsertUserResourceSave): Promise<UserResourceSave> {
    const id = randomUUID();
    const newSave: UserResourceSave = {
      id,
      ...save,
      notes: save.notes ?? null,
      createdAt: new Date(),
    };
    this.userResourceSaves.set(id, newSave);
    return newSave;
  }

  async getUserResourceSaves(userId: string): Promise<UserResourceSave[]> {
    return Array.from(this.userResourceSaves.values())
      .filter(save => save.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async removeUserResourceSave(userId: string, resourceId: string): Promise<void> {
    const save = Array.from(this.userResourceSaves.entries())
      .find(([_, save]) => save.userId === userId && save.resourceId === resourceId);
    if (save) {
      this.userResourceSaves.delete(save[0]);
    }
  }

  async isResourceSaved(userId: string, resourceId: string): Promise<boolean> {
    return Array.from(this.userResourceSaves.values())
      .some(save => save.userId === userId && save.resourceId === resourceId);
  }

  private initializeSampleResources() {
    // Sample housing resources
    const resources = [
      {
        id: "housing-1",
        name: "Community Housing Solutions",
        description: "Transitional housing program for individuals re-entering society",
        category: "housing",
        subcategory: "transitional_housing",
        address: "123 Hope Street",
        city: "Springfield",
        state: "IL",
        zipCode: "62701",
        phoneNumber: "(217) 555-0123",
        website: "https://communityhousing.org",
        email: "intake@communityhousing.org",
        hours: "Mon-Fri 9AM-5PM",
        eligibilityRequirements: "Must have completed incarceration, income requirements apply",
        services: ["Transitional Housing", "Case Management", "Job Placement Support"],
        languages: ["English", "Spanish"],
        accessibility: "Wheelchair accessible, ADA compliant",
        coordinates: { lat: 39.7817, lng: -89.6501 },
        isVerified: true,
        rating: 45,
        lastUpdated: new Date(),
        createdAt: new Date(),
      },
      {
        id: "healthcare-1",
        name: "Mercy Health Clinic",
        description: "Free healthcare services for low-income individuals",
        category: "healthcare",
        subcategory: "primary_care",
        address: "456 Wellness Ave",
        city: "Springfield",
        state: "IL",
        zipCode: "62702",
        phoneNumber: "(217) 555-0456",
        website: "https://mercyhealth.org",
        email: "appointments@mercyhealth.org",
        hours: "Mon-Fri 8AM-6PM, Sat 9AM-2PM",
        eligibilityRequirements: "Income below 200% of federal poverty level",
        services: ["Primary Care", "Mental Health", "Dental Services", "Prescription Assistance"],
        languages: ["English", "Spanish", "Arabic"],
        accessibility: "Full accessibility, interpreters available",
        coordinates: { lat: 39.7890, lng: -89.6445 },
        isVerified: true,
        rating: 42,
        lastUpdated: new Date(),
        createdAt: new Date(),
      },
      {
        id: "employment-1",
        name: "Second Chance Employment Center",
        description: "Job training and placement services for formerly incarcerated individuals",
        category: "employment",
        subcategory: "job_training",
        address: "789 Opportunity Blvd",
        city: "Springfield",
        state: "IL",
        zipCode: "62703",
        phoneNumber: "(217) 555-0789",
        website: "https://secondchancejobs.org",
        email: "info@secondchancejobs.org",
        hours: "Mon-Thu 8AM-7PM, Fri 8AM-5PM",
        eligibilityRequirements: "Open to all formerly incarcerated individuals",
        services: ["Resume Building", "Interview Prep", "Job Placement", "Skills Training"],
        languages: ["English"],
        accessibility: "Wheelchair accessible",
        coordinates: { lat: 39.7756, lng: -89.6598 },
        isVerified: true,
        rating: 48,
        lastUpdated: new Date(),
        createdAt: new Date(),
      },
      {
        id: "legal-1",
        name: "Legal Aid Society",
        description: "Free legal assistance for reentry-related issues",
        category: "legal",
        subcategory: "reentry_legal",
        address: "321 Justice Way",
        city: "Springfield",
        state: "IL",
        zipCode: "62704",
        phoneNumber: "(217) 555-0321",
        website: "https://legalaid-springfield.org",
        email: "help@legalaid-springfield.org",
        hours: "Mon-Wed 9AM-4PM, Thu 9AM-7PM, Fri 9AM-3PM",
        eligibilityRequirements: "Income eligibility required, priority for reentry cases",
        services: ["Record Expungement", "Housing Rights", "Employment Rights", "Family Law"],
        languages: ["English", "Spanish"],
        accessibility: "ADA compliant, sign language interpreters available",
        coordinates: { lat: 39.7912, lng: -89.6512 },
        isVerified: true,
        rating: 46,
        lastUpdated: new Date(),
        createdAt: new Date(),
      },
      {
        id: "benefits-1",
        name: "Benefits Navigation Center",
        description: "Help applying for SNAP, Medicaid, and other assistance programs",
        category: "benefits",
        subcategory: "government_assistance",
        address: "654 Support St",
        city: "Springfield",
        state: "IL",
        zipCode: "62705",
        phoneNumber: "(217) 555-0654",
        website: "https://benefitshelp.gov",
        email: "navigator@benefitshelp.gov",
        hours: "Mon-Fri 8AM-5PM",
        eligibilityRequirements: "Varies by program",
        services: ["SNAP Application", "Medicaid Enrollment", "TANF", "Housing Vouchers"],
        languages: ["English", "Spanish", "French"],
        accessibility: "Fully accessible",
        coordinates: { lat: 39.7845, lng: -89.6423 },
        isVerified: true,
        rating: 44,
        lastUpdated: new Date(),
        createdAt: new Date(),
      }
    ];

    resources.forEach(resource => {
      this.localResources.set(resource.id, resource as LocalResource);
    });
  }
}

export const storage = new MemStorage();
