import { Group } from './Group';
import { GroupMember } from './GroupMember';
import { Event } from './Event';
import { StudySession } from './StudySession';

export interface User {
  id?: number;
  name?: string;
  displayName?: string;
  email?: string;
  exists?: boolean;
  [key: string]: unknown;
}

export interface GroupRequest {
  id?: number;
  groupId: number;
  userId: number;
  status: string;
  requestedAt?: Date | unknown;
  [key: string]: unknown;
}

export interface Subject {
  id: number;
  name: string;
  [key: string]: unknown;
}

export interface Category {
  id: number;
  name: string;
  [key: string]: unknown;
}

export interface IUserRepository {
  findById(userId: number): Promise<User | null>;
  findByIds(userIds: number[]): Promise<User[]>;
  save(userId: number, userData: Partial<User>): Promise<void>;
  findAll(): Promise<User[]>;
  findByUids(uids: number[]): Promise<User[]>;
}

export interface IGroupRepository {
  findById(groupId: number): Promise<Group | null>;
  create(groupData: Partial<Group>): Promise<Group>;
  update(groupId: number, data: Partial<Group>): Promise<Group | null>;
  delete(groupId: number): Promise<boolean>;
  findAll(): Promise<Group[]>;
  findByName(name: string): Promise<Group | null>;
  updateCreatorId(groupId: number, newCreatorId: number): Promise<void>;
  countBySubjectId(subjectId: number): Promise<number>;
}

export interface IGroupMemberRepository {
  findByGroupId(groupId: number): Promise<GroupMember[]>;
  findByUserId(userId: number, role?: string): Promise<GroupMember[]>;
  findByGroupAndUser(groupId: number, userId: number): Promise<GroupMember | null>;
  add(memberData: Partial<GroupMember>): Promise<void>;
  remove(groupId: number, userId: number): Promise<boolean>;
  updateRole(groupId: number, userId: number, newRole: string): Promise<boolean>;
}

export interface IEventRepository {
  findAll(categoryId?: number | null): Promise<Event[]>;
  create(eventData: Partial<Event>): Promise<Event>;
}

export interface ICategoryRepository {
  findAll(): Promise<Category[]>;
}

export interface IEventSubscriptionRepository {
  subscribe(userId: number, categoryId: number): Promise<void>;
  unsubscribe(userId: number, categoryId: number): Promise<void>;
  findByUser(userId: number): Promise<{ categoryId: number }[]>;
}

export interface IGroupRequestRepository {
  createRequest(requestData: Partial<GroupRequest>): Promise<GroupRequest>;
  findPendingByUserAndGroup(userId: number, groupId: number): Promise<GroupRequest | null>;
  findPendingByGroup(groupId: number): Promise<GroupRequest[]>;
  updateStatus(groupId: number, userId: number, status: string): Promise<void>;
  findById(requestId: number): Promise<GroupRequest | null>;
  deletePendingByUserId(userId: number): Promise<void>;
  deleteByUserAndGroup(groupId: number, userId: number): Promise<boolean>;
  findByGroupAndUser(groupId: number, userId: number): Promise<GroupRequest | null>;
  findPendingByGroupId(groupId: number): Promise<GroupRequest[]>;
  create(requestData: Partial<GroupRequest>): Promise<GroupRequest>;
}

export interface IAcademicCatalogRepository {
  findSubjectById(subjectId: number): Promise<Subject | null>;
  findSubjectsByIds(subjectIds: number[]): Promise<Subject[]>;
  getSubjectById(subjectId: number): Promise<Subject | null>;
  getAllSubjects(): Promise<Subject[]>;
}

export interface IStudySessionRepository {
  create(session: StudySession): Promise<number>;
  createBatch(sessions: StudySession[]): Promise<number[]>;
  findByGroupId(groupId: number): Promise<StudySession[]>;
  findById(groupId: number, sessionId: number): Promise<StudySession | null>;
  update(groupId: number, sessionId: number, data: Partial<StudySession>): Promise<void>;
  cancelById(groupId: number, sessionId: number): Promise<void>;
  findUpcoming(minutesBefore: number): Promise<StudySession[]>;
  findBySeriesId(groupId: number, seriesId: string): Promise<StudySession[]>;
}

import { ForumQuestion } from './ForumQuestion';
import { ForumAnswer } from './ForumAnswer';

export interface IResourceRepository {
  create(groupId: number, data: Record<string, unknown>): Promise<number>;
  findById(groupId: number, resourceId: number): Promise<Record<string, unknown> | null>;
  findByGroupId(groupId: number, filters?: { type?: string }): Promise<Record<string, unknown>[]>;
  update(groupId: number, resourceId: number, data: Partial<Record<string, unknown>>): Promise<void>;
  delete(groupId: number, resourceId: number): Promise<void>;
}

export interface IForumQuestionRepository {
  create(subjectId: number, question: ForumQuestion): Promise<number>;
  findById(subjectId: number, questionId: number): Promise<ForumQuestion | null>;
  findBySubjectId(subjectId: number, statusFilter?: string): Promise<ForumQuestion[]>;
  update(subjectId: number, questionId: number, data: Partial<ForumQuestion>): Promise<void>;
}

export interface IForumAnswerRepository {
  create(subjectId: number, questionId: number, answer: ForumAnswer): Promise<number>;
  findByQuestionId(subjectId: number, questionId: number): Promise<ForumAnswer[]>;
  findById(subjectId: number, questionId: number, answerId: number): Promise<ForumAnswer | null>;
  update(subjectId: number, questionId: number, answerId: number, data: Partial<ForumAnswer>): Promise<void>;
}
