import {
  users,
  userRoles,
  schools,
  venues,
  qualifications,
  students,
  studentQualifications,
  timetables,
  timeSlots,
  slotAssignments,
  examiners,
  studentTransfers,
  payments,
  type User,
  type UpsertUser,
  type UserRole,
  type InsertUserRole,
  type School,
  type InsertSchool,
  type Venue,
  type InsertVenue,
  type Qualification,
  type InsertQualification,
  type Student,
  type InsertStudent,
  type InsertStudentQualification,
  type StudentQualification,
  type Timetable,
  type InsertTimetable,
  type TimeSlot,
  type InsertTimeSlot,
  type SlotAssignment,
  type InsertSlotAssignment,
  type Examiner,
  type InsertExaminer,
  type StudentTransfer,
  type InsertStudentTransfer,
  type Payment,
  type InsertPayment,
  qualificationLevels,
  qualificationGenres,
  qualificationAssessmentTypes,
  bankDetails,
  type QualificationLevel,
  type InsertQualificationLevel,
  type QualificationGenre,
  type InsertQualificationGenre,
  type QualificationAssessmentType,
  type InsertQualificationAssessmentType,
  type BankDetails,
  type InsertBankDetails,
  systemSettings,
  type SystemSetting,
  type InsertSystemSetting,
  markschemes,
  markschemeSections,
  gradeBoundaries,
  studentMarks,
  studentResults,
  type Markscheme,
  type InsertMarkscheme,
  type MarkschemeSection,
  type InsertMarkschemeSection,
  type GradeBoundary,
  type InsertGradeBoundary,
  type StudentMark,
  type InsertStudentMark,
  type StudentResult,
  type InsertStudentResult,
  qualificationGradeBoundaries,
  type QualificationGradeBoundary,
  type InsertQualificationGradeBoundary,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, sql, inArray, count, gt, gte, lte, or, ne, isNull, isNotNull } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // User role operations
  getUserRoles(userId: string): Promise<UserRole[]>;
  addUserRole(userRole: InsertUserRole): Promise<UserRole>;
  removeUserRole(userId: string, role: string): Promise<void>;
  getUsersWithRole(role: string): Promise<User[]>;

  // Examiner rate operations
  updateExaminerRate(userId: string, dailyRate: number, phone?: string, specializations?: string[]): Promise<User>;
  getExaminerRates(): Promise<User[]>;
  
  // School operations
  getSchoolByOwnerId(ownerId: string): Promise<School | undefined>;
  getSchoolById(id: string): Promise<School | undefined>;
  createSchool(school: InsertSchool): Promise<School>;
  
  // Venue operations
  getVenuesBySchoolId(schoolId: string): Promise<Venue[]>;
  createVenue(venue: InsertVenue): Promise<Venue>;
  updateVenue(id: string, venue: Partial<InsertVenue>): Promise<Venue>;
  deleteVenue(id: string): Promise<void>;
  
  // Qualification operations
  getAllQualifications(): Promise<Qualification[]>;
  createQualification(qualification: InsertQualification): Promise<Qualification>;
  updateQualification(id: string, qualification: Partial<InsertQualification>): Promise<Qualification>;
  
  // Student operations
  getStudentsBySchoolId(schoolId: string): Promise<(Student & { qualifications: StudentQualification[] })[]>;
  getStudentById(id: string): Promise<Student | undefined>;
  createStudent(student: InsertStudent): Promise<Student>;
  updateStudent(id: string, student: Partial<InsertStudent>): Promise<Student>;
  deleteStudent(id: string): Promise<void>;
  checkDuplicateStudent(firstName: string, lastName: string, dateOfBirth: string, schoolId: string): Promise<Student | null>;
  addStudentQualification(studentQualification: InsertStudentQualification): Promise<StudentQualification>;
  removeStudentQualification(studentId: string, qualificationId: string): Promise<void>;
  
  // Timetable operations
  getTimetablesBySchoolId(schoolId: string): Promise<Timetable[]>;
  getTimetableById(id: string): Promise<Timetable | undefined>;
  createTimetable(timetable: InsertTimetable): Promise<Timetable>;
  updateTimetable(id: string, timetable: Partial<InsertTimetable>): Promise<Timetable>;
  deleteTimetable(id: string): Promise<void>;
  reorderTimetableSlots(timetableId: string, slotOrders: { slotId: string; sortOrder: number }[]): Promise<void>;
  
  // Time slot operations
  getTimeSlotsByTimetableId(timetableId: string): Promise<(TimeSlot & { assignments: (SlotAssignment & { student: Student; qualification: Qualification })[] })[]>;
  createTimeSlot(timeSlot: InsertTimeSlot): Promise<TimeSlot>;
  updateTimeSlot(id: string, timeSlot: Partial<InsertTimeSlot>): Promise<TimeSlot>;
  deleteTimeSlot(id: string): Promise<void>;
  
  // Slot assignment operations
  createSlotAssignment(assignment: InsertSlotAssignment): Promise<SlotAssignment>;
  removeSlotAssignment(slotId: string, studentId: string): Promise<void>;
  getUnassignedStudentsByTimetable(schoolId: string, timetableId: string): Promise<(Student & { qualifications: StudentQualification[] })[]>;
  
  // Approval operations
  getTimetablesPendingApproval(): Promise<Timetable[]>;
  approveTimetable(id: string, approvedById: string): Promise<Timetable>;
  rejectTimetable(id: string, rejectionReason: string): Promise<Timetable>;
  
  // Examiner operations
  getAllExaminers(): Promise<Examiner[]>;
  createExaminer(examiner: InsertExaminer): Promise<Examiner>;
  updateExaminer(id: string, examiner: Partial<InsertExaminer>): Promise<Examiner>;
  deleteExaminer(id: string): Promise<void>;

  // Student transfer operations
  createStudentTransfer(transfer: InsertStudentTransfer): Promise<StudentTransfer>;
  getStudentTransferByCode(code: string): Promise<(StudentTransfer & { student: Student; fromSchool: School; toSchool?: School }) | null>;
  getAllStudentTransfers(): Promise<(StudentTransfer & { student: Student; fromSchool: School; toSchool?: School })[]>;
  updateStudentTransfer(id: string, updates: Partial<InsertStudentTransfer>): Promise<StudentTransfer>;
  processTransferApproval(transferId: string, toSchoolId: string, respondedBy: string, approved: boolean, notes?: string): Promise<StudentTransfer>;
  assignExaminerToTimetable(timetableId: string, examinerId: string, numberOfDays: number): Promise<Timetable>;
  getAllTimetablesWithDetails(): Promise<any[]>;

  // Payment operations
  createPayment(payment: InsertPayment): Promise<Payment>;
  getPaymentsByTimetableId(timetableId: string): Promise<Payment[]>;
  getTimetableBalance(timetableId: string): Promise<{ totalFees: number; totalPaid: number; balance: number }>;
  deletePayment(id: string): Promise<void>;
  confirmPayment(paymentId: string, confirmedById: string): Promise<Payment>;
  rejectPayment(paymentId: string, confirmedById: string, notes?: string): Promise<Payment>;
  getPendingPayments(): Promise<Payment[]>;

  // Qualification attributes operations (admin only)
  getAllQualificationLevels(): Promise<QualificationLevel[]>;
  createQualificationLevel(level: InsertQualificationLevel): Promise<QualificationLevel>;
  updateQualificationLevel(id: string, level: Partial<InsertQualificationLevel>): Promise<QualificationLevel>;
  deleteQualificationLevel(id: string): Promise<void>;
  
  getAllQualificationGenres(): Promise<QualificationGenre[]>;
  createQualificationGenre(genre: InsertQualificationGenre): Promise<QualificationGenre>;
  updateQualificationGenre(id: string, genre: Partial<InsertQualificationGenre>): Promise<QualificationGenre>;
  deleteQualificationGenre(id: string): Promise<void>;
  
  getAllQualificationAssessmentTypes(): Promise<QualificationAssessmentType[]>;
  createQualificationAssessmentType(type: InsertQualificationAssessmentType): Promise<QualificationAssessmentType>;
  updateQualificationAssessmentType(id: string, type: Partial<InsertQualificationAssessmentType>): Promise<QualificationAssessmentType>;
  deleteQualificationAssessmentType(id: string): Promise<void>;

  // Bank details operations (admin only)
  getAllBankDetails(): Promise<BankDetails[]>;
  getActiveBankDetails(): Promise<BankDetails | null>;
  createBankDetails(details: InsertBankDetails): Promise<BankDetails>;
  updateBankDetails(id: string, details: Partial<InsertBankDetails>): Promise<BankDetails>;
  deleteBankDetails(id: string): Promise<void>;
  
  // System settings operations
  getSystemSetting(key: string): Promise<SystemSetting | undefined>;
  getSystemSettings(): Promise<SystemSetting[]>;
  upsertSystemSetting(setting: InsertSystemSetting): Promise<SystemSetting>;

  // Marking system operations
  // Markscheme operations
  getMarkschemeByQualificationId(qualificationId: string): Promise<(Markscheme & { sections: MarkschemeSection[] }) | null>;
  createMarkscheme(markscheme: InsertMarkscheme): Promise<Markscheme>;
  updateMarkscheme(id: string, markscheme: Partial<InsertMarkscheme>): Promise<Markscheme>;
  deleteMarkscheme(id: string): Promise<void>;
  
  // Markscheme section operations
  createMarkschemeSection(section: InsertMarkschemeSection): Promise<MarkschemeSection>;
  updateMarkschemeSection(id: string, section: Partial<InsertMarkschemeSection>): Promise<MarkschemeSection>;
  deleteMarkschemeSection(id: string): Promise<void>;
  
  // Grade boundary operations
  getGradeBoundariesByQualificationId(qualificationId: string): Promise<GradeBoundary[]>;
  createGradeBoundary(boundary: InsertGradeBoundary): Promise<GradeBoundary>;
  updateGradeBoundary(id: string, boundary: Partial<InsertGradeBoundary>): Promise<GradeBoundary>;
  deleteGradeBoundary(id: string): Promise<void>;
  
  // Student marking operations
  getStudentMarksBySlotAssignmentId(slotAssignmentId: string): Promise<(StudentMark & { section: MarkschemeSection })[]>;
  createStudentMark(mark: InsertStudentMark): Promise<StudentMark>;
  updateStudentMark(id: string, mark: Partial<InsertStudentMark>): Promise<StudentMark>;
  deleteStudentMark(id: string): Promise<void>;
  
  // Student results operations
  getStudentResultBySlotAssignmentId(slotAssignmentId: string): Promise<StudentResult | null>;
  createStudentResult(result: InsertStudentResult): Promise<StudentResult>;
  updateStudentResult(id: string, result: Partial<InsertStudentResult>): Promise<StudentResult>;
  finalizeStudentResults(slotAssignmentIds: string[], finalizedById: string): Promise<void>;
  
  // Examiner marking dashboard operations
  getTimetablesForExaminer(examinerId: string): Promise<any[]>;
  getStudentsForMarking(timetableId: string): Promise<any[]>;
  
  // Qualification grade boundary operations
  getQualificationGradeBoundaries(qualificationId: string): Promise<QualificationGradeBoundary[]>;
  createQualificationGradeBoundary(boundary: InsertQualificationGradeBoundary): Promise<QualificationGradeBoundary>;
  updateQualificationGradeBoundary(id: string, boundary: Partial<InsertQualificationGradeBoundary>): Promise<QualificationGradeBoundary>;
  deleteQualificationGradeBoundary(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // User role operations
  async getUserRoles(userId: string): Promise<UserRole[]> {
    return await db.select().from(userRoles).where(eq(userRoles.userId, userId));
  }

  async addUserRole(userRoleData: InsertUserRole): Promise<UserRole> {
    const [userRole] = await db
      .insert(userRoles)
      .values(userRoleData)
      .onConflictDoNothing()
      .returning();
    return userRole;
  }

  async removeUserRole(userId: string, role: string): Promise<void> {
    await db
      .delete(userRoles)
      .where(and(eq(userRoles.userId, userId), eq(userRoles.role, role as any)));
  }

  // Examiner rate operations
  async updateExaminerRate(userId: string, dailyRate: number, phone?: string, specializations?: string[]): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        dailyRate, 
        phone: phone || null,
        specializations: specializations || null,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async getExaminerRates(): Promise<User[]> {
    // Get all users who have examiner role and fetch their rate info
    const userRolesSubquery = db
      .select({ userId: userRoles.userId })
      .from(userRoles)
      .where(eq(userRoles.role, "examiner"));

    return await db
      .select()
      .from(users)
      .where(
        or(
          eq(users.role, "examiner"),
          inArray(users.id, userRolesSubquery)
        )
      )
      .orderBy(asc(users.firstName), asc(users.lastName));
  }

  // Examiner dashboard operations - removed duplicate, using implementation later in file

  async getUsersWithRole(role: string): Promise<User[]> {
    const usersWithRole = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        role: users.role,
        schoolId: users.schoolId,
        isActive: users.isActive,
        dailyRate: users.dailyRate,
        phone: users.phone,
        specializations: users.specializations,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .innerJoin(userRoles, eq(users.id, userRoles.userId))
      .where(eq(userRoles.role, role as any));
    
    return usersWithRole;
  }

  // School operations
  async getSchoolByOwnerId(ownerId: string): Promise<School | undefined> {
    const [school] = await db.select().from(schools).where(eq(schools.ownerId, ownerId));
    return school;
  }

  async getSchoolById(id: string): Promise<School | undefined> {
    const [school] = await db.select().from(schools).where(eq(schools.id, id));
    return school;
  }

  async createSchool(school: InsertSchool): Promise<School> {
    const [newSchool] = await db.insert(schools).values(school).returning();
    return newSchool;
  }

  async updateSchool(id: string, updates: any): Promise<School> {
    const [updatedSchool] = await db.update(schools).set(updates).where(eq(schools.id, id)).returning();
    return updatedSchool;
  }

  // Admin user management operations
  async getAllUsersWithSchools(): Promise<any[]> {
    const usersWithSchools = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
        school: {
          id: schools.id,
          name: schools.name,
        }
      })
      .from(users)
      .leftJoin(schools, eq(users.schoolId, schools.id))
      .orderBy(users.createdAt);
    
    // Get additional roles for each user
    const usersWithRoles = await Promise.all(
      usersWithSchools.map(async (user) => {
        const additionalRoles = await this.getUserRoles(user.id);
        const allRoles = [user.role, ...additionalRoles.map(ur => ur.role)];
        // Remove duplicates and filter out null/undefined
        const uniqueRoles = Array.from(new Set(allRoles.filter(Boolean)));
        
        return {
          ...user,
          school: user.school?.id ? user.school : null,
          roles: uniqueRoles
        };
      })
    );
    
    return usersWithRoles;
  }

  async updateUserAdmin(id: string, updates: { role: string; schoolId?: string; isActive: boolean }): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({
        role: updates.role as any,
        schoolId: updates.schoolId || null,
        isActive: updates.isActive,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    
    return updatedUser;
  }

  async changeUserPassword(id: string, newPassword: string): Promise<void> {
    // In a real implementation, you would hash the password
    // For now, we'll just update a timestamp to indicate password was changed
    await db
      .update(users)
      .set({
        updatedAt: new Date(),
      })
      .where(eq(users.id, id));
    
    // Note: Actual password hashing and storage would be implemented here
    // This is a placeholder for the password change functionality
  }

  // Timetable preview and PDF operations
  async getTimetableWithDetails(id: string): Promise<any> {
    const timetableResult = await db
      .select({
        id: timetables.id,
        name: timetables.name,
        examDate: timetables.startDate,
        days: timetables.numberOfDays,
        status: timetables.status,
        totalFee: timetables.totalFees,
        venue: {
          id: venues.id,
          name: venues.name,
          address: venues.address,
        },
        school: {
          id: schools.id,
          name: schools.name,
          address: schools.address,
          phone: schools.phone,
          email: schools.email,
          ownerId: schools.ownerId,
        },
        examinerId: timetables.examinerId,
        examinerFirstName: users.firstName,
        examinerLastName: users.lastName,
        examinerEmail: users.email,
        examinerPhone: users.phone
      })
      .from(timetables)
      .leftJoin(venues, eq(timetables.venueId, venues.id))
      .leftJoin(schools, eq(timetables.schoolId, schools.id))
      .leftJoin(users, eq(timetables.examinerId, users.id))
      .where(eq(timetables.id, id));

    if (timetableResult.length === 0) {
      return null;
    }

    const timetable = timetableResult[0];

    // Get slots with students
    const slotsResult = await db
      .select({
        id: timeSlots.id,
        day: timeSlots.dayNumber,
        startTime: timeSlots.startTime,
        duration: timeSlots.duration,
        type: timeSlots.type,
        title: timeSlots.title,
        qualificationLevel: qualifications.level,
        qualificationGenre: qualifications.genre,
      })
      .from(timeSlots)
      .leftJoin(qualifications, eq(timeSlots.qualificationId, qualifications.id))
      .where(eq(timeSlots.timetableId, id))
      .orderBy(timeSlots.dayNumber, timeSlots.startTime);

    // Get students for each slot
    const slots = await Promise.all(
      slotsResult.map(async (slot) => {
        const studentsResult = await db
          .select({
            id: students.id,
            studentId: students.studentId,
            firstName: students.firstName,
            lastName: students.lastName,
            sequenceNumber: slotAssignments.sequenceOrder,
          })
          .from(slotAssignments)
          .leftJoin(students, eq(slotAssignments.studentId, students.id))
          .where(eq(slotAssignments.slotId, slot.id))
          .orderBy(asc(slotAssignments.sequenceOrder));

        // Handle different slot types
        let qualification;
        if (slot.type === 'break' || slot.type === 'lunch') {
          qualification = {
            level: slot.title || (slot.type === 'break' ? 'Break' : 'Lunch'),
            genre: `${slot.duration} minutes`
          };
        } else {
          qualification = {
            level: slot.qualificationLevel || 'Exam',
            genre: slot.qualificationGenre || 'TBD',
          };
        }

        return {
          ...slot,
          qualification,
          students: studentsResult,
        };
      })
    );

    // Construct examiner object if examiner is assigned
    const examiner = timetable.examinerId ? {
      id: timetable.examinerId,
      firstName: timetable.examinerFirstName,
      lastName: timetable.examinerLastName,
      email: timetable.examinerEmail,
      phone: timetable.examinerPhone || null,
    } : null;

    // Clean up the individual examiner fields from the response
    const { examinerId, examinerFirstName, examinerLastName, examinerEmail, examinerPhone, ...cleanTimetable } = timetable;

    return {
      ...cleanTimetable,
      examiner,
      slots,
    };
  }

  async generateTimetablePDF(timetable: any): Promise<Buffer> {
    const puppeteer = require('puppeteer');
    
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    const htmlContent = this.generatePDFContent(timetable);
    
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
    
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        right: '20mm',
        bottom: '20mm',
        left: '20mm'
      }
    });
    
    await browser.close();
    return pdfBuffer;
  }

  private generatePDFContent(timetable: any): string {
    const formatDate = (dateString: string) => {
      return new Date(dateString).toLocaleDateString('en-GB', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    };

    const formatCurrency = (cents: number) => {
      return new Intl.NumberFormat("en-GB", {
        style: "currency",
        currency: "GBP",
      }).format(cents / 100);
    };

    const formatTime = (timeString: string) => {
      const [hours, minutes] = timeString.split(':');
      const date = new Date();
      date.setHours(parseInt(hours), parseInt(minutes));
      return date.toLocaleTimeString('en-GB', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: false 
      });
    };

    const formatDuration = (minutes: number) => {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      if (hours > 0) {
        return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
      }
      return `${mins}m`;
    };

    // Group slots by day
    const slotsByDay: { [key: number]: any[] } = {};
    timetable.slots.forEach((slot: any) => {
      if (!slotsByDay[slot.day]) {
        slotsByDay[slot.day] = [];
      }
      slotsByDay[slot.day].push(slot);
    });

    // Sort slots within each day
    Object.keys(slotsByDay).forEach(day => {
      slotsByDay[parseInt(day)].sort((a, b) => a.startTime.localeCompare(b.startTime));
    });

    const daysList = Object.keys(slotsByDay).sort((a, b) => parseInt(a) - parseInt(b)).map(day => {
      const daySlots = slotsByDay[parseInt(day)];
      return `
        <h3>Day ${day}</h3>
        <table border="1" style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
          <tr style="background-color: #f0f0f0;">
            <th style="padding: 8px; text-align: left;">Time</th>
            <th style="padding: 8px; text-align: left;">Duration</th>
            <th style="padding: 8px; text-align: left;">Qualification</th>
            <th style="padding: 8px; text-align: left;">Students</th>
          </tr>
          ${daySlots.map(slot => `
            <tr>
              <td style="padding: 8px;">${formatTime(slot.startTime)}</td>
              <td style="padding: 8px;">${formatDuration(slot.duration)}</td>
              <td style="padding: 8px;">${slot.qualification.level}${slot.qualification.genre !== `${slot.duration} minutes` ? ' ' + slot.qualification.genre : ''}</td>
              <td style="padding: 8px;">${slot.students.map((s: any) => s.firstName + ' ' + s.lastName).join(', ') || 'No students'}</td>
            </tr>
          `).join('')}
        </table>
      `;
    }).join('');

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${timetable.name} - Examination Timetable</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 10px; }
            h1 { color: #2563eb; margin: 10px 0; }
            h2 { color: #333; margin: 15px 0 10px 0; }
            h3 { color: #2563eb; margin: 20px 0 10px 0; }
            .info { margin: 10px 0; }
            table { margin: 10px 0; }
            th { background-color: #f0f0f0; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>The Dance School Company</h1>
            <h2>${timetable.name}</h2>
            <div class="info">${formatDate(timetable.examDate)}</div>
          </div>
          
          <h3>School: ${timetable.school.name}</h3>
          <h3>Venue: ${timetable.venue?.name || 'TBD'}</h3>
          
          ${daysList}
          
          <div style="margin-top: 30px; text-align: center;">
            <strong>Total Days: ${timetable.days} | Total Slots: ${timetable.slots.length} | Total Fee: ${formatCurrency(timetable.totalFee || 0)}</strong>
          </div>
        </body>
      </html>
    `;
  }

  // Venue operations
  async getVenuesBySchoolId(schoolId: string): Promise<Venue[]> {
    return await db.select().from(venues).where(eq(venues.schoolId, schoolId)).orderBy(asc(venues.name));
  }

  async createVenue(venue: InsertVenue): Promise<Venue> {
    const [newVenue] = await db.insert(venues).values(venue).returning();
    return newVenue;
  }

  async updateVenue(id: string, venue: Partial<InsertVenue>): Promise<Venue> {
    const [updatedVenue] = await db.update(venues).set(venue).where(eq(venues.id, id)).returning();
    return updatedVenue;
  }

  async deleteVenue(id: string): Promise<void> {
    await db.delete(venues).where(eq(venues.id, id));
  }

  // Qualification operations
  async getAllQualifications(): Promise<Qualification[]> {
    return await db.select().from(qualifications).orderBy(asc(qualifications.level), asc(qualifications.genre));
  }

  async createQualification(qualification: InsertQualification): Promise<Qualification> {
    const [newQualification] = await db.insert(qualifications).values(qualification).returning();
    return newQualification;
  }

  async updateQualification(id: string, qualification: Partial<InsertQualification>): Promise<Qualification> {
    const [updatedQualification] = await db.update(qualifications).set(qualification).where(eq(qualifications.id, id)).returning();
    return updatedQualification;
  }

  // Student operations
  async getStudentsBySchoolId(schoolId: string, includeInactive = false): Promise<(Student & { qualifications: StudentQualification[]; transfer?: any })[]> {
    const whereClause = includeInactive 
      ? eq(students.schoolId, schoolId)
      : and(eq(students.schoolId, schoolId), eq(students.isActive, true));
      
    const studentsData = await db.select().from(students).where(whereClause).orderBy(asc(students.firstName), asc(students.lastName));
    
    const studentsWithQualifications = await Promise.all(
      studentsData.map(async (student) => {
        const quals = await db.select().from(studentQualifications).where(eq(studentQualifications.studentId, student.id));
        
        // Get pending transfer for this student (if any)
        const [pendingTransfer] = await db.select()
          .from(studentTransfers)
          .where(
            and(
              eq(studentTransfers.studentId, student.id),
              eq(studentTransfers.status, 'pending')
            )
          )
          .orderBy(desc(studentTransfers.requestDate))
          .limit(1);
        
        return {
          ...student,
          qualifications: quals,
          transfer: pendingTransfer || null,
        };
      })
    );
    
    return studentsWithQualifications;
  }

  async getStudentById(id: string): Promise<Student | undefined> {
    const [student] = await db.select().from(students).where(eq(students.id, id));
    return student;
  }

  async checkDuplicateStudent(firstName: string, lastName: string, dateOfBirth: string, schoolId: string): Promise<Student | null> {
    const [existingStudent] = await db
      .select()
      .from(students)
      .where(
        and(
          eq(students.firstName, firstName),
          eq(students.lastName, lastName),
          eq(students.dateOfBirth, dateOfBirth),
          eq(students.schoolId, schoolId)
        )
      );
    return existingStudent || null;
  }

  async createStudent(student: InsertStudent): Promise<Student> {
    // Generate next student ID system-wide using format XX99999 (2 letters + 5 digits)
    const existingStudents = await db
      .select({ studentId: students.studentId })
      .from(students)
      .orderBy(desc(students.studentId));

    let nextStudentId = 'AA00001';
    
    if (existingStudents.length > 0) {
      // Sort by the ID to find the true highest ID across all schools
      const sortedIds = existingStudents
        .map(s => s.studentId)
        .filter(id => id && id.match(/^[A-Z]{2}\d{5}$/))
        .sort((a, b) => {
          const lettersA = a.slice(0, 2);
          const lettersB = b.slice(0, 2);
          if (lettersA !== lettersB) {
            return lettersA.localeCompare(lettersB);
          }
          return parseInt(a.slice(2)) - parseInt(b.slice(2));
        });

      if (sortedIds.length > 0) {
        const lastId = sortedIds[sortedIds.length - 1];
        const letters = lastId.slice(0, 2);
        const number = parseInt(lastId.slice(2));
        
        if (number < 99999) {
          nextStudentId = letters + (number + 1).toString().padStart(5, '0');
        } else {
          // Move to next letter combination
          const firstLetter = letters.charAt(0);
          const secondLetter = letters.charAt(1);
          
          if (secondLetter < 'Z') {
            const nextSecondLetter = String.fromCharCode(secondLetter.charCodeAt(0) + 1);
            nextStudentId = firstLetter + nextSecondLetter + '00001';
          } else if (firstLetter < 'Z') {
            const nextFirstLetter = String.fromCharCode(firstLetter.charCodeAt(0) + 1);
            nextStudentId = nextFirstLetter + 'A00001';
          } else {
            throw new Error('Student ID space exhausted');
          }
        }
      }
    }

    // Double-check for uniqueness and retry if needed
    let attempts = 0;
    while (attempts < 100) {
      const existing = await db
        .select({ studentId: students.studentId })
        .from(students)
        .where(eq(students.studentId, nextStudentId))
        .limit(1);

      if (existing.length === 0) {
        break; // ID is unique, we can use it
      }

      // If ID exists, increment and try again
      const letters = nextStudentId.slice(0, 2);
      const number = parseInt(nextStudentId.slice(2));
      
      if (number < 99999) {
        nextStudentId = letters + (number + 1).toString().padStart(5, '0');
      } else {
        // Move to next letter combination
        const firstLetter = letters.charAt(0);
        const secondLetter = letters.charAt(1);
        
        if (secondLetter < 'Z') {
          const nextSecondLetter = String.fromCharCode(secondLetter.charCodeAt(0) + 1);
          nextStudentId = firstLetter + nextSecondLetter + '00001';
        } else if (firstLetter < 'Z') {
          const nextFirstLetter = String.fromCharCode(firstLetter.charCodeAt(0) + 1);
          nextStudentId = nextFirstLetter + 'A00001';
        } else {
          throw new Error('Student ID space exhausted');
        }
      }
      
      attempts++;
    }

    const [newStudent] = await db.insert(students).values({
      ...student,
      studentId: nextStudentId
    }).returning();
    return newStudent;
  }

  async updateStudent(id: string, student: Partial<InsertStudent>): Promise<Student> {
    const [updatedStudent] = await db.update(students).set(student).where(eq(students.id, id)).returning();
    return updatedStudent;
  }

  async deleteStudent(id: string): Promise<void> {
    await db.delete(slotAssignments).where(eq(slotAssignments.studentId, id));
    await db.delete(studentQualifications).where(eq(studentQualifications.studentId, id));
    await db.delete(students).where(eq(students.id, id));
  }

  async addStudentQualification(studentQualification: InsertStudentQualification): Promise<StudentQualification> {
    const [newQualification] = await db.insert(studentQualifications).values(studentQualification).returning();
    return newQualification;
  }

  async removeStudentQualification(studentId: string, qualificationId: string): Promise<void> {
    await db.delete(studentQualifications).where(
      and(
        eq(studentQualifications.studentId, studentId),
        eq(studentQualifications.qualificationId, qualificationId)
      )
    );
  }

  // Timetable operations
  async getTimetablesBySchoolId(schoolId: string): Promise<Timetable[]> {
    return await db.select().from(timetables).where(eq(timetables.schoolId, schoolId)).orderBy(desc(timetables.createdAt));
  }

  async getAllTimetables(): Promise<any[]> {
    const allTimetables = await db
      .select({
        timetable: timetables,
        school: schools,
        venue: venues,
        examiner: users,
      })
      .from(timetables)
      .innerJoin(schools, eq(timetables.schoolId, schools.id))
      .innerJoin(venues, eq(timetables.venueId, venues.id))
      .leftJoin(users, eq(timetables.examinerId, users.id))
      .orderBy(desc(timetables.createdAt));

    return allTimetables.map(({ timetable, school, venue, examiner }) => ({
      ...timetable,
      school,
      venue,
      examiner: examiner ? {
        id: examiner.id,
        firstName: examiner.firstName,
        lastName: examiner.lastName,
        email: examiner.email,
        phone: '', // Users table doesn't have phone, keeping empty for compatibility
      } : null,
    }));
  }

  async getTimetableById(id: string): Promise<any | undefined> {
    const result = await db
      .select({
        timetable: timetables,
        school: schools,
        venue: venues,
        examiner: users,
      })
      .from(timetables)
      .innerJoin(schools, eq(timetables.schoolId, schools.id))
      .innerJoin(venues, eq(timetables.venueId, venues.id))
      .leftJoin(users, eq(timetables.examinerId, users.id))
      .where(eq(timetables.id, id));

    if (result.length === 0) {
      return undefined;
    }

    const { timetable, school, venue, examiner } = result[0];
    
    return {
      ...timetable,
      school,
      venue,
      examiner: examiner ? {
        id: examiner.id,
        firstName: examiner.firstName,
        lastName: examiner.lastName,
        email: examiner.email,
        phone: '', // Users table doesn't have phone, keeping empty for compatibility
      } : null,
    };
  }

  async createTimetable(timetable: InsertTimetable): Promise<Timetable> {
    const [newTimetable] = await db.insert(timetables).values(timetable).returning();
    return newTimetable;
  }

  async updateTimetable(id: string, timetable: Partial<InsertTimetable>): Promise<Timetable> {
    const [updatedTimetable] = await db.update(timetables).set({
      ...timetable,
      updatedAt: new Date(),
    }).where(eq(timetables.id, id)).returning();
    return updatedTimetable;
  }

  async updateTimetableCashback(id: string, cashbackData: {
    subjectToCashback: boolean;
    cashbackPercentage: number;
    cashbackAmount: number;
    balanceAfterCashback: number;
  }): Promise<Timetable> {
    const [updatedTimetable] = await db.update(timetables).set({
      subjectToCashback: cashbackData.subjectToCashback,
      cashbackPercentage: cashbackData.cashbackPercentage,
      cashbackAmount: cashbackData.cashbackAmount,
      balanceAfterCashback: cashbackData.balanceAfterCashback,
      updatedAt: new Date(),
    }).where(eq(timetables.id, id)).returning();
    return updatedTimetable;
  }

  async deleteTimetable(id: string): Promise<void> {
    await db.delete(slotAssignments).where(
      eq(slotAssignments.slotId, 
        db.select({ id: timeSlots.id }).from(timeSlots).where(eq(timeSlots.timetableId, id))
      )
    );
    await db.delete(timeSlots).where(eq(timeSlots.timetableId, id));
    await db.delete(timetables).where(eq(timetables.id, id));
  }

  // Time slot operations
  async getTimeSlotsByTimetableId(timetableId: string): Promise<(TimeSlot & { assignments: (SlotAssignment & { student: Student; qualification: Qualification })[] })[]> {
    const slots = await db.select().from(timeSlots).where(eq(timeSlots.timetableId, timetableId)).orderBy(asc(timeSlots.sortOrder));
    
    const slotsWithAssignments = await Promise.all(
      slots.map(async (slot) => {
        const assignments = await db
          .select({
            id: slotAssignments.id,
            slotId: slotAssignments.slotId,
            studentId: slotAssignments.studentId,
            qualificationId: slotAssignments.qualificationId,
            sequenceOrder: slotAssignments.sequenceOrder,
            assignedAt: slotAssignments.assignedAt,
            student: students,
            qualification: qualifications,
          })
          .from(slotAssignments)
          .innerJoin(students, eq(slotAssignments.studentId, students.id))
          .innerJoin(qualifications, eq(slotAssignments.qualificationId, qualifications.id))
          .where(eq(slotAssignments.slotId, slot.id))
          .orderBy(asc(slotAssignments.sequenceOrder));
        
        return {
          ...slot,
          assignments,
        };
      })
    );
    
    return slotsWithAssignments;
  }

  async createTimeSlot(timeSlot: InsertTimeSlot): Promise<TimeSlot> {
    // Get the timetable to check start time
    const [timetable] = await db.select().from(timetables).where(eq(timetables.id, timeSlot.timetableId));
    if (!timetable) {
      throw new Error("Timetable not found");
    }

    // Calculate the correct start time based on previous slots
    const calculatedStartTime = await this.calculateSlotStartTime(timeSlot.timetableId, timeSlot.dayNumber || 1, timeSlot.sortOrder, timetable.startTime);
    
    const slotWithStartTime = {
      ...timeSlot,
      startTime: calculatedStartTime,
    };

    const [newSlot] = await db.insert(timeSlots).values(slotWithStartTime).returning();
    
    // Recalculate start times for all subsequent slots in this day
    await this.recalculateSlotStartTimes(timeSlot.timetableId, timeSlot.dayNumber || 1);
    
    return newSlot;
  }

  private async calculateSlotStartTime(timetableId: string, dayNumber: number, sortOrder: number, timetableStartTime: string): Promise<string> {
    // Get all slots for this day that come before this sort order
    const previousSlots = await db
      .select()
      .from(timeSlots)
      .where(and(
        eq(timeSlots.timetableId, timetableId),
        eq(timeSlots.dayNumber, dayNumber),
        sql`${timeSlots.sortOrder} < ${sortOrder}`
      ))
      .orderBy(asc(timeSlots.sortOrder));

    if (previousSlots.length === 0) {
      // This is the first slot of the day, use timetable start time
      return timetableStartTime;
    }

    // Calculate start time based on previous slots
    let currentTime = this.parseTime(timetableStartTime);
    
    for (const slot of previousSlots) {
      currentTime += slot.duration;
    }

    return this.formatTime(currentTime);
  }

  private async recalculateSlotStartTimes(timetableId: string, dayNumber: number): Promise<void> {
    // Get timetable start time
    const [timetable] = await db.select().from(timetables).where(eq(timetables.id, timetableId));
    if (!timetable) return;

    // Get all slots for this day ordered by sort order
    const daySlots = await db
      .select()
      .from(timeSlots)
      .where(and(
        eq(timeSlots.timetableId, timetableId),
        eq(timeSlots.dayNumber, dayNumber)
      ))
      .orderBy(asc(timeSlots.sortOrder));

    let currentTime = this.parseTime(timetable.startTime);

    // Update start times for all slots
    for (const slot of daySlots) {
      const newStartTime = this.formatTime(currentTime);
      
      if (slot.startTime !== newStartTime) {
        await db
          .update(timeSlots)
          .set({ startTime: newStartTime })
          .where(eq(timeSlots.id, slot.id));
      }
      
      currentTime += slot.duration;
    }
  }

  private parseTime(timeString: string): number {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private formatTime(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  }

  async updateTimeSlot(id: string, timeSlot: Partial<InsertTimeSlot>): Promise<TimeSlot> {
    const [updatedSlot] = await db.update(timeSlots).set(timeSlot).where(eq(timeSlots.id, id)).returning();
    return updatedSlot;
  }

  async deleteTimeSlot(id: string): Promise<void> {
    await db.delete(slotAssignments).where(eq(slotAssignments.slotId, id));
    await db.delete(timeSlots).where(eq(timeSlots.id, id));
  }

  // Slot assignment operations
  async createSlotAssignment(assignment: InsertSlotAssignment): Promise<SlotAssignment> {
    // Check if student is already assigned to this slot
    const existingAssignment = await db
      .select()
      .from(slotAssignments)
      .where(and(eq(slotAssignments.slotId, assignment.slotId), eq(slotAssignments.studentId, assignment.studentId)))
      .limit(1);
    
    if (existingAssignment.length > 0) {
      throw new Error("Student is already assigned to this slot");
    }
    
    let targetSequenceOrder: number;
    
    if (assignment.sequenceOrder && assignment.sequenceOrder > 0) {
      // If a specific sequence order is provided, use it and resequence existing assignments
      targetSequenceOrder = assignment.sequenceOrder;
      
      // Increment sequence order for all assignments at or after the target position
      await db
        .update(slotAssignments)
        .set({ sequenceOrder: sql`sequence_order + 1` })
        .where(and(
          eq(slotAssignments.slotId, assignment.slotId),
          gte(slotAssignments.sequenceOrder, targetSequenceOrder)
        ));
    } else {
      // Get the next sequence order for this slot (starting from 1)
      const maxSequence = await db
        .select({ maxOrder: sql<number>`COALESCE(MAX(sequence_order), 0)` })
        .from(slotAssignments)
        .where(eq(slotAssignments.slotId, assignment.slotId));
      
      targetSequenceOrder = (maxSequence[0]?.maxOrder ?? 0) + 1;
    }
    
    const [newAssignment] = await db.insert(slotAssignments).values({
      ...assignment,
      sequenceOrder: targetSequenceOrder,
    }).returning();
    
    // Recalculate timetable durations and start times after assignment
    await this.recalculateTimetableTimings(assignment.slotId);
    
    // Recalculate timetable fees
    await this.recalculateTimetableFees(assignment.slotId);
    
    return newAssignment;
  }

  async removeSlotAssignment(slotId: string, studentId: string): Promise<void> {
    // Get the sequence order of the student being removed
    const [removedAssignment] = await db
      .select({ sequenceOrder: slotAssignments.sequenceOrder })
      .from(slotAssignments)
      .where(and(
        eq(slotAssignments.slotId, slotId),
        eq(slotAssignments.studentId, studentId)
      ))
      .limit(1);
    
    // Delete the assignment
    await db.delete(slotAssignments).where(
      and(
        eq(slotAssignments.slotId, slotId),
        eq(slotAssignments.studentId, studentId)
      )
    );
    
    // Normalize sequence orders to ensure proper sequential numbering
    await this.normalizeSlotSequence(slotId);
    
    // Recalculate timetable durations and start times after removal
    await this.recalculateTimetableTimings(slotId);
    
    // Recalculate timetable fees
    await this.recalculateTimetableFees(slotId);
  }

  async reorderStudentsInSlot(slotId: string, studentSequences: { studentId: string; sequenceOrder: number }[]): Promise<void> {
    // Update sequence orders for all students in the slot
    for (const { studentId, sequenceOrder } of studentSequences) {
      await db
        .update(slotAssignments)
        .set({ sequenceOrder })
        .where(and(eq(slotAssignments.slotId, slotId), eq(slotAssignments.studentId, studentId)));
    }
  }

  // Utility function to normalize sequence orders in a slot (ensure sequential numbering starting from 1)
  async normalizeSlotSequence(slotId: string): Promise<void> {
    // Get all assignments in the slot ordered by current sequence
    const assignments = await db
      .select({ id: slotAssignments.id, studentId: slotAssignments.studentId })
      .from(slotAssignments)
      .where(eq(slotAssignments.slotId, slotId))
      .orderBy(asc(slotAssignments.sequenceOrder));
    
    // Update each assignment with proper sequential numbering
    for (let i = 0; i < assignments.length; i++) {
      await db
        .update(slotAssignments)
        .set({ sequenceOrder: i + 1 })
        .where(and(
          eq(slotAssignments.slotId, slotId),
          eq(slotAssignments.studentId, assignments[i].studentId)
        ));
    }
  }

  async reorderTimetableSlots(timetableId: string, slotOrders: { slotId: string; sortOrder: number }[]): Promise<void> {
    // Use a transaction to update all slot orders atomically
    await db.transaction(async (tx) => {
      for (const { slotId, sortOrder } of slotOrders) {
        await tx
          .update(timeSlots)
          .set({ sortOrder })
          .where(eq(timeSlots.id, slotId));
      }
    });

    // Recalculate timetable timings after reordering
    if (slotOrders.length > 0) {
      await this.recalculateTimetableTimings(slotOrders[0].slotId);
    }
  }

  async getUnassignedStudentsByTimetable(schoolId: string, timetableId: string): Promise<(Student & { qualifications: StudentQualification[]; assignmentCount: number })[]> {
    // Get all ACTIVE students for the school - students can be assigned to multiple slots
    // so we return all students, allowing them to be assigned to multiple exams
    // Only show active students in the timetable builder
    const studentsWithQuals = await this.getStudentsBySchoolId(schoolId, false); // false = only active students
    
    // Get assignment counts for all students in this timetable
    const assignmentCounts = await db
      .select({
        studentId: slotAssignments.studentId,
        assignmentCount: sql<number>`count(*)`.as('assignmentCount')
      })
      .from(slotAssignments)
      .innerJoin(timeSlots, eq(slotAssignments.slotId, timeSlots.id))
      .where(eq(timeSlots.timetableId, timetableId))
      .groupBy(slotAssignments.studentId);

    const assignmentCountMap = new Map();
    assignmentCounts.forEach(row => {
      assignmentCountMap.set(row.studentId, row.assignmentCount);
    });

    // Add assignment counts to student data
    return studentsWithQuals.map(student => ({
      ...student,
      assignmentCount: assignmentCountMap.get(student.id) || 0
    }));
  }

  // Dynamic fee recalculation
  async recalculateTimetableFees(slotId: string): Promise<void> {
    // Get the slot and its timetable
    const [slot] = await db.select().from(timeSlots).where(eq(timeSlots.id, slotId));
    if (!slot) return;

    // Get all exam slots for this timetable with their assignments and qualifications
    const examSlots = await db
      .select({
        slot: timeSlots,
        assignment: slotAssignments,
        qualification: qualifications,
      })
      .from(timeSlots)
      .leftJoin(slotAssignments, eq(timeSlots.id, slotAssignments.slotId))
      .leftJoin(qualifications, eq(timeSlots.qualificationId, qualifications.id))
      .where(and(
        eq(timeSlots.timetableId, slot.timetableId),
        eq(timeSlots.type, "exam")
      ));

    // Calculate total fees
    let totalFees = 0;
    const processedAssignments = new Set<string>();

    for (const row of examSlots) {
      if (row.assignment && row.qualification && !processedAssignments.has(row.assignment.id)) {
        totalFees += row.qualification.examFee;
        processedAssignments.add(row.assignment.id);
      }
    }

    // Update timetable with total fees
    await db
      .update(timetables)
      .set({ totalFees })
      .where(eq(timetables.id, slot.timetableId));
  }

  // Dynamic timing recalculation
  async recalculateTimetableTimings(slotId: string): Promise<void> {
    // Get the slot and its timetable
    const [slot] = await db.select().from(timeSlots).where(eq(timeSlots.id, slotId));
    if (!slot) return;

    // Get the timetable to use its start time
    const [timetable] = await db.select().from(timetables).where(eq(timetables.id, slot.timetableId));
    if (!timetable) return;

    // Get all slots for this timetable and day with their assignment counts in one query
    const slotsWithCounts = await db
      .select({
        slot: timeSlots,
        assignmentCount: sql<number>`COALESCE(COUNT(${slotAssignments.id}), 0)`.as('assignmentCount'),
      })
      .from(timeSlots)
      .leftJoin(slotAssignments, eq(timeSlots.id, slotAssignments.slotId))
      .where(and(
        eq(timeSlots.timetableId, slot.timetableId),
        eq(timeSlots.dayNumber, slot.dayNumber)
      ))
      .groupBy(timeSlots.id)
      .orderBy(asc(timeSlots.sortOrder));

    if (slotsWithCounts.length === 0) return;

    // Start with timetable's start time for the first slot of each day
    let currentTime = timetable.startTime || "09:00";
    let totalDuration = 0;
    const updates: Array<{ id: string; startTime: string; duration: number }> = [];

    // Get all unique qualification IDs to fetch them in a single query
    const qualificationIds = slotsWithCounts
      .filter(({ slot }) => slot.type === "exam" && slot.qualificationId)
      .map(({ slot }) => slot.qualificationId!);
    
    const qualificationsMap = new Map();
    if (qualificationIds.length > 0) {
      const qualificationsList = await db.select()
        .from(qualifications)
        .where(inArray(qualifications.id, qualificationIds));
      qualificationsList.forEach(q => qualificationsMap.set(q.id, q));
    }

    // Calculate all slots' durations and start times
    for (const { slot: currentSlot, assignmentCount } of slotsWithCounts) {
      let newDuration = currentSlot.duration;
      
      if (currentSlot.type === "exam") {
        const studentCount = Number(assignmentCount) || 0;
        if (studentCount === 0) {
          newDuration = 0; // No students = no duration
        } else {
          const qualification = qualificationsMap.get(currentSlot.qualificationId);
          const breakpoint = qualification?.studentQuantityBreakpoint || 3;
          const maxDuration = qualification?.maxDuration || 30;
          
          // New duration system: if student count <= breakpoint, use base duration; if > breakpoint, use max duration
          if (studentCount <= breakpoint) {
            newDuration = currentSlot.baseDuration;
          } else {
            newDuration = maxDuration;
          }
        }
      }

      updates.push({
        id: currentSlot.id,
        startTime: currentTime,
        duration: newDuration,
      });

      totalDuration += newDuration;
      
      // Calculate next start time
      const [hours, minutes] = currentTime.split(':').map(Number);
      const totalMinutes = hours * 60 + minutes + newDuration;
      const newHours = Math.floor(totalMinutes / 60);
      const newMinutes = totalMinutes % 60;
      currentTime = `${newHours.toString().padStart(2, '0')}:${newMinutes.toString().padStart(2, '0')}`;
    }

    // Batch update all slots
    await Promise.all([
      ...updates.map(update =>
        db.update(timeSlots)
          .set({
            startTime: update.startTime,
            duration: update.duration,
          })
          .where(eq(timeSlots.id, update.id))
      ),
      // Update timetable total duration
      db.update(timetables)
        .set({ 
          totalDuration,
          updatedAt: new Date() 
        })
        .where(eq(timetables.id, slot.timetableId))
    ]);
  }

  // Approval operations
  async getTimetablesPendingApproval(): Promise<Timetable[]> {
    return await db.select().from(timetables).where(eq(timetables.status, "pending_approval")).orderBy(desc(timetables.createdAt));
  }

  async approveTimetable(id: string, approvedById: string): Promise<Timetable> {
    // Get timetable and school to calculate payment due date
    const [timetable] = await db.select().from(timetables).where(eq(timetables.id, id));
    if (!timetable) throw new Error("Timetable not found");
    
    const [school] = await db.select().from(schools).where(eq(schools.id, timetable.schoolId));
    if (!school) throw new Error("School not found");

    // Calculate payment due date based on school's payment terms
    const examDate = new Date(timetable.startDate);
    const paymentDueDate = new Date(examDate);
    paymentDueDate.setDate(paymentDueDate.getDate() - (school.paymentTermsDays || 30));

    const [updatedTimetable] = await db.update(timetables).set({
      status: "approved",
      paymentStatus: "due",
      paymentDueDate: paymentDueDate.toISOString().split('T')[0],
      approvedById,
      updatedAt: new Date(),
    }).where(eq(timetables.id, id)).returning();
    return updatedTimetable;
  }

  async updateTimetableStatusEnum(id: string, status: "draft" | "pending_approval" | "approved" | "rejected" | "examiner_assigned" | "assessed" | "completed"): Promise<Timetable> {
    const [updatedTimetable] = await db.update(timetables).set({
      status,
      updatedAt: new Date(),
    }).where(eq(timetables.id, id)).returning();
    return updatedTimetable;
  }

  async updatePaymentStatus(id: string, paymentStatus: "due" | "overdue" | "paid"): Promise<Timetable> {
    const [updatedTimetable] = await db.update(timetables).set({
      paymentStatus,
      updatedAt: new Date(),
    }).where(eq(timetables.id, id)).returning();
    return updatedTimetable;
  }

  async calculatePaymentStatuses(): Promise<void> {
    // Get all approved timetables with due payment status
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const overdueQuery = db.update(timetables)
      .set({ paymentStatus: "overdue" })
      .where(
        and(
          eq(timetables.paymentStatus, "due"),
          sql`payment_due_date < ${today.toISOString().split('T')[0]}`
        )
      );
    
    await overdueQuery;
  }

  async rejectTimetable(id: string, rejectionReason: string): Promise<Timetable> {
    const [updatedTimetable] = await db.update(timetables).set({
      status: "rejected",
      rejectionReason,
      updatedAt: new Date(),
    }).where(eq(timetables.id, id)).returning();
    return updatedTimetable;
  }

  // Examiner operations
  async getAllExaminers(): Promise<Examiner[]> {
    return await db.select().from(examiners).where(eq(examiners.isActive, true)).orderBy(asc(examiners.lastName), asc(examiners.firstName));
  }

  async createExaminer(examiner: InsertExaminer): Promise<Examiner> {
    const [newExaminer] = await db.insert(examiners).values(examiner).returning();
    return newExaminer;
  }

  async updateExaminer(id: string, examiner: Partial<InsertExaminer>): Promise<Examiner> {
    console.log("Storage updateExaminer - ID:", id);
    console.log("Storage updateExaminer - Data:", examiner);
    
    // Check if examiner exists first
    const existing = await db.select().from(examiners).where(eq(examiners.id, id)).limit(1);
    if (existing.length === 0) {
      throw new Error(`Examiner with ID ${id} not found`);
    }
    
    const [updated] = await db
      .update(examiners)
      .set({ ...examiner, updatedAt: new Date() })
      .where(eq(examiners.id, id))
      .returning();
      
    console.log("Storage updateExaminer - Updated:", updated);
    return updated;
  }

  async deleteExaminer(id: string): Promise<void> {
    console.log("Storage deleteExaminer - ID:", id);
    
    // Check if examiner exists first
    const existing = await db.select().from(examiners).where(eq(examiners.id, id)).limit(1);
    if (existing.length === 0) {
      throw new Error(`Examiner with ID ${id} not found`);
    }
    
    const result = await db.update(examiners).set({ isActive: false, updatedAt: new Date() }).where(eq(examiners.id, id));
    console.log("Storage deleteExaminer - Success, rows affected:", result.rowCount);
  }

  async getExaminerByEmail(email: string): Promise<Examiner | null> {
    const result = await db.select().from(examiners).where(eq(examiners.email, email)).limit(1);
    return result[0] || null;
  }

  async assignExaminerToTimetable(timetableId: string, userId: string, numberOfDays: number): Promise<Timetable> {
    console.log("Storage assignExaminer - Timetable ID:", timetableId);
    console.log("Storage assignExaminer - User ID:", userId);
    console.log("Storage assignExaminer - Number of days:", numberOfDays);
    
    // Check if user exists and has examiner role
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) {
      throw new Error('User not found');
    }
    console.log("Storage assignExaminer - User found:", user.email);

    // Check if user has examiner role
    const userRoles = await this.getUserRoles(userId);
    const allRoles = [user.role, ...userRoles.map(ur => ur.role)];
    console.log("Storage assignExaminer - User roles:", allRoles);
    
    if (!allRoles.includes("examiner")) {
      throw new Error('User does not have examiner role');
    }

    // Use user's daily rate (new user-based system)
    const dailyRate = user.dailyRate || 0;
    console.log("Storage assignExaminer - User daily rate:", dailyRate);

    // Calculate examiner cost using their daily rate
    const examinerCost = dailyRate * numberOfDays;
    console.log("Storage assignExaminer - Calculated cost:", examinerCost);

    const [updated] = await db
      .update(timetables)
      .set({ 
        examinerId: userId, // Use user ID directly
        examinerCost,
        status: 'examiner_assigned',
        updatedAt: new Date() 
      })
      .where(eq(timetables.id, timetableId))
      .returning();
      
    console.log("Storage assignExaminer - Updated successfully");
    return updated;
  }

  async getTimetablesForExaminer(userId: string): Promise<any[]> {
    // Get timetables assigned to this user as examiner (user-based system)
    const result = await db
      .select({
        id: timetables.id,
        name: timetables.name,
        startDate: timetables.startDate,
        startTime: timetables.startTime,
        numberOfDays: timetables.numberOfDays,
        status: timetables.status,
        createdAt: timetables.createdAt,
        schoolName: schools.name,
        venueName: venues.name,
      })
      .from(timetables)
      .leftJoin(schools, eq(timetables.schoolId, schools.id))
      .leftJoin(venues, eq(timetables.venueId, venues.id))
      .where(eq(timetables.examinerId, userId))
      .orderBy(desc(timetables.createdAt));

    return result;
  }

  async getAllTimetablesWithDetails(): Promise<any[]> {
    const result = await db
      .select({
        id: timetables.id,
        name: timetables.name,
        startDate: timetables.startDate,
        startTime: timetables.startTime,
        numberOfDays: timetables.numberOfDays,
        status: timetables.status,
        paymentStatus: timetables.paymentStatus,
        paymentDueDate: timetables.paymentDueDate,
        totalFees: timetables.totalFees,
        examinerCost: timetables.examinerCost,
        createdAt: timetables.createdAt,
        schoolName: schools.name,
        schoolOwner: sql<string>`${users.firstName} || ' ' || ${users.lastName}`,
        venueName: venues.name,
        examinerName: sql<string>`COALESCE(examiner_users.first_name || ' ' || examiner_users.last_name, NULL)`,
        subjectToCashback: timetables.subjectToCashback,
        cashbackPercentage: timetables.cashbackPercentage,
        cashbackAmount: timetables.cashbackAmount,
        balanceAfterCashback: timetables.balanceAfterCashback,
      })
      .from(timetables)
      .leftJoin(schools, eq(timetables.schoolId, schools.id))
      .leftJoin(users, eq(schools.ownerId, users.id))
      .leftJoin(venues, eq(timetables.venueId, venues.id))
      .leftJoin(sql`users as examiner_users`, sql`${timetables.examinerId} = examiner_users.id`)
      .orderBy(desc(timetables.createdAt));

    return result;
  }

  async getStudentWithExamHistory(studentId: string, userId: string): Promise<any> {
    // First verify the user has access to this student
    const user = await this.getUser(userId);
    let school;
    
    if (user?.role === "system_admin") {
      // System admin can view any student
      school = null;
    } else {
      school = await this.getSchoolByOwnerId(userId);
      if (!school) return null;
    }

    // Get student with school info
    const [student] = await db
      .select({
        id: students.id,
        studentId: students.studentId,
        firstName: students.firstName,
        lastName: students.lastName,
        dateOfBirth: students.dateOfBirth,
        email: students.email,
        phone: students.phone,
        isActive: students.isActive,
        schoolName: schools.name,
      })
      .from(students)
      .leftJoin(schools, eq(students.schoolId, schools.id))
      .where(
        and(
          eq(students.id, studentId),
          // If not system admin, restrict to their school
          school ? eq(students.schoolId, school.id) : sql`true`
        )
      );

    if (!student) return null;

    // Get student qualifications
    const qualifications = await db
      .select({
        level: studentQualifications.level,
        genre: studentQualifications.genre,
      })
      .from(studentQualifications)
      .where(eq(studentQualifications.studentId, studentId));

    // Get exam history from slot assignments - import qualifications table properly
    const { qualifications: qualTable, studentResults } = await import('@shared/schema');
    const examHistory = await db
      .select({
        id: slotAssignments.id,
        qualificationLevel: qualTable.level,
        qualificationGenre: qualTable.genre,
        examDate: timetables.startDate,
        dayNumber: timeSlots.dayNumber,
        examinerName: sql<string>`COALESCE(CONCAT(${users.firstName}, ' ', ${users.lastName}), 'Not assigned')`,
        timetableName: timetables.name,
        schoolName: schools.name,
        totalMarks: sql<number | null>`
          CASE 
            WHEN ${studentResults.status} = 'verified' THEN ${studentResults.totalMarks}
            ELSE NULL
          END
        `,
        finalGrade: sql<string | null>`
          CASE 
            WHEN ${studentResults.status} = 'verified' THEN ${studentResults.finalGrade}
            ELSE NULL
          END
        `,
        isAbsent: sql<boolean | null>`
          CASE 
            WHEN ${studentResults.status} = 'verified' THEN ${studentResults.isAbsent}
            ELSE NULL
          END
        `,
        isFinalized: sql<boolean | null>`
          CASE 
            WHEN ${studentResults.status} = 'verified' THEN ${studentResults.isFinalized}
            ELSE NULL
          END
        `,
        resultStatus: studentResults.status,
        status: sql<string>`
          CASE 
            WHEN ${timetables.status} = 'completed' THEN 'completed'
            WHEN ${timetables.status} IN ('approved', 'examiner_assigned', 'assessed') THEN 'scheduled'
            ELSE 'cancelled'
          END
        `,
      })
      .from(slotAssignments)
      .innerJoin(timeSlots, eq(slotAssignments.slotId, timeSlots.id))
      .innerJoin(timetables, eq(timeSlots.timetableId, timetables.id))
      .innerJoin(qualTable, eq(slotAssignments.qualificationId, qualTable.id))
      .innerJoin(schools, eq(timetables.schoolId, schools.id))
      .leftJoin(users, eq(timetables.examinerId, users.id))
      .leftJoin(studentResults, eq(studentResults.slotAssignmentId, slotAssignments.id))
      .where(eq(slotAssignments.studentId, studentId))
      .orderBy(desc(timetables.startDate));

    // Get transfer history for this student
    const transferHistory = await db
      .select({
        id: studentTransfers.id,
        transferCode: studentTransfers.transferCode,
        status: studentTransfers.status,
        requestDate: studentTransfers.requestDate,
        responseDate: studentTransfers.responseDate,
        notes: studentTransfers.notes,
        fromSchoolName: sql<string>`from_schools.name`,
        toSchoolName: sql<string>`to_schools.name`,
        respondedByName: sql<string>`COALESCE(CONCAT(${users.firstName}, ' ', ${users.lastName}), 'System')`,
      })
      .from(studentTransfers)
      .leftJoin(sql`schools as from_schools`, sql`${studentTransfers.fromSchoolId} = from_schools.id`)
      .leftJoin(sql`schools as to_schools`, sql`${studentTransfers.toSchoolId} = to_schools.id`)
      .leftJoin(users, eq(studentTransfers.respondedBy, users.id))
      .where(eq(studentTransfers.studentId, studentId))
      .orderBy(desc(studentTransfers.requestDate));

    return {
      ...student,
      school: {
        name: student.schoolName,
      },
      qualifications,
      examHistory,
      transferHistory,
    };
  }

  // Student transfer operations
  async generateTransferCode(): Promise<string> {
    // Generate a random 8-character code using letters and numbers
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    
    // Check if code already exists and regenerate if necessary
    const existing = await db.select().from(studentTransfers).where(eq(studentTransfers.transferCode, code)).limit(1);
    if (existing.length > 0) {
      return this.generateTransferCode(); // Recursively generate new code
    }
    
    return code;
  }

  async createStudentTransfer(transfer: InsertStudentTransfer): Promise<StudentTransfer> {
    const transferCode = await this.generateTransferCode();
    const [newTransfer] = await db.insert(studentTransfers).values({
      ...transfer,
      transferCode,
    }).returning();
    return newTransfer;
  }

  async getStudentTransferByCode(code: string): Promise<(StudentTransfer & { student: Student; fromSchool: School; toSchool?: School }) | null> {
    // Get the transfer first
    const [transfer] = await db
      .select()
      .from(studentTransfers)
      .where(eq(studentTransfers.transferCode, code))
      .limit(1);

    if (!transfer) return null;

    // Get the student
    const [student] = await db
      .select()
      .from(students)
      .where(eq(students.id, transfer.studentId));

    // Get the from school
    const [fromSchool] = await db
      .select()
      .from(schools)
      .where(eq(schools.id, transfer.fromSchoolId));

    // Get the to school if it exists
    let toSchool = undefined;
    if (transfer.toSchoolId) {
      const [toSchoolResult] = await db
        .select()
        .from(schools)
        .where(eq(schools.id, transfer.toSchoolId));
      toSchool = toSchoolResult;
    }

    return {
      ...transfer,
      student,
      fromSchool,
      toSchool,
    };
  }

  async getAllStudentTransfers(): Promise<(StudentTransfer & { student: Student; fromSchool: School; toSchool?: School })[]> {
    const transfers = await db.select().from(studentTransfers).orderBy(desc(studentTransfers.requestDate));
    
    const results = [];
    for (const transfer of transfers) {
      // Get student
      const [student] = await db.select().from(students).where(eq(students.id, transfer.studentId));
      
      // Get from school
      const [fromSchool] = await db.select().from(schools).where(eq(schools.id, transfer.fromSchoolId));
      
      // Get to school if exists
      let toSchool = undefined;
      if (transfer.toSchoolId) {
        const [toSchoolResult] = await db.select().from(schools).where(eq(schools.id, transfer.toSchoolId));
        toSchool = toSchoolResult;
      }
      
      results.push({
        ...transfer,
        student,
        fromSchool,
        toSchool,
      });
    }
    
    return results;
  }

  async updateStudentTransfer(id: string, updates: Partial<InsertStudentTransfer>): Promise<StudentTransfer> {
    const [updatedTransfer] = await db
      .update(studentTransfers)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(studentTransfers.id, id))
      .returning();
    return updatedTransfer;
  }

  async processTransferApproval(transferId: string, toSchoolId: string, respondedBy: string, approved: boolean, notes?: string): Promise<StudentTransfer> {
    const status = approved ? "approved" : "rejected";
    
    // Update the transfer record
    const [updatedTransfer] = await db
      .update(studentTransfers)
      .set({
        status,
        toSchoolId: approved ? toSchoolId : null,
        responseDate: new Date(),
        respondedBy,
        notes,
        updatedAt: new Date(),
      })
      .where(eq(studentTransfers.id, transferId))
      .returning();

    // If approved, transfer the student to the new school
    if (approved) {
      await db
        .update(students)
        .set({ schoolId: toSchoolId })
        .where(eq(students.id, updatedTransfer.studentId));
    } else {
      // If rejected, set student as inactive at current school
      await db
        .update(students)
        .set({ isActive: false })
        .where(eq(students.id, updatedTransfer.studentId));
    }

    return updatedTransfer;
  }

  // Payment operations
  async createPayment(payment: InsertPayment): Promise<Payment> {
    const [newPayment] = await db.insert(payments).values(payment).returning();
    return newPayment;
  }

  async getPaymentsByTimetableId(timetableId: string): Promise<Payment[]> {
    return await db
      .select()
      .from(payments)
      .where(eq(payments.timetableId, timetableId))
      .orderBy(desc(payments.paymentDate));
  }

  async getTimetableBalance(timetableId: string): Promise<{ totalFees: number; totalPaid: number; balance: number }> {
    const [timetable] = await db
      .select({ 
        totalFees: timetables.totalFees,
        subjectToCashback: timetables.subjectToCashback,
        cashbackAmount: timetables.cashbackAmount
      })
      .from(timetables)
      .where(eq(timetables.id, timetableId));

    if (!timetable) {
      return { totalFees: 0, totalPaid: 0, balance: 0 };
    }

    // Only count confirmed payments in the balance calculation
    const paymentsResult = await db
      .select({ totalPaid: sql<number>`COALESCE(SUM(amount), 0)` })
      .from(payments)
      .where(and(
        eq(payments.timetableId, timetableId),
        eq(payments.status, "confirmed")
      ));

    const totalPaid = paymentsResult[0]?.totalPaid || 0;
    const totalFees = timetable.totalFees || 0;
    const cashbackAmount = (timetable.subjectToCashback && timetable.cashbackAmount) ? timetable.cashbackAmount : 0;
    
    // Balance = Total Fees - Cashback - Payments Made
    const balance = totalFees - cashbackAmount - totalPaid;

    return {
      totalFees,
      totalPaid,
      balance
    };
  }

  async deletePayment(id: string): Promise<void> {
    await db.delete(payments).where(eq(payments.id, id));
  }

  async confirmPayment(paymentId: string, confirmedById: string): Promise<Payment> {
    const [confirmedPayment] = await db
      .update(payments)
      .set({
        status: "confirmed",
        confirmedById,
        confirmedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(payments.id, paymentId))
      .returning();
    return confirmedPayment;
  }

  async rejectPayment(paymentId: string, confirmedById: string, notes?: string): Promise<Payment> {
    const [rejectedPayment] = await db
      .update(payments)
      .set({
        status: "rejected",
        confirmedById,
        confirmedAt: new Date(),
        notes: notes || null,
        updatedAt: new Date(),
      })
      .where(eq(payments.id, paymentId))
      .returning();
    return rejectedPayment;
  }

  async getPendingPayments(): Promise<Payment[]> {
    return await db
      .select()
      .from(payments)
      .where(eq(payments.status, "pending"))
      .orderBy(desc(payments.createdAt)) as Payment[];
  }

  async getAllPayments(): Promise<Payment[]> {
    return await db
      .select()
      .from(payments)
      .orderBy(desc(payments.createdAt)) as Payment[];
  }

  // Qualification attributes operations (admin only)
  async getAllQualificationLevels(): Promise<QualificationLevel[]> {
    return await db.select().from(qualificationLevels).orderBy(asc(qualificationLevels.sortOrder));
  }

  async createQualificationLevel(level: InsertQualificationLevel): Promise<QualificationLevel> {
    const [newLevel] = await db.insert(qualificationLevels).values(level).returning();
    return newLevel;
  }

  async updateQualificationLevel(id: string, level: Partial<InsertQualificationLevel>): Promise<QualificationLevel> {
    const [updatedLevel] = await db
      .update(qualificationLevels)
      .set({ ...level, updatedAt: new Date() })
      .where(eq(qualificationLevels.id, id))
      .returning();
    return updatedLevel;
  }

  async deleteQualificationLevel(id: string): Promise<void> {
    await db.delete(qualificationLevels).where(eq(qualificationLevels.id, id));
  }

  async getAllQualificationGenres(): Promise<QualificationGenre[]> {
    return await db.select().from(qualificationGenres).orderBy(asc(qualificationGenres.sortOrder));
  }

  async createQualificationGenre(genre: InsertQualificationGenre): Promise<QualificationGenre> {
    const [newGenre] = await db.insert(qualificationGenres).values(genre).returning();
    return newGenre;
  }

  async updateQualificationGenre(id: string, genre: Partial<InsertQualificationGenre>): Promise<QualificationGenre> {
    const [updatedGenre] = await db
      .update(qualificationGenres)
      .set({ ...genre, updatedAt: new Date() })
      .where(eq(qualificationGenres.id, id))
      .returning();
    return updatedGenre;
  }

  async deleteQualificationGenre(id: string): Promise<void> {
    await db.delete(qualificationGenres).where(eq(qualificationGenres.id, id));
  }

  async getAllQualificationAssessmentTypes(): Promise<QualificationAssessmentType[]> {
    return await db.select().from(qualificationAssessmentTypes).orderBy(asc(qualificationAssessmentTypes.sortOrder));
  }

  async createQualificationAssessmentType(type: InsertQualificationAssessmentType): Promise<QualificationAssessmentType> {
    const [newType] = await db.insert(qualificationAssessmentTypes).values(type).returning();
    return newType;
  }

  async updateQualificationAssessmentType(id: string, type: Partial<InsertQualificationAssessmentType>): Promise<QualificationAssessmentType> {
    const [updatedType] = await db
      .update(qualificationAssessmentTypes)
      .set({ ...type, updatedAt: new Date() })
      .where(eq(qualificationAssessmentTypes.id, id))
      .returning();
    return updatedType;
  }

  async deleteQualificationAssessmentType(id: string): Promise<void> {
    await db.delete(qualificationAssessmentTypes).where(eq(qualificationAssessmentTypes.id, id));
  }

  // Bank details operations (admin only)
  async getAllBankDetails(): Promise<BankDetails[]> {
    return await db.select().from(bankDetails).orderBy(asc(bankDetails.createdAt));
  }

  async getActiveBankDetails(): Promise<BankDetails | null> {
    const [details] = await db.select().from(bankDetails).where(eq(bankDetails.isActive, true)).limit(1);
    return details || null;
  }

  async createBankDetails(details: InsertBankDetails): Promise<BankDetails> {
    const [newDetails] = await db.insert(bankDetails).values(details).returning();
    return newDetails;
  }

  async updateBankDetails(id: string, details: Partial<InsertBankDetails>): Promise<BankDetails> {
    const [updatedDetails] = await db
      .update(bankDetails)
      .set({ ...details, updatedAt: new Date() })
      .where(eq(bankDetails.id, id))
      .returning();
    return updatedDetails;
  }

  async deleteBankDetails(id: string): Promise<void> {
    await db.delete(bankDetails).where(eq(bankDetails.id, id));
  }
  
  // System settings operations
  async getSystemSetting(key: string): Promise<SystemSetting | undefined> {
    const [setting] = await db.select().from(systemSettings).where(eq(systemSettings.key, key));
    return setting;
  }
  
  async getSystemSettings(): Promise<SystemSetting[]> {
    return await db.select().from(systemSettings).orderBy(asc(systemSettings.key));
  }
  
  async upsertSystemSetting(settingData: InsertSystemSetting): Promise<SystemSetting> {
    const [setting] = await db
      .insert(systemSettings)
      .values(settingData)
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: {
          value: settingData.value,
          description: settingData.description,
          updatedAt: new Date(),
        },
      })
      .returning();
    return setting;
  }

  // Marking system operations
  async getMarkschemeById(markschemeId: string): Promise<(Markscheme & { sections: MarkschemeSection[] }) | null> {
    const [markscheme] = await db.select().from(markschemes).where(eq(markschemes.id, markschemeId));
    if (!markscheme) return null;

    const sections = await db.select().from(markschemeSections)
      .where(eq(markschemeSections.markschemeId, markscheme.id))
      .orderBy(asc(markschemeSections.sortOrder));

    return { ...markscheme, sections };
  }

  async getMarkschemeByQualificationId(qualificationId: string): Promise<(Markscheme & { sections: MarkschemeSection[] }) | null> {
    // Get qualification to find its markscheme
    const [qualification] = await db.select().from(qualifications).where(eq(qualifications.id, qualificationId));
    if (!qualification || !qualification.markschemeId) return null;

    return this.getMarkschemeById(qualification.markschemeId);
  }

  async getAllMarkschemes(): Promise<Markscheme[]> {
    return db.select().from(markschemes).where(eq(markschemes.isActive, true)).orderBy(asc(markschemes.name));
  }

  async createMarkscheme(markschemeData: InsertMarkscheme): Promise<Markscheme> {
    const [markscheme] = await db.insert(markschemes).values(markschemeData).returning();
    return markscheme;
  }

  async updateMarkscheme(id: string, markschemeData: Partial<InsertMarkscheme>): Promise<Markscheme> {
    const [markscheme] = await db
      .update(markschemes)
      .set({ ...markschemeData, updatedAt: new Date() })
      .where(eq(markschemes.id, id))
      .returning();
    return markscheme;
  }

  async deleteMarkscheme(id: string): Promise<void> {
    await db.delete(markschemes).where(eq(markschemes.id, id));
  }

  async createMarkschemeSection(sectionData: InsertMarkschemeSection): Promise<MarkschemeSection> {
    const [section] = await db.insert(markschemeSections).values(sectionData).returning();
    return section;
  }

  async updateMarkschemeSection(id: string, sectionData: Partial<InsertMarkschemeSection>): Promise<MarkschemeSection> {
    const [section] = await db
      .update(markschemeSections)
      .set(sectionData)
      .where(eq(markschemeSections.id, id))
      .returning();
    return section;
  }

  async deleteMarkschemeSection(id: string): Promise<void> {
    await db.delete(markschemeSections).where(eq(markschemeSections.id, id));
  }

  async getGradeBoundariesByMarkschemeId(markschemeId: string): Promise<GradeBoundary[]> {
    return await db.select().from(gradeBoundaries)
      .where(eq(gradeBoundaries.markschemeId, markschemeId))
      .orderBy(desc(gradeBoundaries.minScore));
  }

  async getGradeBoundariesByQualificationId(qualificationId: string): Promise<GradeBoundary[]> {
    // Get qualification to find its markscheme
    const [qualification] = await db.select().from(qualifications).where(eq(qualifications.id, qualificationId));
    if (!qualification || !qualification.markschemeId) return [];

    return this.getGradeBoundariesByMarkschemeId(qualification.markschemeId);
  }

  async createGradeBoundary(boundaryData: InsertGradeBoundary): Promise<GradeBoundary> {
    const [boundary] = await db.insert(gradeBoundaries).values(boundaryData).returning();
    return boundary;
  }

  async updateGradeBoundary(id: string, boundaryData: Partial<InsertGradeBoundary>): Promise<GradeBoundary> {
    const [boundary] = await db
      .update(gradeBoundaries)
      .set({ ...boundaryData, updatedAt: new Date() })
      .where(eq(gradeBoundaries.id, id))
      .returning();
    return boundary;
  }

  async deleteGradeBoundary(id: string): Promise<void> {
    await db.delete(gradeBoundaries).where(eq(gradeBoundaries.id, id));
  }

  // Update timetable status
  async updateTimetableStatus(id: string, status: any): Promise<Timetable> {
    const [timetable] = await db
      .update(timetables)
      .set({ status, updatedAt: new Date() })
      .where(eq(timetables.id, id))
      .returning();
    return timetable;
  }

  async getStudentMarksBySlotAssignmentId(slotAssignmentId: string): Promise<(StudentMark & { section: MarkschemeSection })[]> {
    return await db.select({
      id: studentMarks.id,
      slotAssignmentId: studentMarks.slotAssignmentId,
      sectionId: studentMarks.sectionId,
      score: studentMarks.score,
      isAbsent: studentMarks.isAbsent,
      comments: studentMarks.comments,
      markedById: studentMarks.markedById,
      markedAt: studentMarks.markedAt,
      createdAt: studentMarks.createdAt,
      updatedAt: studentMarks.updatedAt,
      section: {
        id: markschemeSections.id,
        markschemeId: markschemeSections.markschemeId,
        name: markschemeSections.name,
        description: markschemeSections.description,
        targetScore: markschemeSections.targetScore,
        sortOrder: markschemeSections.sortOrder,
        createdAt: markschemeSections.createdAt,
      }
    })
    .from(studentMarks)
    .innerJoin(markschemeSections, eq(studentMarks.sectionId, markschemeSections.id))
    .where(eq(studentMarks.slotAssignmentId, slotAssignmentId))
    .orderBy(asc(markschemeSections.sortOrder));
  }

  async createStudentMark(markData: InsertStudentMark): Promise<StudentMark> {
    const [mark] = await db.insert(studentMarks).values(markData).returning();
    return mark;
  }

  async updateStudentMark(id: string, markData: Partial<InsertStudentMark>): Promise<StudentMark> {
    const [mark] = await db
      .update(studentMarks)
      .set({ ...markData, updatedAt: new Date() })
      .where(eq(studentMarks.id, id))
      .returning();
    return mark;
  }

  async deleteStudentMark(id: string): Promise<void> {
    await db.delete(studentMarks).where(eq(studentMarks.id, id));
  }

  async getStudentResultBySlotAssignmentId(slotAssignmentId: string): Promise<StudentResult | null> {
    const [result] = await db.select().from(studentResults)
      .where(eq(studentResults.slotAssignmentId, slotAssignmentId));
    return result || null;
  }

  async getStudentResultBySlotAssignment(slotAssignmentId: string): Promise<StudentResult | null> {
    return this.getStudentResultBySlotAssignmentId(slotAssignmentId);
  }

  async getSlotAssignmentById(slotAssignmentId: string): Promise<SlotAssignment | null> {
    const [assignment] = await db.select().from(slotAssignments)
      .where(eq(slotAssignments.id, slotAssignmentId));
    return assignment || null;
  }

  async getAllStudentsWithDetails(): Promise<any[]> {
    try {
      // Get all students with school information
      const studentsData = await db
        .select({
          id: students.id,
          studentId: students.studentId,
          firstName: students.firstName,
          lastName: students.lastName,
          dateOfBirth: students.dateOfBirth,
          email: students.email,
          phone: students.phone,
          isActive: students.isActive,
          schoolId: students.schoolId,
          schoolName: schools.name,
        })
        .from(students)
        .innerJoin(schools, eq(students.schoolId, schools.id))
        .orderBy(asc(schools.name), asc(students.lastName), asc(students.firstName));

      // Return simplified student data for now
      return studentsData.map(student => ({
        ...student,
        qualifications: [],
        examHistory: [],
      }));
    } catch (error) {
      console.error('Error in getAllStudentsWithDetails:', error);
      throw error;
    }
  }

  async getAllSchools(): Promise<School[]> {
    return await db.select().from(schools).orderBy(asc(schools.name));
  }

  async createStudentResult(resultData: InsertStudentResult): Promise<StudentResult> {
    const [result] = await db.insert(studentResults).values(resultData).returning();
    return result;
  }

  async updateStudentResult(id: string, resultData: Partial<InsertStudentResult>): Promise<StudentResult> {
    const [result] = await db
      .update(studentResults)
      .set({ ...resultData, updatedAt: new Date() })
      .where(eq(studentResults.id, id))
      .returning();
    return result;
  }

  async finalizeStudentResults(slotAssignmentIds: string[], finalizedById: string): Promise<void> {
    await db
      .update(studentResults)
      .set({
        isFinalized: true,
        finalizedAt: new Date(),
        finalizedById,
        updatedAt: new Date(),
      })
      .where(inArray(studentResults.slotAssignmentId, slotAssignmentIds));
  }



  async getStudentsForMarking(timetableId: string): Promise<any[]> {
    // Step 1: Get time slots for this timetable
    const timeSlotList = await db.select().from(timeSlots).where(eq(timeSlots.timetableId, timetableId));
    
    if (timeSlotList.length === 0) {
      return [];
    }
    
    const slotIds = timeSlotList.map(slot => slot.id);
    
    // Step 2: Get slot assignments for these slots
    const assignmentList = await db.select().from(slotAssignments).where(inArray(slotAssignments.slotId, slotIds));

    // Step 3: Build results by fetching related data individually
    const results = [];
    for (const assignment of assignmentList) {
      // Get student
      const [student] = await db.select().from(students).where(eq(students.id, assignment.studentId));
      
      // Get qualification
      const [qualification] = await db.select().from(qualifications).where(eq(qualifications.id, assignment.qualificationId));
      
      // Get slot (find from our existing list)
      const slot = timeSlotList.find(s => s.id === assignment.slotId);
      
      // Get markscheme via qualification
      let markscheme = null;
      if (qualification && qualification.markschemeId) {
        const [foundMarkscheme] = await db.select().from(markschemes).where(eq(markschemes.id, qualification.markschemeId));
        markscheme = foundMarkscheme;
      }
      
      let markschemeWithSections = null;
      if (markscheme) {
        const sections = await db.select().from(markschemeSections)
          .where(eq(markschemeSections.markschemeId, markscheme.id))
          .orderBy(asc(markschemeSections.sortOrder));
        
        markschemeWithSections = { ...markscheme, sections };
      }

      // Get existing marks
      const marks = await db.select().from(studentMarks)
        .where(eq(studentMarks.slotAssignmentId, assignment.id));

      // Get existing result
      const [result] = await db.select().from(studentResults)
        .where(eq(studentResults.slotAssignmentId, assignment.id));

      results.push({
        slotAssignmentId: assignment.id,
        student: {
          id: student.id,
          studentId: student.studentId,
          firstName: student.firstName,
          lastName: student.lastName,
        },
        qualification: {
          id: qualification.id,
          level: qualification.level,
          genre: qualification.genre,
          assessmentType: qualification.assessmentType,
        },
        slot: slot ? {
          id: slot.id,
          startTime: slot.startTime,
          type: slot.type,
        } : null,
        markscheme: markschemeWithSections,
        marks,
        result: result || null,
      });
    }

    // Sort results by slot start time, then by student name
    return results.sort((a, b) => {
      const timeA = a.slot?.startTime || '';
      const timeB = b.slot?.startTime || '';
      if (timeA !== timeB) return timeA.localeCompare(timeB);
      return a.student.lastName.localeCompare(b.student.lastName);
    });
  }

  // Qualification grade boundary operations
  async getQualificationGradeBoundaries(qualificationId: string): Promise<QualificationGradeBoundary[]> {
    return await db.select()
      .from(qualificationGradeBoundaries)
      .where(eq(qualificationGradeBoundaries.qualificationId, qualificationId))
      .orderBy(asc(qualificationGradeBoundaries.sortOrder));
  }

  async createQualificationGradeBoundary(boundary: InsertQualificationGradeBoundary): Promise<QualificationGradeBoundary> {
    const [created] = await db
      .insert(qualificationGradeBoundaries)
      .values(boundary)
      .returning();
    return created;
  }

  async updateQualificationGradeBoundary(id: string, boundary: Partial<InsertQualificationGradeBoundary>): Promise<QualificationGradeBoundary> {
    const [updated] = await db
      .update(qualificationGradeBoundaries)
      .set({ ...boundary, updatedAt: new Date() })
      .where(eq(qualificationGradeBoundaries.id, id))
      .returning();
    return updated;
  }

  async deleteQualificationGradeBoundary(id: string): Promise<void> {
    await db
      .delete(qualificationGradeBoundaries)
      .where(eq(qualificationGradeBoundaries.id, id));
  }

  // Result verification workflow methods
  async getResultsAwaitingVerification(): Promise<any[]> {
    // Get all results with status 'submitted' awaiting verification
    const results = await db
      .select({
        resultId: studentResults.id,
        slotAssignmentId: studentResults.slotAssignmentId,
        totalMarks: studentResults.totalMarks,
        finalGrade: studentResults.finalGrade,
        isAbsent: studentResults.isAbsent,
        status: studentResults.status,
        submittedAt: studentResults.submittedAt,
        submittedBy: sql<string>`COALESCE(CONCAT(${users.firstName}, ' ', ${users.lastName}), ${users.email})`,
        studentName: sql<string>`CONCAT(${students.firstName}, ' ', ${students.lastName})`,
        qualificationLevel: qualifications.level,
        qualificationGenre: qualifications.genre,
        timetableName: timetables.name,
        schoolName: schools.name,
        examDate: timetables.startDate,
      })
      .from(studentResults)
      .innerJoin(slotAssignments, eq(studentResults.slotAssignmentId, slotAssignments.id))
      .innerJoin(students, eq(slotAssignments.studentId, students.id))
      .innerJoin(qualifications, eq(slotAssignments.qualificationId, qualifications.id))
      .innerJoin(timeSlots, eq(slotAssignments.slotId, timeSlots.id))
      .innerJoin(timetables, eq(timeSlots.timetableId, timetables.id))
      .innerJoin(schools, eq(timetables.schoolId, schools.id))
      .leftJoin(users, eq(studentResults.submittedById, users.id))
      .where(eq(studentResults.status, "submitted"))
      .orderBy(asc(studentResults.submittedAt));

    return results;
  }

  async verifyStudentResults(slotAssignmentIds: string[], verifiedById: string): Promise<void> {
    // Update all results to verified status
    for (const slotAssignmentId of slotAssignmentIds) {
      const [result] = await db
        .select()
        .from(studentResults)
        .where(eq(studentResults.slotAssignmentId, slotAssignmentId));

      if (result && result.status === "submitted") {
        await db
          .update(studentResults)
          .set({
            status: "verified",
            verifiedAt: new Date(),
            verifiedById: verifiedById,
            isFinalized: true, // Make results visible to schools
            finalizedAt: new Date(),
            finalizedById: verifiedById,
            updatedAt: new Date()
          })
          .where(eq(studentResults.slotAssignmentId, slotAssignmentId));
      }
    }
  }

  async rejectStudentResults(slotAssignmentIds: string[], rejectedById: string): Promise<void> {
    // Return results to draft status for examiner to revise
    for (const slotAssignmentId of slotAssignmentIds) {
      const [result] = await db
        .select()
        .from(studentResults)
        .where(eq(studentResults.slotAssignmentId, slotAssignmentId));

      if (result && result.status === "submitted") {
        await db
          .update(studentResults)
          .set({
            status: "draft",
            submittedAt: null,
            submittedById: null,
            updatedAt: new Date()
          })
          .where(eq(studentResults.slotAssignmentId, slotAssignmentId));
      }
    }
  }
}

export const storage = new DatabaseStorage();
