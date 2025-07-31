# The Dance School Company - Exam Management - Replit.md

## Overview

The Dance School Company - Exam Management is a professional dance qualification booking and timetable management system branded for The Dance School Company (TDSC). The application is built as a full-stack web application using React for the frontend, Express.js for the backend, and PostgreSQL with Drizzle ORM for data management. The system allows dance schools to manage students, qualifications, venues, and create comprehensive examination timetables with drag-and-drop functionality.

## User Preferences

Preferred communication style: Simple, everyday language.
Currency: GBP (British Pounds) - UK-based system.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and building
- **UI Framework**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js for REST API
- **Authentication**: Replit Auth with OpenID Connect integration
- **Session Management**: Express sessions with PostgreSQL storage
- **Build Tool**: ESBuild for production bundling

### Database Architecture
- **Database**: PostgreSQL (configured via Neon serverless)
- **ORM**: Drizzle ORM with Drizzle Kit for migrations
- **Schema**: Centralized schema definition in `shared/schema.ts`

## Key Components

### Authentication System
- **Provider**: Replit Auth integration with OIDC
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **User Management**: User profiles with role-based access (school_admin, dance_board)
- **Authorization**: Route-level protection with isAuthenticated middleware

### Core Entities
- **Schools**: Dance school management with owner relationships
- **Students**: Student profiles with qualification tracking
- **Qualifications**: Dance exam levels and genres (Ballet, Tap, Modern, etc.)
- **Venues**: Examination locations with capacity management
- **Timetables**: Examination schedules with time slot management
- **Time Slots**: Individual exam periods with student assignments

### User Interface Components
- **Navigation**: Responsive navigation with mobile support
- **Dashboard**: Overview of timetables, students, and venues
- **Timetable Builder**: Drag-and-drop interface for scheduling
- **CRUD Operations**: Forms for managing all entities
- **Responsive Design**: Mobile-first approach with Tailwind CSS

## Data Flow

### Request Flow
1. Client makes authenticated requests to `/api/*` endpoints
2. Express middleware validates authentication and sessions
3. Route handlers process requests using Drizzle ORM
4. Responses are returned as JSON with appropriate error handling

### State Management
1. TanStack Query manages server state and caching
2. React Hook Form handles client-side form state
3. Optimistic updates provide immediate user feedback
4. Query invalidation ensures data consistency

