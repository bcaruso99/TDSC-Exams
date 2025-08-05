import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertSchoolSchema,
  insertVenueSchema,
  insertQualificationSchema,
  insertStudentSchema,
  insertStudentQualificationSchema,
  insertTimetableSchema,
  insertTimeSlotSchema,
  insertSlotAssignmentSchema,
  insertExaminerSchema,
  insertStudentTransferSchema,
  insertPaymentSchema,
  insertQualificationLevelSchema,
  insertQualificationGenreSchema,
  insertQualificationAssessmentTypeSchema,
  insertBankDetailsSchema,
  insertUserRoleSchema,
  insertMarkschemeSchema,
  insertMarkschemeSectionSchema,
  insertGradeBoundarySchema,
  insertStudentMarkSchema,
  insertStudentResultSchema,
  insertQualificationGradeBoundarySchema,
} from "@shared/schema";
import { z } from "zod";
import Stripe from "stripe";

// Initialize Stripe
if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-06-30.basil",
});

export async function registerRoutes(app: Express): Promise<Server> {
  try {
    // Auth middleware setup with error handling
    console.log("Setting up authentication middleware...");
    await setupAuth(app);
    console.log("Authentication middleware setup completed successfully");
  } catch (error: any) {
    console.error("Failed to setup authentication:", error.message);
    throw new Error(`Authentication setup failed: ${error.message}`);
  }

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Get user's additional roles
      const userRoles = await storage.getUserRoles(userId);
      const roles = userRoles.map(ur => ur.role);
      
      // Get user's school if they're a school admin
      let school = null;
      if (user.role === "school_admin" || roles.includes("school_admin")) {
        school = await storage.getSchoolByOwnerId(userId);
      }
      
      res.json({ ...user, roles, school });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User role management routes
  app.get('/api/users/:userId/roles', isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user.claims.sub;
      const currentUser = await storage.getUser(currentUserId);
      
      // Only system admins can view user roles
      if (currentUser?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system admins can view user roles" });
      }
      
      const userRoles = await storage.getUserRoles(req.params.userId);
      res.json(userRoles);
    } catch (error) {
      console.error("Error fetching user roles:", error);
      res.status(500).json({ message: "Failed to fetch user roles" });
    }
  });

  app.post('/api/users/:userId/roles', isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user.claims.sub;
      const currentUser = await storage.getUser(currentUserId);
      
      // Only system admins can assign roles
      if (currentUser?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system admins can assign roles" });
      }
      
      const roleData = insertUserRoleSchema.parse({
        userId: req.params.userId,
        role: req.body.role,
        assignedBy: currentUserId,
      });
      
      const userRole = await storage.addUserRole(roleData);
      res.json(userRole);
    } catch (error) {
      console.error("Error adding user role:", error);
      res.status(400).json({ message: "Failed to add user role" });
    }
  });

  app.delete('/api/users/:userId/roles/:role', isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user.claims.sub;
      const currentUser = await storage.getUser(currentUserId);
      
      // Only system admins can remove roles
      if (currentUser?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system admins can remove roles" });
      }
      
      await storage.removeUserRole(req.params.userId, req.params.role);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing user role:", error);
      res.status(500).json({ message: "Failed to remove user role" });
    }
  });

  // Get all examiners (users with examiner role)
  app.get('/api/users/examiners', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      const examiners = await storage.getUsersWithRole("examiner");
      res.json(examiners);
    } catch (error) {
      console.error("Error fetching examiners:", error);
      res.status(500).json({ message: "Failed to fetch examiners" });
    }
  });

  // Get examiner rates (system admin only)
  app.get('/api/examiner-rates', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      const examiners = await storage.getExaminerRates();
      res.json(examiners);
    } catch (error) {
      console.error("Error fetching examiner rates:", error);
      res.status(500).json({ message: "Failed to fetch examiner rates" });
    }
  });

  // Update examiner rate (system admin only)
  app.patch('/api/examiner-rates/:examinerId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      const { examinerId } = req.params;
      const { dailyRate, phone, specializations } = req.body;
      
      // Validate that the user has examiner role
      const examinerUser = await storage.getUser(examinerId);
      if (!examinerUser) {
        return res.status(404).json({ message: "Examiner not found" });
      }
      
      const userRoles = await storage.getUserRoles(examinerId);
      const allRoles = [examinerUser.role, ...userRoles.map(ur => ur.role)];
      
      if (!allRoles.includes("examiner")) {
        return res.status(400).json({ message: "User does not have examiner role" });
      }
      
      const updatedExaminer = await storage.updateExaminerRate(
        examinerId, 
        dailyRate, 
        phone, 
        specializations
      );
      
      res.json(updatedExaminer);
    } catch (error) {
      console.error("Error updating examiner rate:", error);
      res.status(500).json({ message: "Failed to update examiner rate" });
    }
  });

  // Get current user's examiner profile (examiner role only)
  app.get('/api/my-examiner-profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Check if user has examiner role
      const userRoles = await storage.getUserRoles(userId);
      const allRoles = [user.role, ...userRoles.map(ur => ur.role)];
      
      if (!allRoles.includes("examiner")) {
        return res.status(403).json({ message: "User does not have examiner role" });
      }
      
      // Return examiner-specific fields only
      res.json({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        dailyRate: user.dailyRate,
        specializations: user.specializations,
      });
    } catch (error) {
      console.error("Error fetching examiner profile:", error);
      res.status(500).json({ message: "Failed to fetch examiner profile" });
    }
  });

  // Examiner dashboard routes
  app.get('/api/examiner/timetables', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      // Check if user has examiner role
      const userRoles = await storage.getUserRoles(userId);
      const allRoles = [user?.role, ...userRoles.map(ur => ur.role)];
      
      if (!allRoles.includes("examiner")) {
        return res.status(403).json({ message: "Only examiners can access this endpoint" });
      }
      
      const timetables = await storage.getTimetablesForExaminer(userId);
      res.json(timetables);
    } catch (error) {
      console.error("Error fetching examiner timetables:", error);
      res.status(500).json({ message: "Failed to fetch examiner timetables" });
    }
  });

  // School routes
  app.post('/api/schools', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const schoolData = insertSchoolSchema.parse({ ...req.body, ownerId: userId });
      const school = await storage.createSchool(schoolData);
      res.json(school);
    } catch (error) {
      console.error("Error creating school:", error);
      res.status(400).json({ message: "Failed to create school" });
    }
  });

  app.get('/api/schools', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role === "system_admin") {
        const schools = await storage.getAllSchools();
        res.json(schools);
      } else {
        const school = await storage.getSchoolByOwnerId(userId);
        res.json(school ? [school] : []);
      }
    } catch (error) {
      console.error("Error fetching schools:", error);
      res.status(500).json({ message: "Failed to fetch schools" });
    }
  });

  app.put('/api/schools/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system admins can edit school information" });
      }

      const schoolData = z.object({
        name: z.string().min(1),
        email: z.string().email(),
        phone: z.string().optional(),
        address: z.string().optional(),
        paymentTermsDays: z.number().min(1).max(365),
      }).parse(req.body);

      const school = await storage.updateSchool(req.params.id, schoolData);
      res.json(school);
    } catch (error) {
      console.error("Error updating school:", error);
      res.status(400).json({ message: "Failed to update school" });
    }
  });

  // Admin user management routes
  app.get('/api/admin/users', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system admins can manage users" });
      }

      const users = await storage.getAllUsersWithSchools();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.put('/api/admin/users/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system admins can manage users" });
      }

      const userData = z.object({
        role: z.enum(["school_admin", "dance_board", "system_admin"]),
        schoolId: z.string().optional(),
        isActive: z.boolean(),
      }).parse(req.body);

      const updatedUser = await storage.updateUserAdmin(req.params.id, userData);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(400).json({ message: "Failed to update user" });
    }
  });

  app.put('/api/admin/users/:id/password', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system admins can change user passwords" });
      }

      const { newPassword } = z.object({
        newPassword: z.string().min(8),
      }).parse(req.body);

      await storage.changeUserPassword(req.params.id, newPassword);
      res.json({ success: true });
    } catch (error) {
      console.error("Error changing password:", error);
      res.status(400).json({ message: "Failed to change password" });
    }
  });

  // Timetable preview and PDF routes
  app.get('/api/timetables/:id/preview', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      const timetable = await storage.getTimetableWithDetails(req.params.id);
      if (!timetable) {
        return res.status(404).json({ message: "Timetable not found" });
      }

      // Check authorization
      if (user?.role !== "system_admin" && timetable.school.ownerId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(timetable);
    } catch (error) {
      console.error("Error fetching timetable preview:", error);
      res.status(500).json({ message: "Failed to fetch timetable preview" });
    }
  });

  app.get('/api/timetables/:id/pdf', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      const timetable = await storage.getTimetableWithDetails(req.params.id);
      if (!timetable) {
        return res.status(404).json({ message: "Timetable not found" });
      }

      // Check authorization
      if (user?.role !== "system_admin" && timetable.school.ownerId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const pdfBuffer = await storage.generateTimetablePDF(timetable);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${timetable.name.replace(/\s+/g, '_')}_Timetable.pdf"`);
      res.send(pdfBuffer);
    } catch (error) {
      console.error("Error generating PDF:", error);
      res.status(500).json({ message: "Failed to generate PDF" });
    }
  });

  // Venue routes
  app.get('/api/venues', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });
      
      const school = await storage.getSchoolByOwnerId(userId);
      if (!school) return res.json([]); // Return empty array if no school yet
      
      const venues = await storage.getVenuesBySchoolId(school.id);
      res.json(venues);
    } catch (error) {
      console.error("Error fetching venues:", error);
      res.status(500).json({ message: "Failed to fetch venues" });
    }
  });

  app.post('/api/venues', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const school = await storage.getSchoolByOwnerId(userId);
      if (!school) return res.status(404).json({ message: "School not found" });
      
      const venueData = insertVenueSchema.parse({ ...req.body, schoolId: school.id });
      const venue = await storage.createVenue(venueData);
      res.json(venue);
    } catch (error) {
      console.error("Error creating venue:", error);
      res.status(400).json({ message: "Failed to create venue" });
    }
  });

  app.put('/api/venues/:id', isAuthenticated, async (req: any, res) => {
    try {
      const venueData = insertVenueSchema.partial().parse(req.body);
      const venue = await storage.updateVenue(req.params.id, venueData);
      res.json(venue);
    } catch (error) {
      console.error("Error updating venue:", error);
      res.status(400).json({ message: "Failed to update venue" });
    }
  });

  app.delete('/api/venues/:id', isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteVenue(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting venue:", error);
      res.status(500).json({ message: "Failed to delete venue" });
    }
  });

  // Qualification routes
  app.get('/api/qualifications', isAuthenticated, async (req, res) => {
    try {
      const qualifications = await storage.getAllQualifications();
      res.json(qualifications);
    } catch (error) {
      console.error("Error fetching qualifications:", error);
      res.status(500).json({ message: "Failed to fetch qualifications" });
    }
  });

  app.post('/api/qualifications', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== "dance_board" && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only dance board members and system admins can create qualifications" });
      }
      
      const qualificationData = insertQualificationSchema.parse(req.body);
      const qualification = await storage.createQualification(qualificationData);
      res.json(qualification);
    } catch (error) {
      console.error("Error creating qualification:", error);
      res.status(400).json({ message: "Failed to create qualification" });
    }
  });

  app.put('/api/qualifications/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== "dance_board" && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only dance board members and system admins can update qualifications" });
      }
      
      const qualificationData = insertQualificationSchema.partial().parse(req.body);
      const qualification = await storage.updateQualification(req.params.id, qualificationData);
      res.json(qualification);
    } catch (error) {
      console.error("Error updating qualification:", error);
      res.status(400).json({ message: "Failed to update qualification" });
    }
  });

  // Update qualification markscheme assignment
  app.put('/api/qualifications/:id/markscheme', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can assign markschemes" });
      }

      const { id } = req.params;
      const { markschemeId } = req.body;
      
      const qualification = await storage.updateQualification(id, { markschemeId });
      res.json(qualification);
    } catch (error) {
      console.error("Error updating qualification markscheme:", error);
      res.status(500).json({ message: "Failed to update qualification markscheme" });
    }
  });

  // Qualification grade boundary routes
  app.get('/api/qualifications/:id/grade-boundaries', isAuthenticated, async (req: any, res) => {
    try {
      const boundaries = await storage.getQualificationGradeBoundaries(req.params.id);
      res.json(boundaries);
    } catch (error) {
      console.error("Error fetching qualification grade boundaries:", error);
      res.status(500).json({ message: "Failed to fetch grade boundaries" });
    }
  });

  app.post('/api/qualifications/:id/grade-boundaries', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== "dance_board" && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only dance board members and system admins can manage grade boundaries" });
      }
      
      const boundaryData = insertQualificationGradeBoundarySchema.parse({
        ...req.body,
        qualificationId: req.params.id
      });
      const boundary = await storage.createQualificationGradeBoundary(boundaryData);
      res.json(boundary);
    } catch (error) {
      console.error("Error creating qualification grade boundary:", error);
      res.status(400).json({ message: "Failed to create grade boundary" });
    }
  });

  app.put('/api/qualification-grade-boundaries/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== "dance_board" && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only dance board members and system admins can manage grade boundaries" });
      }
      
      const boundaryData = insertQualificationGradeBoundarySchema.partial().parse(req.body);
      const boundary = await storage.updateQualificationGradeBoundary(req.params.id, boundaryData);
      res.json(boundary);
    } catch (error) {
      console.error("Error updating qualification grade boundary:", error);
      res.status(400).json({ message: "Failed to update grade boundary" });
    }
  });

  app.delete('/api/qualification-grade-boundaries/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== "dance_board" && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only dance board members and system admins can manage grade boundaries" });
      }
      
      await storage.deleteQualificationGradeBoundary(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting qualification grade boundary:", error);
      res.status(500).json({ message: "Failed to delete grade boundary" });
    }
  });

  // Student routes
  app.get('/api/students', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const school = await storage.getSchoolByOwnerId(userId);
      if (!school) return res.json([]); // Return empty array if no school yet
      
      // For student management page, include inactive students
      const students = await storage.getStudentsBySchoolId(school.id, true);
      res.json(students);
    } catch (error) {
      console.error("Error fetching students:", error);
      res.status(500).json({ message: "Failed to fetch students" });
    }
  });

  // Student results for schools (only verified results)
  app.get('/api/students/:studentId/results', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      // Only schools and system admins can access student results
      if (user?.role !== "school_admin" && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only schools and admins can access student results" });
      }
      
      // For schools, ensure they can only access their own students
      let school = null;
      if (user?.role === "school_admin") {
        school = await storage.getSchoolByOwnerId(userId);
        if (!school) return res.status(404).json({ message: "School not found" });
      }
      
      const studentData = await storage.getStudentWithTimetableResults(req.params.studentId, school);
      if (!studentData) {
        return res.status(404).json({ message: "Student not found" });
      }
      
      res.json(studentData);
    } catch (error) {
      console.error("Error fetching student results:", error);
      res.status(500).json({ message: "Failed to fetch student results" });
    }
  });

  // Admin routes for system-wide student access
  app.get('/api/admin/students', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system administrators can access all students" });
      }
      
      const students = await storage.getAllStudentsWithDetails();
      res.json(students);
    } catch (error) {
      console.error("Error fetching all students:", error);
      res.status(500).json({ message: "Failed to fetch students" });
    }
  });

  app.get('/api/admin/schools', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system administrators can access all schools" });
      }
      
      const schools = await storage.getAllSchools();
      res.json(schools);
    } catch (error) {
      console.error("Error fetching all schools:", error);
      res.status(500).json({ message: "Failed to fetch schools" });
    }
  });

  // Check for duplicate student before creating
  app.post('/api/students/check-duplicate', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const school = await storage.getSchoolByOwnerId(userId);
      if (!school) return res.status(404).json({ message: "School not found" });
      
      const { firstName, lastName, dateOfBirth } = req.body;
      
      if (!firstName || !lastName || !dateOfBirth) {
        return res.status(400).json({ message: "First name, last name, and date of birth are required" });
      }
      
      const existingStudent = await storage.checkDuplicateStudent(firstName, lastName, dateOfBirth, school.id);
      
      if (existingStudent) {
        res.json({
          isDuplicate: true,
          existingStudent: {
            id: existingStudent.id,
            studentId: existingStudent.studentId,
            firstName: existingStudent.firstName,
            lastName: existingStudent.lastName,
            dateOfBirth: existingStudent.dateOfBirth,
            email: existingStudent.email,
            isActive: existingStudent.isActive
          }
        });
      } else {
        res.json({ isDuplicate: false });
      }
    } catch (error) {
      console.error("Error checking duplicate student:", error);
      res.status(500).json({ message: "Failed to check for duplicate student" });
    }
  });

  app.post('/api/students', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const school = await storage.getSchoolByOwnerId(userId);
      if (!school) return res.status(404).json({ message: "School not found" });
      
      // Handle empty date strings
      const processedBody = { ...req.body };
      if (processedBody.dateOfBirth === '') {
        processedBody.dateOfBirth = null;
      }
      
      const studentData = insertStudentSchema.parse({
        ...processedBody,
        schoolId: school.id,
      });

      // Check for duplicates unless explicitly confirmed
      if (!req.body.confirmDuplicate && studentData.dateOfBirth) {
        const existingStudent = await storage.checkDuplicateStudent(
          studentData.firstName, 
          studentData.lastName, 
          studentData.dateOfBirth, 
          school.id
        );
        
        if (existingStudent) {
          return res.status(409).json({ 
            message: "Duplicate student found",
            existingStudent: {
              id: existingStudent.id,
              studentId: existingStudent.studentId,
              firstName: existingStudent.firstName,
              lastName: existingStudent.lastName,
              dateOfBirth: existingStudent.dateOfBirth,
              email: existingStudent.email,
              isActive: existingStudent.isActive
            }
          });
        }
      }

      const student = await storage.createStudent(studentData);
      res.json(student);
    } catch (error) {
      console.error("Error creating student:", error);
      res.status(400).json({ message: "Failed to create student" });
    }
  });

  app.put('/api/students/:id', isAuthenticated, async (req: any, res) => {
    try {
      const studentData = insertStudentSchema.partial().parse(req.body);
      const student = await storage.updateStudent(req.params.id, studentData);
      res.json(student);
    } catch (error) {
      console.error("Error updating student:", error);
      res.status(400).json({ message: "Failed to update student" });
    }
  });

  app.delete('/api/students/:id', isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteStudent(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting student:", error);
      res.status(500).json({ message: "Failed to delete student" });
    }
  });

  app.patch('/api/students/:id/toggle-status', isAuthenticated, async (req: any, res) => {
    try {
      const { isActive } = req.body;
      const student = await storage.updateStudent(req.params.id, { isActive });
      res.json(student);
    } catch (error) {
      console.error("Error toggling student status:", error);
      res.status(500).json({ message: "Failed to toggle student status" });
    }
  });

  // Get student details with exam history
  app.get('/api/students/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const studentId = req.params.id;
      const student = await storage.getStudentWithExamHistory(studentId, userId);
      
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      
      res.json(student);
    } catch (error) {
      console.error("Error fetching student details:", error);
      res.status(500).json({ message: "Failed to fetch student details" });
    }
  });

  // Student qualification routes
  app.post('/api/students/:id/qualifications', isAuthenticated, async (req: any, res) => {
    try {
      const qualificationData = insertStudentQualificationSchema.parse({
        ...req.body,
        studentId: req.params.id,
      });
      const qualification = await storage.addStudentQualification(qualificationData);
      res.json(qualification);
    } catch (error) {
      console.error("Error adding student qualification:", error);
      res.status(400).json({ message: "Failed to add student qualification" });
    }
  });

  app.delete('/api/students/:studentId/qualifications/:qualificationId', isAuthenticated, async (req: any, res) => {
    try {
      await storage.removeStudentQualification(req.params.studentId, req.params.qualificationId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing student qualification:", error);
      res.status(500).json({ message: "Failed to remove student qualification" });
    }
  });

  // Examiner-specific timetable view (no financial info)
  app.get('/api/timetables/:id/examiner-view', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      // Check if user has examiner role
      const userRoles = await storage.getUserRoles(userId);
      const allRoles = [user?.role, ...userRoles.map(ur => ur.role)];
      
      if (!allRoles.includes("examiner")) {
        return res.status(403).json({ message: "Only examiners can access this endpoint" });
      }
      
      const timetable = await storage.getTimetableById(req.params.id);
      if (!timetable) {
        return res.status(404).json({ message: "Timetable not found" });
      }
      
      // Check if this examiner is assigned to this timetable
      // The timetable.examinerId should match the user's ID directly (new system)
      if (timetable.examinerId !== userId) {
        return res.status(403).json({ message: "You are not assigned to this timetable" });
      }
      
      res.json(timetable);
    } catch (error) {
      console.error("Error fetching examiner timetable view:", error);
      res.status(500).json({ message: "Failed to fetch timetable" });
    }
  });

  // Timetable routes
  app.get('/api/timetables', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      let timetables;
      if (user?.role === "dance_board") {
        timetables = await storage.getTimetablesPendingApproval();
      } else if (user?.role === "system_admin") {
        timetables = await storage.getAllTimetables();
      } else {
        const school = await storage.getSchoolByOwnerId(userId);
        if (!school) return res.json([]); // Return empty array if no school yet
        timetables = await storage.getTimetablesBySchoolId(school.id);
      }
      
      res.json(timetables);
    } catch (error) {
      console.error("Error fetching timetables:", error);
      res.status(500).json({ message: "Failed to fetch timetables" });
    }
  });

  app.get('/api/timetables/:id', isAuthenticated, async (req: any, res) => {
    try {
      const timetable = await storage.getTimetableById(req.params.id);
      if (!timetable) return res.status(404).json({ message: "Timetable not found" });
      
      const timeSlots = await storage.getTimeSlotsByTimetableId(req.params.id);
      res.json({ ...timetable, timeSlots });
    } catch (error) {
      console.error("Error fetching timetable:", error);
      res.status(500).json({ message: "Failed to fetch timetable" });
    }
  });

  app.post('/api/timetables', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const school = await storage.getSchoolByOwnerId(userId);
      if (!school) return res.status(404).json({ message: "School not found" });
      
      const timetableData = insertTimetableSchema.parse({
        ...req.body,
        schoolId: school.id,
        createdById: userId,
      });
      const timetable = await storage.createTimetable(timetableData);
      res.json(timetable);
    } catch (error) {
      console.error("Error creating timetable:", error);
      res.status(400).json({ message: "Failed to create timetable" });
    }
  });

  app.put('/api/timetables/:id', isAuthenticated, async (req: any, res) => {
    try {
      const timetableData = insertTimetableSchema.partial().parse(req.body);
      const timetable = await storage.updateTimetable(req.params.id, timetableData);
      res.json(timetable);
    } catch (error) {
      console.error("Error updating timetable:", error);
      res.status(400).json({ message: "Failed to update timetable" });
    }
  });

  app.delete('/api/timetables/:id', isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteTimetable(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting timetable:", error);
      res.status(500).json({ message: "Failed to delete timetable" });
    }
  });

  // Timetable status management routes
  app.post('/api/timetables/:id/approve', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (user?.role !== "dance_board" && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only dance board members and system admins can approve timetables" });
      }
      
      const timetable = await storage.approveTimetable(req.params.id, userId);
      res.json(timetable);
    } catch (error) {
      console.error("Error approving timetable:", error);
      res.status(500).json({ message: "Failed to approve timetable" });
    }
  });

  app.post('/api/timetables/:id/reject', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (user?.role !== "dance_board" && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only dance board members and system admins can reject timetables" });
      }
      
      const { rejectionReason } = z.object({ rejectionReason: z.string() }).parse(req.body);
      const timetable = await storage.rejectTimetable(req.params.id, rejectionReason);
      res.json(timetable);
    } catch (error) {
      console.error("Error rejecting timetable:", error);
      res.status(500).json({ message: "Failed to reject timetable" });
    }
  });

  app.patch('/api/timetables/:id/status', isAuthenticated, async (req: any, res) => {
    try {
      const { status } = z.object({ 
        status: z.enum(["draft", "submitted", "approved", "examiner_assigned", "assessed", "completed"]) 
      }).parse(req.body);
      
      const timetable = await storage.updateTimetableStatus(req.params.id, status === "submitted" ? "pending_approval" : status);
      res.json(timetable);
    } catch (error) {
      console.error("Error updating timetable status:", error);
      res.status(500).json({ message: "Failed to update timetable status" });
    }
  });

  app.patch('/api/timetables/:id/payment', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system admins can update payment status" });
      }

      const { paymentStatus } = z.object({ 
        paymentStatus: z.enum(["due", "overdue", "paid"]) 
      }).parse(req.body);
      
      const timetable = await storage.updatePaymentStatus(req.params.id, paymentStatus);
      res.json(timetable);
    } catch (error) {
      console.error("Error updating payment status:", error);
      res.status(500).json({ message: "Failed to update payment status" });
    }
  });

  // Time slot routes
  app.post('/api/timetables/:timetableId/slots', isAuthenticated, async (req: any, res) => {
    try {
      const timeSlotData = insertTimeSlotSchema.parse({
        ...req.body,
        timetableId: req.params.timetableId,
      });
      const timeSlot = await storage.createTimeSlot(timeSlotData);
      res.json(timeSlot);
    } catch (error) {
      console.error("Error creating time slot:", error);
      res.status(400).json({ message: "Failed to create time slot" });
    }
  });

  app.put('/api/slots/:id', isAuthenticated, async (req: any, res) => {
    try {
      const timeSlotData = insertTimeSlotSchema.partial().parse(req.body);
      const timeSlot = await storage.updateTimeSlot(req.params.id, timeSlotData);
      res.json(timeSlot);
    } catch (error) {
      console.error("Error updating time slot:", error);
      res.status(400).json({ message: "Failed to update time slot" });
    }
  });

  app.delete('/api/slots/:id', isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteTimeSlot(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting time slot:", error);
      res.status(500).json({ message: "Failed to delete time slot" });
    }
  });

  // Slot assignment routes
  app.post('/api/slots/:slotId/assignments', isAuthenticated, async (req: any, res) => {
    try {
      const assignmentData = insertSlotAssignmentSchema.parse({
        ...req.body,
        slotId: req.params.slotId,
      });
      const assignment = await storage.createSlotAssignment(assignmentData);
      res.json(assignment);
    } catch (error) {
      console.error("Error creating slot assignment:", error);
      if (error instanceof Error && error.message === "Student is already assigned to this slot") {
        res.status(409).json({ message: "Student is already assigned to this slot" });
      } else {
        res.status(400).json({ message: "Failed to create slot assignment" });
      }
    }
  });

  app.delete('/api/slots/:slotId/assignments/:studentId', isAuthenticated, async (req: any, res) => {
    try {
      await storage.removeSlotAssignment(req.params.slotId, req.params.studentId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing slot assignment:", error);
      res.status(500).json({ message: "Failed to remove slot assignment" });
    }
  });



  app.patch('/api/timetables/:id/reorder-slots', isAuthenticated, async (req: any, res) => {
    try {
      const { slotOrders } = z.object({
        slotOrders: z.array(z.object({
          slotId: z.string(),
          sortOrder: z.number(),
        })),
      }).parse(req.body);

      await storage.reorderTimetableSlots(req.params.id, slotOrders);
      res.json({ success: true });
    } catch (error) {
      console.error("Error reordering timetable slots:", error);
      res.status(500).json({ message: "Failed to reorder timetable slots" });
    }
  });

  // Reorder students within a slot  
  app.patch('/api/slots/:slotId/reorder', isAuthenticated, async (req: any, res) => {
    try {
      const { slotId } = req.params;
      const { studentSequences } = z.object({
        studentSequences: z.array(z.object({
          studentId: z.string(),
          sequenceOrder: z.number(),
        })),
      }).parse(req.body);
      
      await storage.reorderStudentsInSlot(slotId, studentSequences);
      res.json({ success: true });
    } catch (error) {
      console.error("Error reordering students in slot:", error);
      res.status(500).json({ message: "Failed to reorder students" });
    }
  });

  // Normalize sequence orders in a slot
  app.post('/api/slots/:slotId/normalize-sequence', isAuthenticated, async (req: any, res) => {
    try {
      await storage.normalizeSlotSequence(req.params.slotId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error normalizing slot sequence:", error);
      res.status(500).json({ message: "Failed to normalize sequence" });
    }
  });

  // Unassigned students route
  app.get('/api/timetables/:id/unassigned-students', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const school = await storage.getSchoolByOwnerId(userId);
      if (!school) return res.status(404).json({ message: "School not found" });
      
      const students = await storage.getUnassignedStudentsByTimetable(school.id, req.params.id);
      res.json(students);
    } catch (error) {
      console.error("Error fetching unassigned students:", error);
      res.status(500).json({ message: "Failed to fetch unassigned students" });
    }
  });

  // Examiner routes (system admin only)
  // Get all users with examiner role (for admin)
  app.get('/api/users/examiners', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      const examiners = await storage.getUsersWithRole('examiner');
      res.json(examiners);
    } catch (error) {
      console.error("Error fetching examiners:", error);
      res.status(500).json({ message: "Failed to fetch examiners" });
    }
  });
  
  app.get('/api/examiners', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      const examiners = await storage.getAllExaminers();
      res.json(examiners);
    } catch (error) {
      console.error("Error fetching examiners:", error);
      res.status(500).json({ message: "Failed to fetch examiners" });
    }
  });

  app.post('/api/examiners', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      console.log("Examiner creation - User ID:", userId, "User role:", user?.role);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Access denied. System admin role required." });
      }
      
      const examinerData = insertExaminerSchema.parse(req.body);
      const examiner = await storage.createExaminer(examinerData);
      res.json(examiner);
    } catch (error) {
      console.error("Error creating examiner:", error);
      if (error instanceof Error) {
        console.error("Error details:", error.message);
        console.error("Stack trace:", error.stack);
      }
      console.error("Request body:", req.body);
      res.status(400).json({ message: "Failed to create examiner", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  app.patch('/api/examiners/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      console.log("Examiner update - User ID:", userId, "User role:", user?.role);
      console.log("Examiner update - Request body:", req.body);
      console.log("Examiner update - Examiner ID:", req.params.id);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      let examinerData;
      try {
        examinerData = insertExaminerSchema.partial().parse(req.body);
        console.log("Examiner update - Parsed data:", examinerData);
      } catch (validationError) {
        console.error("Examiner update - Validation error:", validationError);
        if (validationError instanceof Error) {
          return res.status(400).json({ 
            message: "Validation failed", 
            error: validationError.message,
            details: validationError
          });
        }
        throw validationError;
      }
      
      const examiner = await storage.updateExaminer(req.params.id, examinerData);
      console.log("Examiner update - Success:", examiner);
      
      res.json(examiner);
    } catch (error) {
      console.error("Error updating examiner:", error);
      if (error instanceof Error) {
        console.error("Error details:", error.message);
        console.error("Stack trace:", error.stack);
      }
      res.status(400).json({ 
        message: "Failed to update examiner", 
        error: error instanceof Error ? error.message : "Unknown error" 
      });
    }
  });

  app.delete('/api/examiners/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      console.log("Examiner delete - User ID:", userId, "User role:", user?.role);
      console.log("Examiner delete - Examiner ID:", req.params.id);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      await storage.deleteExaminer(req.params.id);
      console.log("Examiner delete - Success");
      res.json({ message: "Examiner deleted successfully" });
    } catch (error) {
      console.error("Error deleting examiner:", error);
      if (error instanceof Error) {
        console.error("Delete error details:", error.message);
        console.error("Delete stack trace:", error.stack);
      }
      res.status(400).json({ 
        message: "Failed to delete examiner", 
        error: error instanceof Error ? error.message : "Unknown error" 
      });
    }
  });

  // Assign examiner to timetable
  app.post('/api/timetables/:id/assign-examiner', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      console.log("Examiner assignment - User ID:", userId, "User role:", user?.role);
      console.log("Examiner assignment - Request body:", req.body);
      console.log("Examiner assignment - Timetable ID:", req.params.id);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      const { examinerId } = req.body;
      const timetableId = req.params.id;
      
      if (!examinerId) {
        return res.status(400).json({ message: "Examiner ID is required" });
      }
      
      // Get timetable to find number of days
      const timetable = await storage.getTimetableById(timetableId);
      if (!timetable) {
        return res.status(404).json({ message: "Timetable not found" });
      }
      
      console.log("Examiner assignment - Timetable found:", timetable.name, "Days:", timetable.numberOfDays);
      
      const updatedTimetable = await storage.assignExaminerToTimetable(timetableId, examinerId, timetable.numberOfDays);
      console.log("Examiner assignment - Success:", updatedTimetable.name);
      
      res.json(updatedTimetable);
    } catch (error) {
      console.error("Error assigning examiner:", error);
      if (error instanceof Error) {
        console.error("Assignment error details:", error.message);
        console.error("Assignment stack trace:", error.stack);
      }
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Failed to assign examiner",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Get all timetables with details (system admin only)
  app.get('/api/admin/timetables', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      const timetables = await storage.getAllTimetablesWithDetails();
      res.json(timetables);
    } catch (error) {
      console.error("Error fetching admin timetables:", error);
      res.status(500).json({ message: "Failed to fetch timetables" });
    }
  });

  // Update timetable cashback settings (system admin only)
  app.patch('/api/timetables/:id/cashback', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }

      const { subjectToCashback, cashbackPercentage } = z.object({
        subjectToCashback: z.boolean(),
        cashbackPercentage: z.number().min(0).max(100),
      }).parse(req.body);

      const timetable = await storage.getTimetableById(req.params.id);
      if (!timetable) {
        return res.status(404).json({ message: "Timetable not found" });
      }

      // Calculate cashback amounts
      let cashbackAmount = 0;
      let balanceAfterCashback = timetable.totalFees;

      if (subjectToCashback && cashbackPercentage > 0) {
        cashbackAmount = Math.round((timetable.totalFees * cashbackPercentage) / 100);
        balanceAfterCashback = timetable.totalFees - cashbackAmount;
      }

      const updatedTimetable = await storage.updateTimetableCashback(req.params.id, {
        subjectToCashback,
        cashbackPercentage,
        cashbackAmount,
        balanceAfterCashback,
      });

      res.json(updatedTimetable);
    } catch (error) {
      console.error("Error updating timetable cashback:", error);
      res.status(500).json({ message: "Failed to update cashback settings" });
    }
  });

  // Admin Student Transfer monitoring route
  app.get('/api/admin/student-transfers', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      const transfers = await storage.getAllStudentTransfers();
      res.json(transfers);
    } catch (error) {
      console.error("Error fetching admin transfers:", error);
      res.status(500).json({ message: "Failed to fetch transfers" });
    }
  });

  // Student Transfer routes
  app.post('/api/student-transfers', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'school_admin' && user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      let school = null;
      if (user.role === 'school_admin') {
        school = await storage.getSchoolByOwnerId(userId);
        if (!school) {
          return res.status(404).json({ message: "School not found" });
        }
      } else if (user.role === 'system_admin') {
        // System admins need to specify the student's current school as the from school
        const student = await storage.getStudentById(req.body.studentId);
        if (!student) {
          return res.status(404).json({ message: "Student not found" });
        }
        school = await storage.getSchoolById(student.schoolId);
        if (!school) {
          return res.status(404).json({ message: "Student's school not found" });
        }
      }
      
      console.log('Transfer request body:', req.body);
      const transferData = insertStudentTransferSchema.parse({
        ...req.body,
        fromSchoolId: school!.id,
        requestDate: new Date(),
        status: 'pending',
      });
      console.log('Parsed transfer data:', transferData);
      
      const transfer = await storage.createStudentTransfer(transferData);
      res.json(transfer);
    } catch (error) {
      console.error("Error creating student transfer:", error);
      if (error instanceof Error && 'issues' in error) {
        console.error("Validation errors:", (error as any).issues);
        res.status(400).json({ message: "Validation failed", errors: (error as any).issues });
      } else if (error instanceof Error) {
        res.status(400).json({ message: "Failed to create student transfer", error: error.message });
      } else {
        res.status(400).json({ message: "Failed to create student transfer" });
      }
    }
  });

  app.get('/api/student-transfers/code/:code', isAuthenticated, async (req: any, res) => {
    try {
      const { code } = req.params;
      const transfer = await storage.getStudentTransferByCode(code);
      
      if (!transfer) {
        return res.status(404).json({ message: "Transfer not found" });
      }
      
      res.json(transfer);
    } catch (error) {
      console.error("Error fetching transfer by code:", error);
      res.status(500).json({ message: "Failed to fetch transfer" });
    }
  });

  app.post('/api/student-transfers/:id/approve', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'school_admin' && user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      const school = await storage.getSchoolByOwnerId(userId);
      if (!school) {
        return res.status(404).json({ message: "School not found" });
      }
      
      const transferId = req.params.id;
      const { approved, notes } = req.body;
      
      const transfer = await storage.processTransferApproval(
        transferId,
        school.id,
        userId,
        approved,
        notes
      );
      
      res.json(transfer);
    } catch (error) {
      console.error("Error processing transfer approval:", error);
      res.status(400).json({ message: "Failed to process transfer approval" });
    }
  });

  app.get('/api/admin/student-transfers', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      const transfers = await storage.getAllStudentTransfers();
      res.json(transfers);
    } catch (error) {
      console.error("Error fetching all transfers:", error);
      res.status(500).json({ message: "Failed to fetch transfers" });
    }
  });

  // Payment routes
  app.post('/api/timetables/:timetableId/payments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "school_admin" && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only school admins and system admins can create payments" });
      }

      const paymentData = insertPaymentSchema.parse({
        ...req.body,
        timetableId: req.params.timetableId,
        createdById: userId,
      });

      const payment = await storage.createPayment(paymentData);
      res.json(payment);
    } catch (error) {
      console.error("Error creating payment:", error);
      res.status(400).json({ message: "Failed to create payment" });
    }
  });

  app.get('/api/timetables/:timetableId/payments', isAuthenticated, async (req: any, res) => {
    try {
      const payments = await storage.getPaymentsByTimetableId(req.params.timetableId);
      res.json(payments);
    } catch (error) {
      console.error("Error fetching payments:", error);
      res.status(500).json({ message: "Failed to fetch payments" });
    }
  });

  app.get('/api/timetables/:timetableId/balance', isAuthenticated, async (req: any, res) => {
    try {
      const balance = await storage.getTimetableBalance(req.params.timetableId);
      res.json(balance);
    } catch (error) {
      console.error("Error fetching balance:", error);
      res.status(500).json({ message: "Failed to fetch balance" });
    }
  });

  app.delete('/api/payments/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "school_admin" && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only school admins and system admins can delete payments" });
      }

      await storage.deletePayment(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting payment:", error);
      res.status(500).json({ message: "Failed to delete payment" });
    }
  });

  app.post('/api/payments/:id/confirm', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system admins can confirm payments" });
      }

      const payment = await storage.confirmPayment(req.params.id, userId);
      res.json(payment);
    } catch (error) {
      console.error("Error confirming payment:", error);
      res.status(500).json({ message: "Failed to confirm payment" });
    }
  });

  app.post('/api/payments/:id/reject', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system admins can reject payments" });
      }

      const { notes } = req.body;
      const payment = await storage.rejectPayment(req.params.id, userId, notes);
      res.json(payment);
    } catch (error) {
      console.error("Error rejecting payment:", error);
      res.status(500).json({ message: "Failed to reject payment" });
    }
  });

  app.get('/api/admin/pending-payments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system admins can view pending payments" });
      }

      const payments = await storage.getPendingPayments();
      res.json(payments);
    } catch (error) {
      console.error("Error fetching pending payments:", error);
      res.status(500).json({ message: "Failed to fetch pending payments" });
    }
  });

  app.get('/api/admin/all-payments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system admins can view all payments" });
      }

      const payments = await storage.getAllPayments();
      res.json(payments);
    } catch (error) {
      console.error("Error fetching all payments:", error);
      res.status(500).json({ message: "Failed to fetch all payments" });
    }
  });

  // Stripe payment routes
  app.post('/api/stripe/create-payment-intent', isAuthenticated, async (req: any, res) => {
    try {
      const { timetableId } = req.body;
      const userId = req.user.claims.sub;
      
      // Get timetable balance
      const balance = await storage.getTimetableBalance(timetableId);
      if (!balance || balance.balance <= 0) {
        return res.status(400).json({ message: "No outstanding balance for this timetable" });
      }
      
      // Create payment intent with Stripe
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(balance.balance * 100), // Convert to cents
        currency: 'gbp',
        metadata: {
          timetableId,
          userId,
        },
      });
      
      res.json({ 
        clientSecret: paymentIntent.client_secret,
        amount: balance.balance
      });
    } catch (error) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({ message: "Failed to create payment intent" });
    }
  });

  app.post('/api/stripe/confirm-payment', isAuthenticated, async (req: any, res) => {
    try {
      const { paymentIntentId, timetableId } = req.body;
      const userId = req.user.claims.sub;
      
      // Retrieve payment intent from Stripe to verify it succeeded
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      if (paymentIntent.status !== 'succeeded') {
        return res.status(400).json({ message: "Payment not successful" });
      }
      
      // Create payment record in database
      const paymentData = {
        timetableId,
        amount: paymentIntent.amount / 100, // Convert back from cents
        paymentMethod: 'card',
        paymentReference: paymentIntent.id,
        paymentDate: new Date().toISOString(),
        notes: `Stripe payment: ${paymentIntent.id}`,
        status: 'confirmed' as const,
        confirmedById: userId,
        confirmedAt: new Date(),
        createdById: userId,
      };
      
      const payment = await storage.createPayment(paymentData);
      res.json(payment);
    } catch (error) {
      console.error("Error confirming Stripe payment:", error);
      res.status(500).json({ message: "Failed to confirm payment" });
    }
  });

  // Stripe payment intent routes
  app.post("/api/create-payment-intent", isAuthenticated, async (req: any, res) => {
    try {
      const { amount, timetableId } = req.body;
      
      if (!amount || amount <= 0) {
        return res.status(400).json({ message: "Valid amount is required" });
      }
      
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount), // Amount in cents
        currency: "gbp",
        metadata: {
          timetableId: timetableId,
          userId: req.user.claims.sub
        }
      });
      
      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({ message: "Error creating payment intent: " + error.message });
    }
  });

  // Handle successful payments from Stripe webhook or client confirmation
  app.post("/api/confirm-stripe-payment", isAuthenticated, async (req: any, res) => {
    try {
      const { paymentIntentId, timetableId } = req.body;
      
      if (!paymentIntentId || !timetableId) {
        return res.status(400).json({ message: "Payment intent ID and timetable ID are required" });
      }
      
      // Verify the payment with Stripe
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      if (paymentIntent.status !== 'succeeded') {
        return res.status(400).json({ message: "Payment not successful" });
      }
      
      // Create payment record in database
      const paymentData = {
        timetableId: timetableId,
        amount: paymentIntent.amount,
        paymentMethod: "card" as const,
        paymentReference: paymentIntentId,
        paymentDate: new Date().toISOString().split('T')[0],
        status: "confirmed" as const,
        notes: "Card payment processed via Stripe",
        createdById: req.user.claims.sub
      };
      
      const payment = await storage.createPayment(paymentData);
      res.json(payment);
    } catch (error: any) {
      console.error("Error confirming Stripe payment:", error);
      res.status(500).json({ message: "Error confirming payment: " + error.message });
    }
  });

  // Qualification Attributes Management Routes (Admin only)
  // Levels
  app.get('/api/admin/qualification-levels', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage qualification attributes" });
      }
      
      const levels = await storage.getAllQualificationLevels();
      res.json(levels);
    } catch (error) {
      console.error("Error fetching qualification levels:", error);
      res.status(500).json({ message: "Failed to fetch qualification levels" });
    }
  });

  app.post('/api/admin/qualification-levels', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      console.log("User ID from request:", userId);
      const user = await storage.getUser(userId);
      console.log("User from database:", user);
      
      if (user?.role !== 'system_admin') {
        console.log("User role check failed. User role:", user?.role);
        return res.status(403).json({ message: "Only system admins can manage qualification attributes" });
      }
      
      console.log("Creating qualification level with data:", req.body);
      const levelData = insertQualificationLevelSchema.parse(req.body);
      console.log("Parsed level data:", levelData);
      const level = await storage.createQualificationLevel(levelData);
      console.log("Created level:", level);
      res.json(level);
    } catch (error) {
      console.error("Error creating qualification level:", error);
      if (error instanceof Error) {
        console.error("Error message:", error.message);
        console.error("Error stack:", error.stack);
        res.status(400).json({ message: error.message });
      } else {
        console.error("Unknown error:", error);
        res.status(400).json({ message: "Failed to create qualification level" });
      }
    }
  });

  app.put('/api/admin/qualification-levels/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage qualification attributes" });
      }
      
      const levelData = insertQualificationLevelSchema.partial().parse(req.body);
      const level = await storage.updateQualificationLevel(req.params.id, levelData);
      res.json(level);
    } catch (error) {
      console.error("Error updating qualification level:", error);
      res.status(400).json({ message: "Failed to update qualification level" });
    }
  });

  app.delete('/api/admin/qualification-levels/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage qualification attributes" });
      }
      
      await storage.deleteQualificationLevel(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting qualification level:", error);
      res.status(500).json({ message: "Failed to delete qualification level" });
    }
  });

  // Genres
  app.get('/api/admin/qualification-genres', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage qualification attributes" });
      }
      
      const genres = await storage.getAllQualificationGenres();
      res.json(genres);
    } catch (error) {
      console.error("Error fetching qualification genres:", error);
      res.status(500).json({ message: "Failed to fetch qualification genres" });
    }
  });

  app.post('/api/admin/qualification-genres', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage qualification attributes" });
      }
      
      const genreData = insertQualificationGenreSchema.parse(req.body);
      const genre = await storage.createQualificationGenre(genreData);
      res.json(genre);
    } catch (error) {
      console.error("Error creating qualification genre:", error);
      res.status(400).json({ message: "Failed to create qualification genre" });
    }
  });

  app.put('/api/admin/qualification-genres/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage qualification attributes" });
      }
      
      const genreData = insertQualificationGenreSchema.partial().parse(req.body);
      const genre = await storage.updateQualificationGenre(req.params.id, genreData);
      res.json(genre);
    } catch (error) {
      console.error("Error updating qualification genre:", error);
      res.status(400).json({ message: "Failed to update qualification genre" });
    }
  });

  app.delete('/api/admin/qualification-genres/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage qualification attributes" });
      }
      
      await storage.deleteQualificationGenre(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting qualification genre:", error);
      res.status(500).json({ message: "Failed to delete qualification genre" });
    }
  });

  // Assessment Types
  app.get('/api/admin/qualification-assessment-types', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage qualification attributes" });
      }
      
      const types = await storage.getAllQualificationAssessmentTypes();
      res.json(types);
    } catch (error) {
      console.error("Error fetching qualification assessment types:", error);
      res.status(500).json({ message: "Failed to fetch qualification assessment types" });
    }
  });

  app.post('/api/admin/qualification-assessment-types', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage qualification attributes" });
      }
      
      const typeData = insertQualificationAssessmentTypeSchema.parse(req.body);
      const type = await storage.createQualificationAssessmentType(typeData);
      res.json(type);
    } catch (error) {
      console.error("Error creating qualification assessment type:", error);
      res.status(400).json({ message: "Failed to create qualification assessment type" });
    }
  });

  app.put('/api/admin/qualification-assessment-types/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage qualification attributes" });
      }
      
      const typeData = insertQualificationAssessmentTypeSchema.partial().parse(req.body);
      const type = await storage.updateQualificationAssessmentType(req.params.id, typeData);
      res.json(type);
    } catch (error) {
      console.error("Error updating qualification assessment type:", error);
      res.status(400).json({ message: "Failed to update qualification assessment type" });
    }
  });

  app.delete('/api/admin/qualification-assessment-types/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage qualification attributes" });
      }
      
      await storage.deleteQualificationAssessmentType(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting qualification assessment type:", error);
      res.status(500).json({ message: "Failed to delete qualification assessment type" });
    }
  });

  // Bank Details Management Routes (Admin only)
  app.get('/api/admin/bank-details', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage bank details" });
      }
      
      const details = await storage.getAllBankDetails();
      res.json(details);
    } catch (error) {
      console.error("Error fetching bank details:", error);
      res.status(500).json({ message: "Failed to fetch bank details" });
    }
  });

  app.get('/api/bank-details/active', isAuthenticated, async (req: any, res) => {
    try {
      const details = await storage.getActiveBankDetails();
      res.json(details);
    } catch (error) {
      console.error("Error fetching active bank details:", error);
      res.status(500).json({ message: "Failed to fetch active bank details" });
    }
  });

  app.post('/api/admin/bank-details', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage bank details" });
      }
      
      const detailsData = insertBankDetailsSchema.parse(req.body);
      const details = await storage.createBankDetails(detailsData);
      res.json(details);
    } catch (error) {
      console.error("Error creating bank details:", error);
      res.status(400).json({ message: "Failed to create bank details" });
    }
  });

  app.put('/api/admin/bank-details/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage bank details" });
      }
      
      const detailsData = insertBankDetailsSchema.partial().parse(req.body);
      const details = await storage.updateBankDetails(req.params.id, detailsData);
      res.json(details);
    } catch (error) {
      console.error("Error updating bank details:", error);
      res.status(400).json({ message: "Failed to update bank details" });
    }
  });

  app.delete('/api/admin/bank-details/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage bank details" });
      }
      
      await storage.deleteBankDetails(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting bank details:", error);
      res.status(500).json({ message: "Failed to delete bank details" });
    }
  });

  // System settings routes (admin only)
  app.get('/api/admin/system-settings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can access system settings" });
      }
      
      const settings = await storage.getSystemSettings();
      res.json(settings);
    } catch (error) {
      console.error("Error fetching system settings:", error);
      res.status(500).json({ message: "Failed to fetch system settings" });
    }
  });

  app.get('/api/admin/system-settings/:key', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can access system settings" });
      }
      
      const setting = await storage.getSystemSetting(req.params.key);
      if (!setting) {
        return res.status(404).json({ message: "Setting not found" });
      }
      res.json(setting);
    } catch (error) {
      console.error("Error fetching system setting:", error);
      res.status(500).json({ message: "Failed to fetch system setting" });
    }
  });

  app.put('/api/admin/system-settings/:key', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can manage system settings" });
      }
      
      const { value, description } = req.body;
      const settingData = {
        key: req.params.key,
        value: value.toString(),
        description,
      };
      
      const setting = await storage.upsertSystemSetting(settingData);
      res.json(setting);
    } catch (error) {
      console.error("Error updating system setting:", error);
      res.status(400).json({ message: "Failed to update system setting" });
    }
  });

  // Public endpoint to get break/lunch default durations
  app.get('/api/settings/default-durations', async (req, res) => {
    try {
      const breakSetting = await storage.getSystemSetting('default_break_duration');
      const lunchSetting = await storage.getSystemSetting('default_lunch_duration');
      
      res.json({
        breakDuration: breakSetting?.value ? parseInt(breakSetting.value) : 30,
        lunchDuration: lunchSetting?.value ? parseInt(lunchSetting.value) : 60,
      });
    } catch (error) {
      console.error("Error fetching default durations:", error);
      res.status(500).json({ message: "Failed to fetch default durations" });
    }
  });

  // Marking system routes
  
  // Markscheme routes (admin only)
  // Get markscheme by qualification ID
  app.get('/api/admin/markschemes/qualification/:qualificationId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can access markschemes" });
      }
      
      const markscheme = await storage.getMarkschemeByQualificationId(req.params.qualificationId);
      res.json(markscheme);
    } catch (error) {
      console.error("Error fetching markscheme:", error);
      res.status(500).json({ message: "Failed to fetch markscheme" });
    }
  });

  // Get markscheme by markscheme ID
  app.get('/api/admin/markschemes/:markschemeId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can access markschemes" });
      }
      
      const markscheme = await storage.getMarkschemeById(req.params.markschemeId);
      res.json(markscheme);
    } catch (error) {
      console.error("Error fetching markscheme:", error);
      res.status(500).json({ message: "Failed to fetch markscheme" });
    }
  });

  // Get all markschemes
  app.get('/api/admin/markschemes', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can access markschemes" });
      }
      
      const markschemes = await storage.getAllMarkschemes();
      res.json(markschemes);
    } catch (error) {
      console.error("Error fetching markschemes:", error);
      res.status(500).json({ message: "Failed to fetch markschemes" });
    }
  });

  app.post('/api/admin/markschemes', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can create markschemes" });
      }
      
      const markschemeData = insertMarkschemeSchema.parse(req.body);
      const markscheme = await storage.createMarkscheme(markschemeData);
      res.json(markscheme);
    } catch (error) {
      console.error("Error creating markscheme:", error);
      res.status(400).json({ message: "Failed to create markscheme" });
    }
  });
  
  app.post('/api/admin/markscheme-sections', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can create markscheme sections" });
      }
      
      const sectionData = insertMarkschemeSectionSchema.parse(req.body);
      const section = await storage.createMarkschemeSection(sectionData);
      res.json(section);
    } catch (error) {
      console.error("Error creating markscheme section:", error);
      res.status(400).json({ message: "Failed to create markscheme section" });
    }
  });

  // Grade boundary routes (admin only)
  app.get('/api/admin/grade-boundaries/:qualificationId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can access grade boundaries" });
      }
      
      const boundaries = await storage.getGradeBoundariesByQualificationId(req.params.qualificationId);
      res.json(boundaries);
    } catch (error) {
      console.error("Error fetching grade boundaries:", error);
      res.status(500).json({ message: "Failed to fetch grade boundaries" });
    }
  });

  app.post('/api/admin/grade-boundaries', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can create grade boundaries" });
      }
      
      const boundaryData = insertGradeBoundarySchema.parse(req.body);
      const boundary = await storage.createGradeBoundary(boundaryData);
      res.json(boundary);
    } catch (error) {
      console.error("Error creating grade boundary:", error);
      res.status(400).json({ message: "Failed to create grade boundary" });
    }
  });

  // Examiner marking routes
  app.get('/api/examiner/timetables', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const userRoles = await storage.getUserRoles(userId);
      const allRoles = [user?.role, ...userRoles.map(ur => ur.role)];
      
      if (!allRoles.includes("examiner")) {
        return res.status(403).json({ message: "Only examiners can access marking timetables" });
      }
      
      // Find examiner record by email
      if (!user?.email) {
        return res.status(400).json({ message: "User email required" });
      }
      
      // For now, we'll use user ID directly as examiner ID since we changed the system
      const timetables = await storage.getTimetablesForExaminer(userId);
      res.json(timetables);
    } catch (error) {
      console.error("Error fetching examiner timetables:", error);
      res.status(500).json({ message: "Failed to fetch examiner timetables" });
    }
  });

  app.get('/api/examiner/timetables/:timetableId/students', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const userRoles = await storage.getUserRoles(userId);
      const allRoles = [user?.role, ...userRoles.map(ur => ur.role)];
      
      if (!allRoles.includes("examiner")) {
        return res.status(403).json({ message: "Only examiners can access student marking data" });
      }
      
      const students = await storage.getStudentsForMarking(req.params.timetableId);
      res.json(students);
    } catch (error) {
      console.error("Error fetching students for marking:", error);
      res.status(500).json({ message: "Failed to fetch students for marking" });
    }
  });

  // Submit timetable results for verification (examiner only)
  app.post('/api/examiner/timetables/:timetableId/finalize', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const userRoles = await storage.getUserRoles(userId);
      const allRoles = [user?.role, ...userRoles.map(ur => ur.role)];
      
      if (!allRoles.includes("examiner")) {
        return res.status(403).json({ message: "Only examiners can submit results for verification" });
      }
      
      const timetableId = req.params.timetableId;
      
      // Get all students for this timetable to validate completion
      const students = await storage.getStudentsForMarking(timetableId);
      
      // Check if all students have results (marked or absent)
      const incompleteStudents = students.filter(student => !student.result);
      if (incompleteStudents.length > 0) {
        return res.status(400).json({ 
          message: `Cannot submit: ${incompleteStudents.length} student(s) not yet marked or marked absent` 
        });
      }
      
      // Calculate grades for all students based on qualification-specific grade boundaries
      for (const student of students) {
        if (student.result && !student.result.isAbsent && student.result.totalMarks !== null) {
          // Get qualification-specific grade boundaries
          const boundaries = await storage.getQualificationGradeBoundaries(student.qualification.id);
          
          if (boundaries && boundaries.length > 0) {
            // Sort boundaries by minimum score descending to find the right grade
            const sortedBoundaries = boundaries.sort((a, b) => b.minScore - a.minScore);
            const grade = sortedBoundaries.find(boundary => student.result.totalMarks >= boundary.minScore);
            
            if (grade) {
              // Update the result with the calculated grade and submit for verification
              await storage.updateStudentResult(student.result.id, {
                finalGrade: grade.gradeName,
                status: "submitted",
                submittedAt: new Date(),
                submittedById: userId
              });
            } else {
              // If no grade boundary is met, submit without grade
              await storage.updateStudentResult(student.result.id, {
                finalGrade: null,
                status: "submitted",
                submittedAt: new Date(),
                submittedById: userId
              });
            }
          } else {
            // If no grade boundaries are defined for this qualification, submit without grade
            await storage.updateStudentResult(student.result.id, {
              finalGrade: null,
              status: "submitted",
              submittedAt: new Date(),
              submittedById: userId
            });
          }
        } else if (student.result && student.result.isAbsent) {
          // Mark absent students as submitted for verification
          await storage.updateStudentResult(student.result.id, {
            status: "submitted",
            submittedAt: new Date(),
            submittedById: userId
          });
        }
      }
      
      // Update timetable status to "assessed" (awaiting verification)
      await storage.updateTimetableStatus(timetableId, "assessed");
      
      res.json({ message: "Results submitted for verification successfully", gradesCalculated: true });
    } catch (error) {
      console.error("Error submitting results for verification:", error);
      res.status(500).json({ message: "Failed to submit results for verification" });
    }
  });

  // Student marking routes
  app.get('/api/marking/student-marks/:slotAssignmentId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const userRoles = await storage.getUserRoles(userId);
      const allRoles = [user?.role, ...userRoles.map(ur => ur.role)];
      
      if (!allRoles.includes("examiner") && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only examiners and admins can access student marks" });
      }
      
      const marks = await storage.getStudentMarksBySlotAssignmentId(req.params.slotAssignmentId);
      res.json(marks);
    } catch (error) {
      console.error("Error fetching student marks:", error);
      res.status(500).json({ message: "Failed to fetch student marks" });
    }
  });

  app.post('/api/marking/student-marks', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const userRoles = await storage.getUserRoles(userId);
      const allRoles = [user?.role, ...userRoles.map(ur => ur.role)];
      
      if (!allRoles.includes("examiner") && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only examiners and admins can create student marks" });
      }
      
      const markData = insertStudentMarkSchema.parse({
        ...req.body,
        markedById: userId,
        markedAt: new Date(),
      });
      
      const mark = await storage.createStudentMark(markData);
      res.json(mark);
    } catch (error) {
      console.error("Error creating student mark:", error);
      res.status(400).json({ message: "Failed to create student mark" });
    }
  });

  app.put('/api/marking/student-marks/:markId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const userRoles = await storage.getUserRoles(userId);
      const allRoles = [user?.role, ...userRoles.map(ur => ur.role)];
      
      if (!allRoles.includes("examiner") && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only examiners and admins can update student marks" });
      }
      
      const { score } = req.body;
      const mark = await storage.updateStudentMark(req.params.markId, { 
        score,
        markedAt: new Date(),
      });
      res.json(mark);
    } catch (error) {
      console.error("Error updating student mark:", error);
      res.status(400).json({ message: "Failed to update student mark" });
    }
  });

  // Student results routes
  app.get('/api/marking/student-results/:slotAssignmentId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const userRoles = await storage.getUserRoles(userId);
      const allRoles = [user?.role, ...userRoles.map(ur => ur.role)];
      
      if (!allRoles.includes("examiner") && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only examiners and admins can access student results" });
      }
      
      const result = await storage.getStudentResultBySlotAssignmentId(req.params.slotAssignmentId);
      res.json(result);
    } catch (error) {
      console.error("Error fetching student result:", error);
      res.status(500).json({ message: "Failed to fetch student result" });
    }
  });

  app.post('/api/marking/student-results', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const userRoles = await storage.getUserRoles(userId);
      const allRoles = [user?.role, ...userRoles.map(ur => ur.role)];
      
      if (!allRoles.includes("examiner") && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only examiners and admins can create student results" });
      }
      
      const resultData = insertStudentResultSchema.parse(req.body);
      const result = await storage.createStudentResult(resultData);
      res.json(result);
    } catch (error) {
      console.error("Error creating student result:", error);
      res.status(400).json({ message: "Failed to create student result" });
    }
  });

  // Update student result by slot assignment ID
  app.put('/api/marking/student-results/:slotAssignmentId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const userRoles = await storage.getUserRoles(userId);
      const allRoles = [user?.role, ...userRoles.map(ur => ur.role)];
      
      if (!allRoles.includes("examiner") && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only examiners and admins can update student results" });
      }
      
      // Find existing result by slot assignment ID
      const existingResult = await storage.getStudentResultBySlotAssignmentId(req.params.slotAssignmentId);
      if (!existingResult) {
        return res.status(404).json({ message: "Student result not found" });
      }
      
      const resultData = req.body;
      const result = await storage.updateStudentResult(existingResult.id, resultData);
      res.json(result);
    } catch (error) {
      console.error("Error updating student result:", error);
      res.status(400).json({ message: "Failed to update student result" });
    }
  });

  app.put('/api/marking/student-results/by-id/:resultId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const userRoles = await storage.getUserRoles(userId);
      const allRoles = [user?.role, ...userRoles.map(ur => ur.role)];
      
      if (!allRoles.includes("examiner") && user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only examiners and admins can update student results" });
      }
      
      const resultData = req.body;
      const result = await storage.updateStudentResult(req.params.resultId, resultData);
      res.json(result);
    } catch (error) {
      console.error("Error updating student result:", error);
      res.status(400).json({ message: "Failed to update student result" });
    }
  });

  // Get results awaiting verification (admin only)
  app.get('/api/admin/results-awaiting-verification', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system admins can view results awaiting verification" });
      }
      
      const results = await storage.getResultsAwaitingVerification();
      res.json(results);
    } catch (error) {
      console.error("Error fetching results awaiting verification:", error);
      res.status(500).json({ message: "Failed to fetch results awaiting verification" });
    }
  });

  // Verify submitted results (admin only)
  app.post('/api/admin/verify-results', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (user?.role !== "system_admin") {
        return res.status(403).json({ message: "Only system admins can verify results" });
      }
      
      const { slotAssignmentIds, action } = z.object({ 
        slotAssignmentIds: z.array(z.string()),
        action: z.enum(["verify", "reject"])
      }).parse(req.body);
      
      if (action === "verify") {
        // Calculate and update grades before verification
        for (const slotAssignmentId of slotAssignmentIds) {
          const studentResult = await storage.getStudentResultBySlotAssignment(slotAssignmentId);
          if (studentResult && !studentResult.isAbsent && studentResult.totalMarks !== null) {
            // Get the qualification for this student
            const slotAssignment = await storage.getSlotAssignmentById(slotAssignmentId);
            if (slotAssignment) {
              // Get qualification-specific grade boundaries
              const boundaries = await storage.getQualificationGradeBoundaries(slotAssignment.qualificationId);
              
              if (boundaries && boundaries.length > 0) {
                // Sort boundaries by minimum score descending to find the right grade
                const sortedBoundaries = boundaries.sort((a, b) => b.minScore - a.minScore);
                const grade = sortedBoundaries.find(boundary => studentResult.totalMarks! >= boundary.minScore);
                
                // Update the result with the calculated grade
                await storage.updateStudentResult(studentResult.id, {
                  finalGrade: grade ? grade.gradeName : null,
                });
              }
            }
          }
        }
        
        await storage.verifyStudentResults(slotAssignmentIds, userId);
        res.json({ message: "Results verified and published successfully" });
      } else {
        await storage.rejectStudentResults(slotAssignmentIds, userId);
        res.json({ message: "Results rejected and returned to examiner" });
      }
    } catch (error) {
      console.error("Error processing result verification:", error);
      res.status(400).json({ message: "Failed to process result verification" });
    }
  });

  // Admin result finalization
  app.post('/api/admin/finalize-results', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'system_admin') {
        return res.status(403).json({ message: "Only system admins can finalize results" });
      }
      
      const { slotAssignmentIds } = req.body;
      await storage.finalizeStudentResults(slotAssignmentIds, userId);
      res.json({ message: "Results finalized successfully" });
    } catch (error) {
      console.error("Error finalizing results:", error);
      res.status(400).json({ message: "Failed to finalize results" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
