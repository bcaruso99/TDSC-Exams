# The Dance School Company - Exam Management - Replit.md

## Overview

The Dance School Company - Exam Management is a professional dance qualification booking and timetable management system. It enables dance schools to manage students, qualifications, venues, and create comprehensive examination timetables with drag-and-drop functionality. The system also includes features for fee management, payment processing (including Stripe integration), student transfer, and a flexible marksheet architecture. The business vision is to provide a comprehensive solution for dance exam administration, enhancing efficiency and accuracy for dance schools.

## User Preferences

Preferred communication style: Simple, everyday language.
Currency: GBP (British Pounds) - UK-based system.

## System Architecture

### UI/UX Decisions
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **UI Framework**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and a mobile-first approach
- **Routing**: Wouter for lightweight client-side routing
- **Dashboard**: Overview of timetables, students, and venues
- **Timetable Builder**: Drag-and-drop interface for scheduling with visual feedback and automatic slot capacity validation. Supports multi-day examinations and student reordering within slots.
- **CRUD Operations**: Forms for managing all entities with real-time validation.
- **Navigation**: Responsive navigation with role-based collapsible groups (School Options, System Admin, Examiner Options).

### Technical Implementations
- **Frontend**: React with TypeScript, TanStack Query for server state management, React Hook Form with Zod validation for forms.
- **Backend**: Node.js with TypeScript and Express.js for REST API. ESBuild for production bundling.
- **Authentication**: Replit Auth with OpenID Connect integration, Express sessions with PostgreSQL storage. Supports user roles (school_admin, dance_board) and multi-role assignments.
- **Database**: PostgreSQL with Drizzle ORM and Drizzle Kit for migrations. Centralized schema definition in `shared/schema.ts`.
- **Core Entities**: Schools, Students (with unique system-wide IDs and transfer functionality), Qualifications, Venues, Timetables (with status workflow and payment tracking), and Time Slots.
- **Data Flow**: Authenticated client requests processed by Express middleware using Drizzle ORM. TanStack Query manages server state, and React Hook Form handles client-side form state. Optimistic updates provide immediate user feedback.
- **Markscheme Architecture**: Independent markscheme entities separate from qualifications, allowing multiple qualifications to reference the same markscheme. Includes an admin interface for markscheme management.
- **Grade Boundary System**: Qualification-specific grade boundaries stored in separate table, allowing each qualification to have its own grading criteria independent of markschemes. Grade calculation during finalization uses qualification boundaries rather than markscheme boundaries.
- **System Settings**: Configurable defaults for break and lunch durations, managed by system administrators.

### Feature Specifications
- **Authentication**: Replit Auth with OIDC, PostgreSQL-backed sessions, role-based access control.
- **Student Management**: Student profiles, qualification tracking, inter-school transfer system with approval workflow.
- **Timetable Management**: Drag-and-drop timetable creation, time slot management, student assignment, fee calculation, payment status tracking, and PDF generation. Supports multi-day exams.
- **Payment System**: Comprehensive payment tracking, balance calculations, payment recording interface, bank transfer (manual approval) and Stripe (instant processing) integration.
- **Qualification Management**: Enhanced filtering, sorting, and inline entry for qualifications. Integrated grade boundary management within qualification edit dialog.
- **Examiner System**: User-based examiner assignments, dedicated examiner timetable view without financial information, and examiner reassignment.

## External Dependencies

- **@neondatabase/serverless**: PostgreSQL database connection.
- **drizzle-orm**: Type-safe ORM for PostgreSQL.
- **@tanstack/react-query**: Server state management.
- **@radix-ui/***: Headless UI components.
- **react-hook-form**: Form state management.
- **zod**: Runtime type validation.
- **tailwindcss**: Utility-first CSS framework.
- **openid-client**: OIDC authentication implementation.
- **passport**: Authentication middleware.
- **express-session**: Session management.
- **connect-pg-simple**: PostgreSQL session store.
- **stripe**: Payment processing API.
- **vite**: Frontend build tool and dev server.
- **typescript**: Language for type safety.
- **drizzle-kit**: Database migrations and introspection.