# Reentry Navigator

## Overview

Reentry Navigator is a full-stack web application designed to help individuals transition back into society after incarceration. The platform provides structured guidance through "playbooks" that break down complex reentry tasks into manageable steps, covering essential areas like obtaining identification documents, securing benefits, finding housing, and employment assistance. 

Key features include:
- **AI Chat Assistant**: Contextual support using OpenAI GPT-4o for guidance and encouragement
- **Contextual Survey System**: Individual demographic questions asked naturally within chat conversations based on detected topics (benefits, housing, employment, veteran services) instead of modal surveys - implemented August 7, 2025
- **Voice Call System**: Real-time voice calls with AI agents through VAPI integration, including automatic resource tracking and task completion
- **Advanced AI Workflows**: Langflow integration for sophisticated AI processing and personalized resource recommendations
- **AI-Powered Document Analysis**: Extract demographic data and activity history from uploaded documents using OpenAI vision capabilities
- **Image Management System**: Secure cloud storage with upload, preview, and analysis capabilities for documents and images
- **Progress Tracking**: Comprehensive tracking of user progress through playbook steps with visual indicators
- **Resource Management**: Dynamic resource discovery during voice calls with SMS summaries for easy access
- **SMS Integration**: Post-call summaries with conversation highlights and discussed resources

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Components**: Radix UI primitives with shadcn/ui component library for consistent, accessible design
- **Styling**: Tailwind CSS with custom design tokens following a neutral color scheme
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation for type-safe form handling

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API endpoints for CRUD operations on users, playbooks, progress tracking, and chat messages
- **Development Server**: Custom Vite integration for hot module replacement in development
- **Error Handling**: Centralized error middleware with structured error responses
- **Logging**: Custom request logging with duration tracking for API endpoints

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Migrations**: Drizzle Kit for schema migrations and database management
- **Connection**: Neon Database serverless PostgreSQL for cloud hosting
- **In-Memory Storage**: Fallback memory storage implementation for development/testing
- **Schema Design**: Structured tables for users, playbooks, user progress tracking, and chat message history

### Authentication and Authorization
- **Session Management**: Express sessions with PostgreSQL session store
- **User Model**: Simple username/password authentication with user profile data
- **Default User**: Demo mode with a default user for immediate access
- **Security**: Password hashing and session-based authentication

### External Service Integrations
- **AI Assistant**: OpenAI GPT-4o integration for contextual chat support and document analysis
- **AI Vision Analysis**: OpenAI GPT-4o vision capabilities for extracting demographic data and activity history from uploaded documents
- **Voice AI**: VAPI integration for real-time voice calls with AI agents
- **AI Workflows**: Langflow integration for complex AI processing and resource recommendations
- **Object Storage**: Replit Cloud Storage integration for secure image and document storage with presigned URL uploads
- **SMS Services**: Twilio integration for post-call summaries and notifications
- **Environment Configuration**: Environment variables for API keys and database connections
- **Development Tools**: Replit-specific plugins for development environment integration

### Key Design Patterns
- **Separation of Concerns**: Clear separation between client, server, and shared code
- **Type Safety**: End-to-end TypeScript with shared schema definitions
- **Component Composition**: Modular UI components with consistent design patterns
- **Progressive Enhancement**: Mobile-first responsive design with desktop enhancements
- **Optimistic Updates**: Client-side state updates with server synchronization
- **Error Boundaries**: Graceful error handling with user-friendly error states

## External Dependencies

### Database and Storage
- **@neondatabase/serverless**: Serverless PostgreSQL database connection
- **drizzle-orm**: Type-safe ORM for database operations
- **drizzle-zod**: Schema validation integration
- **connect-pg-simple**: PostgreSQL session store for Express

### AI and Chat Features
- **OpenAI**: GPT-4o integration for AI-powered chat assistance
- **Custom chat system**: Real-time messaging with contextual awareness

### UI and Design System
- **@radix-ui/***: Comprehensive set of accessible UI primitives
- **@tanstack/react-query**: Server state management and caching
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Component variant management
- **lucide-react**: Modern icon library

### Development and Build Tools
- **vite**: Fast build tool and development server
- **@vitejs/plugin-react**: React support for Vite
- **tsx**: TypeScript execution for development
- **esbuild**: Fast bundling for production builds
- **@replit/vite-plugin-***: Replit-specific development enhancements