### Drag and Drop
1. Custom drag-and-drop implementation without external libraries
2. Students can be dragged from the unassigned list to exam slots
3. Visual feedback during drag operations
4. Automatic slot capacity validation

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: PostgreSQL database connection
- **drizzle-orm**: Type-safe ORM with PostgreSQL support
- **@tanstack/react-query**: Server state management
- **@radix-ui/***: Headless UI components
- **react-hook-form**: Form state management
- **zod**: Runtime type validation
- **tailwindcss**: Utility-first CSS framework

### Authentication
- **openid-client**: OIDC authentication implementation
- **passport**: Authentication middleware
- **express-session**: Session management
- **connect-pg-simple**: PostgreSQL session store

### Development Tools
- **vite**: Frontend build tool and dev server
- **typescript**: Type safety across the application
- **drizzle-kit**: Database migrations and introspection

## Deployment Strategy

### Development
- **Hot Reload**: Vite dev server with HMR for frontend
- **API Development**: tsx for running TypeScript server directly
- **Database**: Drizzle Kit for schema synchronization

### Production Build
- **Frontend**: Vite builds static assets to `dist/public`
- **Backend**: ESBuild bundles server code to `dist/index.js`
- **Database**: Migrations applied via `drizzle-kit push`
- **Static Serving**: Express serves built frontend assets

### Environment Configuration

#### Required Variables
- **DATABASE_URL**: PostgreSQL connection string (required)

#### Optional Variables
- **SESSION_SECRET**: Session encryption key (auto-generated if not provided)
- **REPL_ID**: Replit environment identifier (only required for Replit deployments)
- **REPLIT_DOMAINS**: Comma-separated list of domains (only required if REPL_ID is set)
- **ISSUER_URL**: OIDC provider URL (defaults to https://replit.com/oidc)
- **PORT**: Server port (defaults to 5000)

#### Deployment Compatibility
- **Non-Replit Deployments**: Application gracefully handles missing REPL_ID and REPLIT_DOMAINS by disabling Replit authentication features
- **Authentication Fallback**: When Replit auth is unavailable, the system skips OIDC configuration and auth routes
- **Production Ready**: Environment validation only requires DATABASE_URL, making deployment flexible across different platforms

### File Structure
```
├── client/          # React frontend application
├── server/          # Express backend application
├── shared/          # Shared TypeScript definitions and schemas
├── migrations/      # Database migration files
└── dist/           # Production build output
```

The application follows a monorepo structure with clear separation between client and server code, while sharing common types and schemas through the `shared` directory. This architecture provides type safety across the full stack while maintaining clear boundaries between concerns.

## Recent Progress

### July 28, 2025 - Core System Complete
- **All CRUD Operations Working**: Venues, students, and timetables can be created, read, updated, and deleted successfully
- **Form Submission Fixed**: Resolved critical validation issues by properly handling backend-managed fields (schoolId, createdById)
- **Database Integration**: PostgreSQL fully integrated with all operations functional
- **School Onboarding**: New users automatically get school creation flow
- **Timetable Builder**: Drag-and-drop functionality operational with slot creation and student assignments
- **User Workflow**: Complete venue → student → timetable → scheduling workflow operational
- **Authentication**: Replit Auth working with proper role-based access control

### Key Technical Fixes
- Fixed client-side form schemas to exclude backend-managed fields
- Resolved date field validation for optional student data
- Implemented proper error handling and user feedback
- All API endpoints responding correctly with proper data flow
- **Enhanced Multi-Slot Assignment**: Students can now be assigned to multiple timetable slots, allowing for comprehensive examination scheduling across different qualifications
- **Fee Management System**: Comprehensive fee system with qualification-level pricing, automatic calculation, and system admin management interface
- **Real-time Fee Calculation**: Timetable slots automatically calculate fees as students are added/removed with live totals displayed
- **Multi-Day Examination Support**: Timetables now support examinations spanning multiple days (1-7 days), with day-specific slot management and filtering
- **Simplified Exam Slot Creation**: Users only select qualification; start time, duration, and max students automatically populated from qualification settings
- **Updated Timetable Status Workflow**: New status progression: Draft → Submitted → Approved → Examiner Assigned → Assessed → Completed
- **Payment Status Management**: Integrated payment tracking with Due/Overdue/Paid statuses, automatic calculation based on school payment terms
- **System Admin Timetable Oversight**: Comprehensive filtering by status, schools, and dates with edit access to all school timetables
- **School-Specific Payment Terms**: Configurable payment terms per school (days before exam date), managed by system administrators
- **Timetable Preview and PDF Generation**: Professional preview pages with download capability for examination schedules
- **Qualification Management System**: Renamed from Fee Management with enhanced filtering and sorting capabilities
- **Advanced Table Sorting**: Click-to-sort functionality on all qualification fields with visual sort indicators
- **Comprehensive Search and Filters**: Text search and genre filtering for efficient qualification management
- **System-Wide Student IDs**: Unique student identifiers in format XX99999 (AA00001, AA00002, etc.) allocated across entire system, not per school
- **Table-Based Student Management**: Students page converted from card layout to structured table with ID, name, contact, birth date, qualifications columns
- **Mandatory Date of Birth**: Student creation requires date of birth; email and phone are optional fields
- **Student Transfer System**: Complete inter-school transfer functionality with unique 8-character codes, status tracking (Pending/Approved/Rejected), and admin approval workflow
- **Transfer Code Lookup**: Integrated lookup interface allowing schools to search and approve/reject transfer requests with optional notes
- **Transfer Status Management**: Rejected transfers maintain student as inactive at current school, approved transfers complete the transfer process
- **Transfer History Display**: Student preview pages now show complete transfer history with transfer codes, dates, schools involved, status, and response notes
- **Smart Transfer Status Display**: Only pending transfers show in student lists; approved/rejected transfers are cleared from the main view but preserved in history
- **System Administrator Transfer Monitoring**: Comprehensive dashboard for system admins to monitor all student transfer activity across all schools with filtering by status
- **Transfer Reason Tracking**: All transfer requests now include and display the reason for transfer in admin monitoring, student history, and transfer lookup
- **Student Reordering within Exam Slots**: Fixed drag-and-drop reordering functionality for students within individual exam slots using enhanced data transfer protocols and proper event isolation
- **Dual Drag-and-Drop Support**: Exam slots now support both adding new students from unassigned lists and reordering existing students within slots without interference
- **Complete Payment Management System**: Comprehensive payment tracking system with multiple payments per timetable, automatic balance calculations, payment history, and payment method tracking
- **Payment Balance Calculations**: Real-time balance calculations showing total fees, total paid, and outstanding balance with automatic updates when payments are added or removed
- **Payment Recording Interface**: Full payment management interface with form validation, payment method selection, reference tracking, and notes functionality
- **Bank Transfer Payment System**: Enhanced bank transfer workflow with 18-character reference auto-generation, administrator approval requirement, and automatic status tracking
- **Simplified Payment Methods**: System only supports Bank Transfer and Card Payment methods, removing cheque, cash, and other options

### July 29, 2025 - Deployment Compatibility Fix
- **Fixed Deployment Error**: Resolved deployment failure caused by required REPL_ID environment variable in non-Replit environments
- **Made REPL_ID Optional**: Updated environment validation to only require DATABASE_URL, making REPL_ID and REPLIT_DOMAINS optional
- **Authentication Fallback**: Enhanced authentication system to gracefully handle missing Replit auth credentials by skipping OIDC setup
- **Production Ready**: Application now deploys successfully on any platform with just a DATABASE_URL, maintaining full functionality
- **Environment Flexibility**: System automatically detects deployment context and adapts authentication behavior accordingly
- **Payment Security**: Schools cannot delete payments once recorded; only system administrators can confirm/reject bank transfers

### July 29, 2025 - Database Connection and Reliability Fixes
- **Database Migration**: Successfully migrated from disabled Neon database to fresh PostgreSQL instance
- **Schema Circular Reference Fix**: Resolved circular reference issues between users and schools tables
- **Enhanced Database Validation**: Improved database connection validation with Neon-specific error handling
- **Database Schema Sync**: All tables successfully created and validated in new database
- **Server Stability**: Application now starts reliably with proper database connectivity
- **Enhanced Error Messages**: Better error diagnostics for database connection issues
- **Production Ready**: Application successfully running and accessible

### July 29, 2025 - Complete Stripe Integration for Card Payments
- **Stripe API Integration**: Fully integrated Stripe payment processing with both secret and public keys configured
- **Dual Payment Methods**: Implemented separate workflows for bank transfers (manual approval) and card payments (instant processing)
- **Payment Intent Creation**: Added backend routes for creating Stripe payment intents with proper error handling
- **Stripe Elements UI**: Integrated Stripe Elements components for secure card input and payment processing
- **Payment Confirmation Flow**: Complete payment confirmation workflow with database record creation upon successful payment
- **Responsive Payment Interface**: Fixed layout issues with responsive design for payment buttons and forms
- **Real-time Balance Updates**: Automatic balance recalculation and query invalidation after successful payments
- **Error Handling**: Comprehensive error handling for payment failures with user-friendly messages
- **Security**: Proper authentication checks and payment verification through Stripe API
- **GBP Currency Support**: Full support for British Pounds with proper formatting and calculation

### July 29, 2025 - Student Assignment and Duration System Fixes
- **Fixed Student Assignment Limit**: Corrected validation to use qualification.maxStudents instead of slot.maxStudents, allowing proper assignment of students up to qualification limits
- **Enhanced Drag and Drop Interface**: Improved drop zone responsiveness across entire slot area, not just specific spots
- **Fixed Missing Import Error**: Resolved `inArray` import from drizzle-orm that was causing slot assignment creation failures
- **Corrected Breakpoint Logic**: Fixed duration calculation to use "≤ breakpoint" for base duration and "> breakpoint" for max duration (e.g., 1-3 students = base, 4+ students = max)
- **Updated Documentation**: Enhanced UI text and help descriptions to accurately reflect the corrected breakpoint behavior
- **System Stability**: All student assignment and duration calculation features now working correctly with proper validation

### July 29, 2025 - Configurable Break and Lunch Duration System
- **System Settings Infrastructure**: Added complete system settings table and API routes for configurable application defaults
- **Configurable Break/Lunch Durations**: System administrators can now set default durations for break (30 min) and lunch (60 min) slots
- **Dynamic Default Loading**: Add Slot Modal now fetches current default durations from system settings instead of using hardcoded values
- **System Settings Page**: Created dedicated admin interface for managing break and lunch default durations with validation and real-time updates
- **API Integration**: Added public endpoint for fetching default durations and admin-only endpoints for managing system settings
- **Database Schema**: Created system_settings table with key-value storage for configurable system defaults
- **User Interface**: Added System Settings navigation item to admin menu with proper role-based access control

### July 29, 2025 - Dynamic Break/Lunch Duration Display and Multi-Role System
- **Dynamic Duration Display**: Break and lunch draggable elements now show actual duration from system settings (e.g., "Break (20 min)" instead of hardcoded "Break (Drag to slot)")
- **Real-time Duration Updates**: Timetable builder automatically reflects changes when system administrators modify default durations
- **Complete Multi-Role Database Schema**: Implemented userRoles junction table supporting multiple roles per user (e.g., school admin + examiner)
- **Multi-Role API Infrastructure**: Added comprehensive user role management endpoints for adding/removing roles and querying users by role
- **Enhanced User Authentication**: Auth endpoint now returns user's additional roles alongside primary role for complete permission checking
- **User Role Management Interface**: Transformed examiner management page into comprehensive user role management system with role assignment/removal
- **Role-Based Statistics**: Interface displays real-time statistics for total users, examiners, school admins, and dance board members
- **Multi-Role Support**: Users can now hold multiple roles simultaneously (e.g., school administrator who is also qualified as an examiner)
- **Role Protection**: Primary roles cannot be removed through the interface, only additional roles can be managed by system administrators

### July 29, 2025 - Examiner System Restructure and Simplified Dashboard
- **User-Based Examiner System**: Completely restructured examiner assignments to use user IDs directly instead of separate examiner records
- **Database Migration**: Successfully migrated existing timetable assignments from examiner table to user-based system with case-insensitive email matching
- **Simplified Examiner Dashboard**: Removed financial information (fees, payments, earnings) from examiner view to focus on examination details only
- **Dedicated Examiner Timetable View**: Created specialized timetable view for examiners without payment/financial data, showing only examination schedule and student details
- **Enhanced Navigation**: Examiner dashboard now links to dedicated examiner timetable view instead of general preview page
- **API Endpoint Security**: Added role-based access control ensuring only assigned examiners can view their specific timetables
- **Cleaner Interface**: Removed payment status, earnings columns, and financial overview cards from examiner interface
- **Focused Functionality**: Examiner interface now concentrates on core examination duties without financial distractions
- **Examiner Reassignment System**: Administrators can now reassign examiners to different timetables through dedicated "Reassign" button and dialog
- **Marking Button Interface**: Added marking buttons to examiner timetable view for future marking functionality implementation
- **Enhanced Error Handling**: Improved null safety checks in examiner timetable view to prevent crashes from incomplete data
- **Unified Timetable Preview**: Removed financial information from timetable preview for examiners, allowing them to use the same preview page as schools
- **Dynamic Navigation**: Preview page navigation adapts based on user role - examiners go back to examiner dashboard, schools to timetables page
- **Role-Based Data Loading**: Financial data queries are disabled for examiners to improve performance and maintain clean interface separation

### July 30, 2025 - Inline Qualification Entry System
- **Inline Table Entry Row**: Added fast qualification entry directly in the table without opening dialog modal
- **Streamlined Form Interface**: Click-to-activate inline form with compact input fields and dropdown selectors
- **Real-time Validation**: Immediate validation feedback with clear error messages for missing required fields
- **Auto-reset After Creation**: Automatic form reset and hide functionality after successful qualification creation
- **Enhanced User Experience**: Toggle between "add entry" prompt and full inline form for faster data entry workflow
- **Persistent Inline Entry**: Modified inline form to remain open after saving for faster multiple entry workflow
- **Auto-Focus Management**: Automatically sets focus back to level field after successful save for immediate next entry
- **Collapsible Role-Based Navigation**: Reorganized navigation menu into three collapsible groups: School Options, System Admin, and Examiner Options
- **Dynamic Menu Visibility**: Each navigation group only shows to users with appropriate roles, with collapsible headers for better organization
- **Enhanced Navigation UX**: Added chevron indicators and smooth expand/collapse functionality for better user experience

### July 30, 2025 - Comprehensive API Parameter Order Resolution
- **System-Wide API Fix**: Systematically corrected API parameter order from (method, url, data) to (url, method, data) across entire codebase
- **Complete Coverage**: Fixed 30+ API calls in components, pages, and modules including exam slots, payments, timetables, students, venues, and qualifications
- **Enhanced Error Handling**: Resolved fetch errors that were treating URL parameters as HTTP methods in default-durations and other endpoints
- **Application Stability**: All CRUD operations now working correctly with proper API communication throughout the system
- **Debugging Methodology**: Used systematic grep searching to identify and fix all instances comprehensively rather than piecemeal fixes

### July 31, 2025 - Independent Markscheme Architecture Implementation
- **Markscheme Database Restructure**: Completely separated markschemes from qualifications to create independent markscheme entities that can be shared across multiple qualifications
- **One-to-Many Relationship**: Implemented 1-to-many relationship where multiple qualifications can reference the same markscheme via markschemeId foreign key
- **Schema Migration**: Updated qualifications table to include markschemeId reference field, moved grade boundaries from qualifications to markschemes
- **Enhanced Storage Layer**: Updated all markscheme-related storage functions to support the new independent structure with proper qualification-to-markscheme lookup
- **Modern Markscheme Management Interface**: Created comprehensive admin interface for creating independent markschemes, adding sections, and assigning them to qualifications
- **API Route Updates**: Added new routes for markscheme management including GET /api/admin/markschemes, POST markschemes, and PUT qualification markscheme assignments
- **Database Constraints**: Implemented proper foreign key relationships and unique constraints for the new markscheme structure
- **Complete Qualification Form Integration**: All qualification management forms (create dialog, inline table entry, and edit dialog) now include markscheme selection functionality
- **Examiner Marking System Compatibility**: Verified examiner marking interface correctly retrieves markschemes through qualification-to-markscheme references