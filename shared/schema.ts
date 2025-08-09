import { sql } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, integer, boolean, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  daysProgress: integer("days_progress").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const playbooks = pgTable("playbooks", {
  id: varchar("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  category: text("category").notNull(),
  steps: jsonb("steps").notNull(),
});

export const userProgress = pgTable("user_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  playbookId: varchar("playbook_id").notNull(),
  completedSteps: jsonb("completed_steps").notNull().default('[]'),
  progressPercentage: integer("progress_percentage").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  playbookId: varchar("playbook_id"),
  message: text("message").notNull(),
  isUser: boolean("is_user").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const calls = pgTable("calls", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  playbookId: varchar("playbook_id").notNull(),
  phoneNumber: text("phone_number"),
  status: text("status").notNull().default("active"), // 'active', 'completed'
  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time"),
  summary: text("summary"),
  transcript: text("transcript"),
});

export const callResources = pgTable("call_resources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  callId: varchar("call_id").notNull(),
  resourceType: text("resource_type").notNull(), // 'document', 'contact', 'location', 'website', 'benefit'
  title: text("title").notNull(),
  description: text("description"),
  url: text("url"),
  contactInfo: text("contact_info"),
  address: text("address"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const callTaskUpdates = pgTable("call_task_updates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  callId: varchar("call_id").notNull(),
  playbookId: varchar("playbook_id").notNull(),
  stepId: text("step_id").notNull(),
  actionIndex: integer("action_index").notNull(),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
});

export const reminders = pgTable("reminders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  dueDate: timestamp("due_date").notNull(),
  reminderType: text("reminder_type").notNull().default("custom"), // 'step', 'appointment', 'deadline', 'custom'
  status: text("status").notNull().default("active"), // 'active', 'completed', 'dismissed'
  playbookId: varchar("playbook_id"), // optional - linked to specific playbook
  stepId: integer("step_id"), // optional - linked to specific step
  priority: text("priority").notNull().default("medium"), // 'low', 'medium', 'high'
  notificationSent: boolean("notification_sent").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const userSurveys = pgTable("user_surveys", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  surveyType: text("survey_type").notNull(), // 'demographics', 'supervision', 'preferences'
  responses: jsonb("responses").notNull(), // Flexible JSON structure for survey responses
  completedAt: timestamp("completed_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const localResources = pgTable("local_resources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").notNull(), // 'housing', 'healthcare', 'employment', 'benefits', 'legal', 'transportation', 'food', 'education', 'mental_health', 'substance_abuse'
  subcategory: text("subcategory"), // 'emergency_shelter', 'transitional_housing', 'primary_care', 'dental', etc.
  address: text("address").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  zipCode: text("zip_code").notNull(),
  phoneNumber: text("phone_number"),
  website: text("website"),
  email: text("email"),
  hours: text("hours"), // Operating hours
  eligibilityRequirements: text("eligibility_requirements"),
  services: text("services").array(), // Array of specific services offered
  languages: text("languages").array(), // Languages supported
  accessibility: text("accessibility"), // Accessibility features
  coordinates: jsonb("coordinates"), // {lat: number, lng: number}
  isVerified: boolean("is_verified").notNull().default(false),
  rating: integer("rating").default(0), // Average rating (1-5 scale * 10 for precision)
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const resourceReviews = pgTable("resource_reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  resourceId: varchar("resource_id").notNull(),
  userId: varchar("user_id").notNull(),
  rating: integer("rating").notNull(), // 1-5 stars
  review: text("review"),
  isAnonymous: boolean("is_anonymous").notNull().default(true),
  isVerified: boolean("is_verified").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const userResourceSaves = pgTable("user_resource_saves", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  resourceId: varchar("resource_id").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  name: true,
});

export const insertUserProgressSchema = createInsertSchema(userProgress).pick({
  userId: true,
  playbookId: true,
  completedSteps: true,
  progressPercentage: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).pick({
  userId: true,
  playbookId: true,
  message: true,
  isUser: true,
});

export const insertCallSchema = createInsertSchema(calls).pick({
  userId: true,
  playbookId: true,
  phoneNumber: true,
});

export const insertCallResourceSchema = createInsertSchema(callResources).pick({
  callId: true,
  resourceType: true,
  title: true,
  description: true,
  url: true,
  contactInfo: true,
  address: true,
});

export const insertCallTaskUpdateSchema = createInsertSchema(callTaskUpdates).pick({
  callId: true,
  playbookId: true,
  stepId: true,
  actionIndex: true,
});

export const insertReminderSchema = createInsertSchema(reminders).pick({
  userId: true,
  title: true,
  description: true,
  dueDate: true,
  reminderType: true,
  status: true,
  playbookId: true,
  stepId: true,
  priority: true,
}).partial({
  description: true,
  playbookId: true,
  stepId: true,
  status: true,
});

export const insertUserSurveySchema = createInsertSchema(userSurveys).pick({
  userId: true,
  surveyType: true,
  responses: true,
});

export const insertLocalResourceSchema = createInsertSchema(localResources).omit({
  id: true,
  isVerified: true,
  rating: true,
  lastUpdated: true,
  createdAt: true,
});

export const insertResourceReviewSchema = createInsertSchema(resourceReviews).omit({
  id: true,
  isVerified: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserResourceSaveSchema = createInsertSchema(userResourceSaves).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Playbook = typeof playbooks.$inferSelect;
export type UserProgress = typeof userProgress.$inferSelect;
export type InsertUserProgress = z.infer<typeof insertUserProgressSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type Call = typeof calls.$inferSelect;
export type InsertCall = z.infer<typeof insertCallSchema>;
export type CallResource = typeof callResources.$inferSelect;
export type InsertCallResource = z.infer<typeof insertCallResourceSchema>;
export type CallTaskUpdate = typeof callTaskUpdates.$inferSelect;
export type InsertCallTaskUpdate = z.infer<typeof insertCallTaskUpdateSchema>;
export type Reminder = typeof reminders.$inferSelect;
export type InsertReminder = z.infer<typeof insertReminderSchema>;
export type UserSurvey = typeof userSurveys.$inferSelect;
export type InsertUserSurvey = z.infer<typeof insertUserSurveySchema>;
export type LocalResource = typeof localResources.$inferSelect;
export type InsertLocalResource = z.infer<typeof insertLocalResourceSchema>;
export type ResourceReview = typeof resourceReviews.$inferSelect;
export type InsertResourceReview = z.infer<typeof insertResourceReviewSchema>;
export type UserResourceSave = typeof userResourceSaves.$inferSelect;
export type InsertUserResourceSave = z.infer<typeof insertUserResourceSaveSchema>;

export interface PlaybookStep {
  id: number;
  title: string;
  description: string;
  completed?: boolean;
  inProgress?: boolean;
}

// Survey response interfaces
export interface SurveyQuestion {
  id: string;
  type: 'single' | 'multiple' | 'text';
  question: string;
  options: string[];
  required?: boolean;
}

export interface SurveyResponse {
  questionId: string;
  answer: string | string[];
}

export interface DemographicsSurvey {
  raceEthnicity: string[];
  age?: string;
  gender?: string;
  education?: string;
}

export interface SupervisionSurvey {
  supervisionLevel: string;
  probationOfficer?: string;
  reportingFrequency?: string;
  restrictions?: string[];
}
