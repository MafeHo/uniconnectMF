import { z } from 'zod';

export const CreateGroupRequestSchema = z.object({
  name: z.string().min(3).max(50),
  description: z.string().max(500).optional(),
  subjectId: z.string().optional(),
  subjectName: z.string().optional(),
  isPrivate: z.boolean().default(false),
  maxMembers: z.number().int().min(2).max(100).default(50),
  adminId: z.string(),
  rules: z.string().max(1000).optional()
});

export const JoinGroupRequestSchema = z.object({
  userId: z.string(),
  userName: z.string(),
  message: z.string().max(300).optional()
});

export const HandleJoinRequestSchema = z.object({
  status: z.enum(['ACEPTADA', 'RECHAZADA'])
});

export const TransferAdminRequestSchema = z.object({
  adminId: z.string(),
  newAdminId: z.string()
});

export const AdminTransferResponseSchema = z.object({
  status: z.enum(['ACEPTADA', 'RECHAZADA'])
});

export const CreateEventRequestSchema = z.object({
  title: z.string().min(5).max(100),
  description: z.string().max(1000),
  date: z.string(), // ISO date string
  location: z.string(),
  organizerId: z.string(),
  categoryId: z.string()
});

export const SubscribeCategoryRequestSchema = z.object({
  userId: z.string(),
  categoryId: z.string()
});

export const GroupSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  subjectId: z.string().optional(),
  subjectName: z.string().optional(),
  isPrivate: z.boolean(),
  maxMembers: z.number(),
  adminId: z.string(),
  membersCount: z.number(),
  createdAt: z.string().optional()
});

export const EventSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  date: z.string(),
  location: z.string(),
  organizerId: z.string(),
  categoryId: z.string(),
  createdAt: z.string().optional()
});

export const CategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional()
});

// Request, query, and parameter validation schemas
export const RequestAdminTransferSchema = z.object({
  adminId: z.string().min(1, 'El adminId es requerido'),
  candidateId: z.string().min(1, 'El candidateId es requerido'),
});

export const AddMemberRequestSchema = z.object({
  userId: z.string().min(1, 'El userId es requerido'),
  userName: z.string().min(1, 'El userName es requerido'),
});

export const SearchGroupsQuerySchema = z.object({
  query: z.string().optional(),
  subjectId: z.string().optional(),
});

export const UnsubscribeCategoryQuerySchema = z.object({
  userId: z.string().min(1, 'El userId es requerido'),
  categoryId: z.string().min(1, 'El categoryId es requerido'),
});

// === STUDY SESSIONS (US-V02) ===

export const RecurrenceRuleSchema = z.object({
  frequency: z.enum(['weekly']),
  endDate: z.string().min(1, 'La fecha de fin es requerida')  // ISO date
});

export const CreateStudySessionRequestSchema = z.object({
  title: z.string().min(3).max(100),
  description: z.string().max(500).optional().default(''),
  date: z.string().min(1, 'La fecha es requerida'),          // "2026-06-01"
  time: z.string().min(1, 'La hora es requerida'),            // "14:00"
  duration: z.number().int().min(15).max(480),                 // minutos
  location: z.string().min(1).max(200),
  creatorId: z.string().min(1, 'El creatorId es requerido'),
  recurrenceRule: RecurrenceRuleSchema.optional(),
  reminderMinutesBefore: z.number().int().min(5).max(1440).default(30)
});

export const StudySessionSchema = z.object({
  id: z.string(),
  groupId: z.string(),
  title: z.string(),
  description: z.string(),
  date: z.string(),
  time: z.string(),
  duration: z.number(),
  location: z.string(),
  creatorId: z.string(),
  seriesId: z.string().nullable(),
  recurrenceRule: RecurrenceRuleSchema.nullable(),
  status: z.enum(['scheduled', 'cancelled']),
  reminderMinutesBefore: z.number(),
  attendees: z.record(z.string(), z.enum(['confirmed', 'declined', 'pending'])),
  isRecurring: z.boolean().optional(),
  userAttendance: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const UpdateAttendanceRequestSchema = z.object({
  userId: z.string().min(1),
  status: z.enum(['confirmed', 'declined'])
});

export const UpdateAvailabilityRequestSchema = z.object({
  userId: z.string().min(1),
  availability: z.array(z.string().min(1))   // ["lunes 14:00-16:00", ...]
});

export const SessionParamsSchema = z.object({
  groupId: z.string().min(1),
  sessionId: z.string().min(1)
});

// === RESOURCES (US-V03) ===

export const OpenGraphSchema = z.object({
  title: z.string().nullable(),
  description: z.string().nullable(),
  image: z.string().nullable()
});

export const ResourceCommentSchema = z.object({
  userId: z.string(),
  userName: z.string(),
  text: z.string(),
  createdAt: z.string()
});

export const CreateResourceRequestSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().max(1000).optional().default(''),
  url: z.string().min(1),
  type: z.enum(['link', 'file', 'note']),
  uploaderId: z.string().min(1),
  uploaderName: z.string().min(1),
  tags: z.array(z.string().min(1).max(50)).max(20).optional().default([])
});

