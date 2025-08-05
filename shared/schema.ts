import { sql, relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  time,
  date,
  pgEnum,
  unique,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").default("school_admin").notNull(), // Primary role for backward compatibility
  schoolId: varchar("school_id"),
  isActive: boolean("is_active").default(true),
  // Examiner-specific fields (only visible/editable for users with examiner role)
  dailyRate: integer("daily_rate"), // Daily rate in pence for examiners
  phone: varchar("phone"), // Phone number for examiners
  specializations: text("specializations").array(), // Specializations for examiners
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Role enum for user roles
export const userRoleEnum = pgEnum("user_role", [
  "school_admin",
  "system_admin", 
  "examiner"
]);

// User roles junction table for multiple roles per user
export const userRoles = pgTable("user_roles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  role: userRoleEnum("role").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  unique("unique_user_role").on(table.userId, table.role)
]);

// Dance schools table
export const schools = pgTable("schools", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  address: text("address"),
  phone: varchar("phone"),
  email: varchar("email"),
  ownerId: varchar("owner_id").references(() => users.id).notNull(),
  paymentTermsDays: integer("payment_terms_days").default(30), // Days before exam date when payment is due
  createdAt: timestamp("created_at").defaultNow(),
});

// Venues table
export const venues = pgTable("venues", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  address: text("address"),
  capacity: integer("capacity"),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Assessment type enum
export const assessmentTypeEnum = pgEnum("assessment_type", [
  "exam",
  "presentation", 
  "medal_test",
  "rosette"
]);

// Qualification attributes tables for admin management
export const qualificationLevels = pgTable("qualification_levels", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull().unique(),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const qualificationGenres = pgTable("qualification_genres", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull().unique(),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const qualificationAssessmentTypes = pgTable("qualification_assessment_types", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull().unique(),
  label: varchar("label").notNull(), // Display label like "Medal Test" for "medal_test"
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const bankDetails = pgTable("bank_details", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bankName: varchar("bank_name").notNull(),
  accountName: varchar("account_name").notNull(),
  accountNumber: varchar("account_number").notNull(),
  sortCode: varchar("sort_code").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Qualifications table
export const qualifications = pgTable("qualifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  level: varchar("level").notNull(), // Grade 1, Grade 2, etc.
  genre: varchar("genre").notNull(), // Ballet, Tap, Modern, Jazz, etc.
  assessmentType: assessmentTypeEnum("assessment_type").notNull().default("exam"),
  baseDuration: integer("base_duration").notNull(), // base minutes when student count < breakpoint
  durationPerStudent: integer("duration_per_student").notNull(), // additional minutes per student (legacy, kept for compatibility)
  studentQuantityBreakpoint: integer("student_quantity_breakpoint").notNull().default(3), // threshold for switching to max duration
  maxDuration: integer("max_duration").notNull(), // duration when student count >= breakpoint
  maxStudents: integer("max_students").default(4),
  examFee: integer("exam_fee").notNull().default(0), // fee in cents to avoid floating point issues
  markschemeId: varchar("markscheme_id").references(() => markschemes.id), // Reference to markscheme
  isActive: boolean("is_active").notNull().default(true),
});

// Grade boundaries table for qualifications (separate from markscheme grade boundaries)
export const qualificationGradeBoundaries = pgTable("qualification_grade_boundaries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  qualificationId: varchar("qualification_id").references(() => qualifications.id, { onDelete: "cascade" }).notNull(),
  gradeName: varchar("grade_name").notNull(), // e.g., "Pass", "Merit", "Distinction"
  minScore: integer("min_score").notNull(), // Minimum score required for this grade
  sortOrder: integer("sort_order").notNull().default(0), // Order to display grades
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  unique("unique_qualification_grade").on(table.qualificationId, table.gradeName),
  unique("unique_qualification_score").on(table.qualificationId, table.minScore)
]);

// Students table
export const students = pgTable("students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().unique(),
  firstName: varchar("first_name").notNull(),
  lastName: varchar("last_name").notNull(),
  dateOfBirth: date("date_of_birth"),
  email: varchar("email"),
  phone: varchar("phone"),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Student qualifications (many-to-many)
export const studentQualifications = pgTable("student_qualifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  qualificationId: varchar("qualification_id").references(() => qualifications.id).notNull(),
  level: varchar("level").notNull(),
  genre: varchar("genre").notNull(),
});

// Timetable status enum
export const timetableStatusEnum = pgEnum("timetable_status", [
  "draft",
  "pending_approval", 
  "approved",
  "rejected",
  "examiner_assigned",
  "assessed",
  "completed"
]);

// Payment status enum
export const paymentStatusEnum = pgEnum("payment_status", [
  "due",
  "overdue",
  "paid"
]);

// Timetables table
export const timetables = pgTable("timetables", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  startDate: date("start_date").notNull(), // First day of examinations
  startTime: time("start_time").notNull().default("09:00"), // Daily examination start time
  numberOfDays: integer("number_of_days").notNull().default(1), // How many days the examination spans
  venueId: varchar("venue_id").references(() => venues.id).notNull(),
  schoolId: varchar("school_id").references(() => schools.id).notNull(),
  status: timetableStatusEnum("status").default("draft"),
  paymentStatus: paymentStatusEnum("payment_status"),
  paymentDueDate: date("payment_due_date"), // Calculated when timetable is approved
  createdById: varchar("created_by_id").references(() => users.id).notNull(),
  approvedById: varchar("approved_by_id").references(() => users.id),
  examinerId: varchar("examiner_id").references(() => examiners.id),
  examinerCost: integer("examiner_cost").default(0), // Total examiner cost in cents
  rejectionReason: text("rejection_reason"),
  totalDuration: integer("total_duration").default(0), // in minutes
  totalFees: integer("total_fees").default(0), // total fees in cents
  // Cashback fields
  subjectToCashback: boolean("subject_to_cashback").default(false), // Whether this timetable is eligible for cashback
  cashbackPercentage: integer("cashback_percentage").default(0), // Cashback percentage (stored as integer: 15 = 15%)
  cashbackAmount: integer("cashback_amount").default(0), // Calculated cashback amount in cents
  balanceAfterCashback: integer("balance_after_cashback").default(0), // Net balance after cashback
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Slot type enum
export const slotTypeEnum = pgEnum("slot_type", ["exam", "break", "lunch"]);

// Exam slots and breaks table
export const timeSlots = pgTable("time_slots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  timetableId: varchar("timetable_id").references(() => timetables.id).notNull(),
  type: slotTypeEnum("type").notNull(),
  dayNumber: integer("day_number").notNull().default(1), // Which day (1, 2, 3, etc.)
  startTime: time("start_time").notNull(),
  duration: integer("duration").notNull(), // in minutes (calculated dynamically for exam slots)
  baseDuration: integer("base_duration").notNull().default(15), // base duration per student for exam slots (default 15 min)
  maxStudents: integer("max_students"),
  qualificationId: varchar("qualification_id").references(() => qualifications.id),
  title: varchar("title"),
  sortOrder: integer("sort_order").notNull(),
});

// Examiners table
export const examiners = pgTable("examiners", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: varchar("first_name").notNull(),
  lastName: varchar("last_name").notNull(),
  email: varchar("email").unique().notNull(),
  phone: varchar("phone"),
  specializations: text("specializations").array(), // Array of qualification genres they can examine
  dailyRate: integer("daily_rate").notNull().default(30000), // Daily rate in cents (£300 default)
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Student assignments to exam slots
export const slotAssignments = pgTable("slot_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slotId: varchar("slot_id").references(() => timeSlots.id).notNull(),
  studentId: varchar("student_id").references(() => students.id).notNull(),
  qualificationId: varchar("qualification_id").references(() => qualifications.id).notNull(),
  sequenceOrder: integer("sequence_order").notNull().default(0), // order within the slot
  assignedAt: timestamp("assigned_at").defaultNow(),
}, (table) => ({
  // Unique constraint to prevent duplicate student assignments in same slot
  uniqueSlotStudent: unique().on(table.slotId, table.studentId),
}));

// Student transfers between schools
export const studentTransfers = pgTable("student_transfers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  fromSchoolId: varchar("from_school_id").notNull().references(() => schools.id),
  toSchoolId: varchar("to_school_id").references(() => schools.id),
  transferCode: varchar("transfer_code", { length: 8 }).notNull().unique(),
  reason: text("reason").notNull(),
  status: varchar("status", { enum: ["pending", "approved", "rejected"] }).notNull().default("pending"),
  requestDate: timestamp("request_date").defaultNow(),
  responseDate: timestamp("response_date"),
  respondedBy: varchar("responded_by").references(() => users.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Payments table for timetable payments
export const payments = pgTable("payments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  timetableId: varchar("timetable_id").references(() => timetables.id).notNull(),
  amount: integer("amount").notNull(), // Amount in cents
  paymentMethod: varchar("payment_method"), // e.g., "bank_transfer", "card", "cheque"
  paymentReference: varchar("payment_reference"), // Reference number or transaction ID
  paymentDate: date("payment_date").notNull(),
  notes: text("notes"), // Optional notes about the payment
  status: varchar("status", { enum: ["pending", "confirmed", "rejected"] }).notNull().default("pending"),
  confirmedById: varchar("confirmed_by_id").references(() => users.id),
  confirmedAt: timestamp("confirmed_at"),
  createdById: varchar("created_by_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  ownedSchools: many(schools),
  createdTimetables: many(timetables, { relationName: "createdTimetables" }),
  approvedTimetables: many(timetables, { relationName: "approvedTimetables" }),
  createdPayments: many(payments, { relationName: "createdPayments" }),
  confirmedPayments: many(payments, { relationName: "confirmedPayments" }),
}));

export const schoolsRelations = relations(schools, ({ one, many }) => ({
  owner: one(users, { fields: [schools.ownerId], references: [users.id] }),
  venues: many(venues),
  students: many(students),
  timetables: many(timetables),
  transfersFrom: many(studentTransfers, { relationName: "transfersFrom" }),
  transfersTo: many(studentTransfers, { relationName: "transfersTo" }),
}));

export const venuesRelations = relations(venues, ({ one, many }) => ({
  school: one(schools, { fields: [venues.schoolId], references: [schools.id] }),
  timetables: many(timetables),
}));

export const qualificationsRelations = relations(qualifications, ({ one, many }) => ({
  studentQualifications: many(studentQualifications),
  timeSlots: many(timeSlots),
  slotAssignments: many(slotAssignments),
  markscheme: one(markschemes, { fields: [qualifications.markschemeId], references: [markschemes.id] }),
}));

export const studentsRelations = relations(students, ({ one, many }) => ({
  school: one(schools, { fields: [students.schoolId], references: [schools.id] }),
  qualifications: many(studentQualifications),
  slotAssignments: many(slotAssignments),
  transfers: many(studentTransfers),
}));

export const studentQualificationsRelations = relations(studentQualifications, ({ one }) => ({
  student: one(students, { fields: [studentQualifications.studentId], references: [students.id] }),
  qualification: one(qualifications, { fields: [studentQualifications.qualificationId], references: [qualifications.id] }),
}));

export const timetablesRelations = relations(timetables, ({ one, many }) => ({
  venue: one(venues, { fields: [timetables.venueId], references: [venues.id] }),
  school: one(schools, { fields: [timetables.schoolId], references: [schools.id] }),
  createdBy: one(users, { fields: [timetables.createdById], references: [users.id], relationName: "createdTimetables" }),
  approvedBy: one(users, { fields: [timetables.approvedById], references: [users.id], relationName: "approvedTimetables" }),
  examiner: one(examiners, { fields: [timetables.examinerId], references: [examiners.id] }),
  timeSlots: many(timeSlots),
  payments: many(payments),
}));

export const examinersRelations = relations(examiners, ({ many }) => ({
  timetables: many(timetables),
}));

export const timeSlotsRelations = relations(timeSlots, ({ one, many }) => ({
  timetable: one(timetables, { fields: [timeSlots.timetableId], references: [timetables.id] }),
  qualification: one(qualifications, { fields: [timeSlots.qualificationId], references: [qualifications.id] }),
  assignments: many(slotAssignments),
}));

export const slotAssignmentsRelations = relations(slotAssignments, ({ one }) => ({
  slot: one(timeSlots, { fields: [slotAssignments.slotId], references: [timeSlots.id] }),
  student: one(students, { fields: [slotAssignments.studentId], references: [students.id] }),
  qualification: one(qualifications, { fields: [slotAssignments.qualificationId], references: [qualifications.id] }),
}));

export const studentTransfersRelations = relations(studentTransfers, ({ one }) => ({
  student: one(students, { fields: [studentTransfers.studentId], references: [students.id] }),
  fromSchool: one(schools, { fields: [studentTransfers.fromSchoolId], references: [schools.id], relationName: "transfersFrom" }),
  toSchool: one(schools, { fields: [studentTransfers.toSchoolId], references: [schools.id], relationName: "transfersTo" }),
  respondedByUser: one(users, { fields: [studentTransfers.respondedBy], references: [users.id] }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  timetable: one(timetables, { fields: [payments.timetableId], references: [timetables.id] }),
  createdBy: one(users, { fields: [payments.createdById], references: [users.id], relationName: "createdPayments" }),
  confirmedBy: one(users, { fields: [payments.confirmedById], references: [users.id], relationName: "confirmedPayments" }),
}));



// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSchoolSchema = createInsertSchema(schools).omit({ id: true, createdAt: true });
export const insertVenueSchema = createInsertSchema(venues).omit({ id: true, createdAt: true });
export const insertQualificationSchema = createInsertSchema(qualifications).omit({ id: true });
export const insertStudentSchema = createInsertSchema(students).omit({ id: true, studentId: true, createdAt: true });
export const insertStudentQualificationSchema = createInsertSchema(studentQualifications).omit({ id: true });
export const insertTimetableSchema = createInsertSchema(timetables).omit({ id: true, createdAt: true, updatedAt: true });
export const insertTimeSlotSchema = createInsertSchema(timeSlots).omit({ id: true });
export const insertSlotAssignmentSchema = createInsertSchema(slotAssignments).omit({ id: true, assignedAt: true });
export const insertExaminerSchema = createInsertSchema(examiners).omit({ id: true, createdAt: true, updatedAt: true });
export const insertStudentTransferSchema = createInsertSchema(studentTransfers).omit({ id: true, transferCode: true, createdAt: true, updatedAt: true });
export const insertPaymentSchema = createInsertSchema(payments).omit({ id: true, createdAt: true, updatedAt: true });
export const insertQualificationLevelSchema = createInsertSchema(qualificationLevels).omit({ id: true, createdAt: true, updatedAt: true });
export const insertQualificationGenreSchema = createInsertSchema(qualificationGenres).omit({ id: true, createdAt: true, updatedAt: true });
export const insertQualificationAssessmentTypeSchema = createInsertSchema(qualificationAssessmentTypes).omit({ id: true, createdAt: true, updatedAt: true });
export const insertBankDetailsSchema = createInsertSchema(bankDetails).omit({ id: true, createdAt: true, updatedAt: true });
export const insertUserRoleSchema = createInsertSchema(userRoles).omit({ id: true, createdAt: true });
export type InsertExaminer = z.infer<typeof insertExaminerSchema>;
export type InsertStudentTransfer = z.infer<typeof insertStudentTransferSchema>;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type InsertQualificationLevel = z.infer<typeof insertQualificationLevelSchema>;
export type InsertQualificationGenre = z.infer<typeof insertQualificationGenreSchema>;
export type InsertQualificationAssessmentType = z.infer<typeof insertQualificationAssessmentTypeSchema>;
export type InsertBankDetails = z.infer<typeof insertBankDetailsSchema>;
export type InsertUserRole = z.infer<typeof insertUserRoleSchema>;
export type UserRole = typeof userRoles.$inferSelect;

// Types
export type UpsertUser = typeof users.$inferInsert;
export type Examiner = typeof examiners.$inferSelect;
export type User = typeof users.$inferSelect;
export type InsertSchool = z.infer<typeof insertSchoolSchema>;
export type School = typeof schools.$inferSelect;
export type InsertVenue = z.infer<typeof insertVenueSchema>;
export type Venue = typeof venues.$inferSelect;
export type InsertQualification = z.infer<typeof insertQualificationSchema>;
export type Qualification = typeof qualifications.$inferSelect;
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = typeof students.$inferSelect;
export type InsertStudentQualification = z.infer<typeof insertStudentQualificationSchema>;
export type StudentQualification = typeof studentQualifications.$inferSelect;
export type InsertTimetable = z.infer<typeof insertTimetableSchema>;
export type Timetable = typeof timetables.$inferSelect;
export type InsertTimeSlot = z.infer<typeof insertTimeSlotSchema>;
export type TimeSlot = typeof timeSlots.$inferSelect;
export type InsertSlotAssignment = z.infer<typeof insertSlotAssignmentSchema>;
export type SlotAssignment = typeof slotAssignments.$inferSelect;
export type StudentTransfer = typeof studentTransfers.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type QualificationLevel = typeof qualificationLevels.$inferSelect;
export type QualificationGenre = typeof qualificationGenres.$inferSelect;
export type QualificationAssessmentType = typeof qualificationAssessmentTypes.$inferSelect;
export type BankDetails = typeof bankDetails.$inferSelect;

// System settings table for configurable values
export const systemSettings = pgTable("system_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: varchar("key").notNull().unique(),
  value: varchar("value").notNull(),
  description: varchar("description"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertSystemSettingSchema = createInsertSchema(systemSettings).omit({ id: true, updatedAt: true });
export type InsertSystemSetting = z.infer<typeof insertSystemSettingSchema>;
export type SystemSetting = typeof systemSettings.$inferSelect;

// Markschemes table - now independent of qualifications
export const markschemes = pgTable("markschemes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  totalMarks: integer("total_marks").notNull().default(100),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Markscheme sections (e.g., Technique, Musicality, Expression)
export const markschemeSections = pgTable("markscheme_sections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  markschemeId: varchar("markscheme_id").references(() => markschemes.id, { onDelete: "cascade" }).notNull(),
  name: varchar("name").notNull(), // e.g., "Technique", "Musicality", "Expression"
  description: text("description"),
  targetScore: integer("target_score").notNull(), // Target marks for this section
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Grade boundaries for markschemes
export const gradeBoundaries = pgTable("grade_boundaries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  markschemeId: varchar("markscheme_id").references(() => markschemes.id).notNull(),
  gradeName: varchar("grade_name").notNull(), // e.g., "Pass", "Merit", "Distinction"
  minScore: integer("min_score").notNull(), // Minimum score required for this grade
  maxScore: integer("max_score"), // Maximum score for this grade (null for highest grade)
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  unique("unique_markscheme_grade").on(table.markschemeId, table.gradeName)
]);

// Student marks for individual sections
export const studentMarks = pgTable("student_marks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slotAssignmentId: varchar("slot_assignment_id").references(() => slotAssignments.id, { onDelete: "cascade" }).notNull(),
  sectionId: varchar("section_id").references(() => markschemeSections.id).notNull(),
  score: integer("score").notNull(), // Actual marks awarded
  isAbsent: boolean("is_absent").notNull().default(false),
  comments: text("comments"),
  markedAt: timestamp("marked_at"),
  markedById: varchar("marked_by_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  unique("unique_assignment_section").on(table.slotAssignmentId, table.sectionId)
]);

// Overall student results
export const studentResults = pgTable("student_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slotAssignmentId: varchar("slot_assignment_id").references(() => slotAssignments.id, { onDelete: "cascade" }).notNull().unique(),
  totalMarks: integer("total_marks"), // Sum of all section marks
  finalGrade: varchar("final_grade"), // e.g., "Pass", "Merit", "Distinction"
  isAbsent: boolean("is_absent").notNull().default(false),
  status: varchar("status").notNull().default("draft"), // draft, submitted, verified, published
  submittedAt: timestamp("submitted_at"), // When examiner submitted for verification
  submittedById: varchar("submitted_by_id").references(() => users.id), // Examiner who submitted
  verifiedAt: timestamp("verified_at"), // When admin verified
  verifiedById: varchar("verified_by_id").references(() => users.id), // Admin who verified
  isFinalized: boolean("is_finalized").notNull().default(false), // Legacy field for compatibility
  finalizedAt: timestamp("finalized_at"),
  finalizedById: varchar("finalized_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Zod schemas for marking system
export const insertMarkschemeSchema = createInsertSchema(markschemes).omit({ id: true, createdAt: true, updatedAt: true });
export const insertMarkschemeSectionSchema = createInsertSchema(markschemeSections).omit({ id: true, createdAt: true });
export const insertGradeBoundarySchema = createInsertSchema(gradeBoundaries).omit({ id: true, createdAt: true, updatedAt: true });
export const insertStudentMarkSchema = createInsertSchema(studentMarks).omit({ id: true, createdAt: true, updatedAt: true });
export const insertStudentResultSchema = createInsertSchema(studentResults).omit({ id: true, createdAt: true, updatedAt: true });

// Types for marking system
export type Markscheme = typeof markschemes.$inferSelect;
export type InsertMarkscheme = z.infer<typeof insertMarkschemeSchema>;
export type MarkschemeSection = typeof markschemeSections.$inferSelect;
export type InsertMarkschemeSection = z.infer<typeof insertMarkschemeSectionSchema>;
export type GradeBoundary = typeof gradeBoundaries.$inferSelect;
export type InsertGradeBoundary = z.infer<typeof insertGradeBoundarySchema>;
export type StudentMark = typeof studentMarks.$inferSelect;
export type InsertStudentMark = z.infer<typeof insertStudentMarkSchema>;
export type StudentResult = typeof studentResults.$inferSelect;
export type InsertStudentResult = z.infer<typeof insertStudentResultSchema>;

// Qualification grade boundaries types
export const insertQualificationGradeBoundarySchema = createInsertSchema(qualificationGradeBoundaries).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
});
export type QualificationGradeBoundary = typeof qualificationGradeBoundaries.$inferSelect;
export type InsertQualificationGradeBoundary = z.infer<typeof insertQualificationGradeBoundarySchema>;

// Result status types
export type ResultStatus = "draft" | "submitted" | "verified" | "published";

// Marking system relations
export const markschemesRelations = relations(markschemes, ({ many }) => ({
  qualifications: many(qualifications),
  sections: many(markschemeSections),
  gradeBoundaries: many(gradeBoundaries),
}));

export const markschemeSectionsRelations = relations(markschemeSections, ({ one, many }) => ({
  markscheme: one(markschemes, { fields: [markschemeSections.markschemeId], references: [markschemes.id] }),
  studentMarks: many(studentMarks),
}));

export const gradeBoundariesRelations = relations(gradeBoundaries, ({ one }) => ({
  markscheme: one(markschemes, { fields: [gradeBoundaries.markschemeId], references: [markschemes.id] }),
}));

export const studentMarksRelations = relations(studentMarks, ({ one }) => ({
  slotAssignment: one(slotAssignments, { fields: [studentMarks.slotAssignmentId], references: [slotAssignments.id] }),
  section: one(markschemeSections, { fields: [studentMarks.sectionId], references: [markschemeSections.id] }),
  markedBy: one(users, { fields: [studentMarks.markedById], references: [users.id] }),
}));

export const studentResultsRelations = relations(studentResults, ({ one }) => ({
  slotAssignment: one(slotAssignments, { fields: [studentResults.slotAssignmentId], references: [slotAssignments.id] }),
  finalizedBy: one(users, { fields: [studentResults.finalizedById], references: [users.id] }),
}));

// Qualification grade boundaries relations
export const qualificationGradeBoundariesRelations = relations(qualificationGradeBoundaries, ({ one }) => ({
  qualification: one(qualifications, { fields: [qualificationGradeBoundaries.qualificationId], references: [qualifications.id] }),
}));
