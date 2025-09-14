# Overview

DAGForge is a blockchain-based gamified prediction market and task completion platform built for the BlockDAG ecosystem. The application combines prediction markets, task-based earning systems, and Web3 integration to create an engaging platform where users can participate in predictions, complete tasks, earn rewards, and build reputation through a comprehensive gamification system. The platform features real-time updates, achievement tracking, leaderboards, and admin tools for content management.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client utilizes a modern React-based architecture with TypeScript for type safety and enhanced developer experience. The frontend is built using Vite as the build tool and bundler, providing fast development cycles and optimized production builds.

**Component Structure**: The UI is constructed using shadcn/ui components built on top of Radix UI primitives, providing accessible and customizable interface elements. The component architecture follows a modular approach with dedicated components for prediction markets, task directories, leaderboards, achievements, rewards, and admin panels.

**State Management**: The application uses TanStack Query (React Query) for server state management, providing caching, synchronization, and background updates. Local state is managed through React hooks and context providers.

**Styling System**: Tailwind CSS is used for styling with a custom design system that includes CSS variables for theming, supporting both light and dark modes. The styling follows the shadcn/ui design principles with a focus on accessibility and consistency.

**Web3 Integration**: Custom hooks and managers handle Web3 interactions, including wallet connections, blockchain transactions, and MetaMask integration through ethers.js.

## Backend Architecture
The server follows a Node.js/Express architecture with TypeScript, implementing RESTful API patterns and WebSocket communication for real-time features.

**API Design**: Route-based organization with centralized middleware for authentication, logging, and error handling. The API supports CRUD operations for all major entities including users, prediction markets, tasks, and achievements.

**Authentication System**: JWT-based authentication with bcrypt password hashing for security. The system supports role-based access control with different permission levels (basic, premium, validator, admin).

**Real-time Communication**: WebSocket integration provides live updates for prediction market changes, task completions, achievement unlocks, and leaderboard updates. The WebSocket system supports room-based broadcasting for efficient message distribution.

**Gamification Engine**: A comprehensive gamification manager handles achievement checking, task progress tracking, user streak management, and XP calculations. The system supports event-driven achievement unlocking and automated reward distribution.

## Data Storage Solutions
The application uses PostgreSQL as the primary database with Drizzle ORM providing type-safe database operations and migrations.

**Database Schema**: Comprehensive relational model including users, prediction markets, predictions, tasks, achievements, rewards, and their relationships. The schema supports complex queries for leaderboards, user statistics, and gamification tracking.

**Connection Management**: Utilizes Neon Database for serverless PostgreSQL hosting, providing automatic scaling and connection pooling. The database configuration supports both development and production environments.

**Migration System**: Drizzle Kit handles database migrations and schema changes, ensuring consistent deployments and database versioning.

## Authentication and Authorization
Multi-layered security approach combining traditional web authentication with blockchain wallet verification.

**JWT Implementation**: Stateless session management with secure token generation and validation. Tokens include user roles and permissions for efficient authorization checks.

**Password Security**: Industry-standard bcrypt hashing with appropriate salt rounds for secure password storage.

**Wallet Integration**: MetaMask wallet connection for blockchain identity verification, supporting the BlockDAG network with automatic network switching capabilities.

**Role-based Access**: Granular permission system supporting different user roles with specific capabilities for content management and platform administration.

# External Dependencies

## Blockchain and Web3
- **Ethers.js**: Primary library for blockchain interactions and smart contract communication
- **MetaMask Integration**: Wallet connection and transaction signing through browser extension
- **Neon Database**: Serverless PostgreSQL hosting for scalable data storage

## Payment Processing
- **Stripe Integration**: Payment processing for premium features and fiat-to-crypto on-ramps
- **Stripe React Components**: Pre-built UI components for secure payment collection

## UI and Design System
- **Radix UI**: Accessible component primitives for complex UI interactions
- **shadcn/ui**: Pre-built component library following modern design principles
- **Tailwind CSS**: Utility-first CSS framework for responsive design
- **Lucide React**: Icon library for consistent visual elements

## Development and Build Tools
- **Vite**: Fast build tool and development server with HMR support
- **TypeScript**: Type safety across the entire application stack
- **Drizzle ORM**: Type-safe database operations and schema management
- **TanStack Query**: Server state management and caching
- **Wouter**: Lightweight client-side routing

## Real-time and Communication
- **WebSocket (ws)**: Native WebSocket implementation for real-time features
- **React Hook Form**: Form state management and validation
- **Zod**: Schema validation for type-safe data handling