export const UpdateResourceRequestSchema = z.object({
  userId: z.string().min(1),
  title: z.string().min(3).max(200).optional(),
  description: z.string().max(1000).optional(),
  url: z.string().optional(),
  type: z.enum(['link', 'file', 'note']).optional(),
  tags: z.array(z.string()).optional()
});

export const AddTagsRequestSchema = z.object({
  userId: z.string().min(1),
  tags: z.array(z.string().min(1).max(50)).min(1).max(20)
});

export const RateResourceRequestSchema = z.object({
  userId: z.string().min(1),
  score: z.number().int().min(1).max(5)
});

export const CommentResourceRequestSchema = z.object({
  userId: z.string().min(1),
  userName: z.string().min(1),
  text: z.string().min(1).max(500)
});

export const ResourceFilterQuerySchema = z.object({
  type: z.enum(['link', 'file', 'note']).optional(),
  userId: z.string().min(1)
});

export const ResourceSchema = z.object({
  id: z.string().optional(),
  groupId: z.string(),
  title: z.string(),
  description: z.string(),
  url: z.string(),
  type: z.enum(['link', 'file', 'note']),
  uploaderId: z.string(),
  uploaderName: z.string(),
  openGraph: OpenGraphSchema.nullable(),
  tags: z.array(z.string()),
  ratings: z.record(z.string(), z.number()),
  averageRating: z.number(),
  comments: z.array(ResourceCommentSchema),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const ResourceParamsSchema = z.object({
  groupId: z.string().min(1),
  resourceId: z.string().min(1)
});

// === FORUM Q&A (US-V05) ===

export const CreateQuestionRequestSchema = z.object({
  title: z.string().min(5).max(100),
  body: z.string().min(10).max(2000),
  authorId: z.string().min(1, 'El authorId es requerido'),
  authorName: z.string().min(1, 'El authorName es requerido')
});

export const AnswerQuestionRequestSchema = z.object({
  body: z.string().min(10).max(2000),
  authorId: z.string().min(1, 'El authorId es requerido'),
  authorName: z.string().min(1, 'El authorName es requerido')
});

export const VoteRequestSchema = z.object({
  userId: z.string().min(1, 'El userId es requerido'),
  value: z.union([z.literal(1), z.literal(-1)])
});

export const AcceptAnswerRequestSchema = z.object({
  userId: z.string().min(1, 'El userId es requerido')
});

export const ForumQuestionSchema = z.object({
  id: z.string().optional(),
  title: z.string(),
  body: z.string(),
  authorId: z.string(),
  authorName: z.string(),
  subjectId: z.string(),
  status: z.enum(['open', 'resolved']),
  acceptedAnswerId: z.string().nullable(),
  voteCount: z.number(),
  votes: z.record(z.string(), z.union([z.literal(1), z.literal(-1)])),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const ForumAnswerSchema = z.object({
  id: z.string().optional(),
  questionId: z.string(),
  body: z.string(),
  authorId: z.string(),
  authorName: z.string(),
  isAccepted: z.boolean(),
  voteCount: z.number(),
  votes: z.record(z.string(), z.union([z.literal(1), z.literal(-1)])),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
});

export const ForumParamsSchema = z.object({
  subjectId: z.string().min(1),
  questionId: z.string().optional(),
  answerId: z.string().optional()
});

export const ForumFilterQuerySchema = z.object({
  status: z.enum(['open', 'resolved']).optional()
});




