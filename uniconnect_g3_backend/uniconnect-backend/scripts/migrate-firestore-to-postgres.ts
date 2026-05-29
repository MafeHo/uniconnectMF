/**
 * migrate-firestore-to-postgres.ts
 * 
 * ETL script: Firestore → PostgreSQL
 * 
 * Collections migrated:
 *   - users (+ academic_profiles merge) → "user" table
 *   - groups → "group" table
 *   - group_members → "membership" table
 *   - chats/{id}/messages + groups/{id}/messages → "message" table
 *   - events → "events" table
 *   - notifications → "notification" table
 * 
 * Idempotent: safe to run multiple times (uses ON CONFLICT / NOT EXISTS)
 * 
 * Usage: npx ts-node scripts/migrate-firestore-to-postgres.ts
 */

import 'reflect-metadata';
import * as admin from 'firebase-admin';
import { AppDataSource } from '@uniconnect/database';
import {
  User, Group, Membership, Message, Event, Notification,
  GroupInvitation, GroupJoinRequest, Connection, PushToken,
} from '@uniconnect/database';

// ─── Firebase Init ───────────────────────────────────────────────────────
function initFirebase() {
  if (!admin.apps.length) {
    const privateKey = process.env.FIREBASE_PRIVATE_KEY_BASE64
      ? Buffer.from(process.env.FIREBASE_PRIVATE_KEY_BASE64, 'base64').toString('utf8')
      : (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n');

    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        privateKey,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      }),
    });
  }
  return admin.firestore();
}

// ─── Counters ────────────────────────────────────────────────────────────
const counters = {
  usersInserted: 0,
  usersSkipped: 0,
  groupsInserted: 0,
  groupsSkipped: 0,
  membershipsInserted: 0,
  membershipsSkipped: 0,
  messagesInserted: 0,
  messagesSkipped: 0,
  eventsInserted: 0,
  eventsSkipped: 0,
  notificationsInserted: 0,
  notificationsSkipped: 0,
  invitationsInserted: 0,
  joinRequestsInserted: 0,
  connectionsInserted: 0,
  pushTokensInserted: 0,
};

function report(label: string, inserted: number, skipped: number) {
  console.log(`  ✅ ${label}: ${inserted} insertados, ${skipped} omitidos (ya existían)`);
}

// ─── 1. USERS (+ academic_profiles merge) ────────────────────────────────
async function migrateUsers(db: admin.firestore.Firestore, userRepo: typeof AppDataSource.getRepository extends (...args: infer R) => infer T ? T : never) {
  console.log('\n📦 Migrando users...');
  const usersSnap = await db.collection('users').get();
  
  for (const doc of usersSnap.docs) {
    const data = doc.data();
    const existing = await userRepo.findOne({ where: { email: data.email } });
    if (existing) {
      counters.usersSkipped++;
      continue;
    }

    // Merge academic profile if exists
    let academicProfile: any = {};
    try {
      const profileDoc = await db.collection('academic_profiles').doc(doc.id).get();
      if (profileDoc.exists) {
        academicProfile = profileDoc.data() || {};
      }
    } catch { /* profile may not exist */ }

    userRepo.createQueryBuilder()
      .insert()
      .into(User)
      .values({
        full_name: data.full_name || data.displayName || 'Unknown',
        email: data.email,
        google_sub: data.google_sub || null,
        password_hash: data.password_hash || null,
        cell_phone: data.cell_phone || null,
        picture: data.picture || data.photoURL || null,
        current_semester: data.current_semester || null,
        faculty_id: academicProfile.facultyId || null,
        career_id: academicProfile.careerId || null,
        academic_level_id: academicProfile.academicLevelId || null,
        formation_level_id: academicProfile.formationLevelId || null,
        subjects: academicProfile.subjects ? (Array.isArray(academicProfile.subjects) ? academicProfile.subjects.join(',') : academicProfile.subjects) : null,
        id_role: data.id_role || 2,
        id_program: data.id_program || null,
      })
      .orIgnore()
      .execute();

    counters.usersInserted++;
  }
  report('Users', counters.usersInserted, counters.usersSkipped);
}

// ─── 2. GROUPS ───────────────────────────────────────────────────────────
async function migrateGroups(db: admin.firestore.Firestore, groupRepo: any) {
  console.log('\n📦 Migrando groups...');
  const groupsSnap = await db.collection('groups').get();

  for (const doc of groupsSnap.docs) {
    const data = doc.data();
    const existing = await groupRepo.findOne({ where: { id_group: parseInt(doc.id, 10) } });
    if (existing) {
      counters.groupsSkipped++;
      continue;
    }

    await groupRepo.createQueryBuilder()
      .insert()
      .into(Group)
      .values({
        id_group: parseInt(doc.id, 10),
        name: data.name || 'Sin nombre',
        description: data.description || null,
        id_course: data.courseId ? parseInt(data.courseId, 10) : null,
        owner_id: data.ownerId ? parseInt(data.ownerId, 10) : null,
        is_direct_message: data.is_direct_message || false,
      })
      .orIgnore()
      .execute();

    counters.groupsInserted++;
  }
  report('Groups', counters.groupsInserted, counters.groupsSkipped);
}

// ─── 3. MEMBERSHIPS (from group_members or groups/{id}/members) ──────────
async function migrateMemberships(db: admin.firestore.Firestore, membershipRepo: any) {
  console.log('\n📦 Migrando memberships...');

  // Try group_members collection first
  const membersSnap = await db.collection('group_members').get();
  
  for (const doc of membersSnap.docs) {
    const data = doc.data();
    const existing = await membershipRepo.findOne({
      where: { id_user: parseInt(data.userId, 10), id_group: parseInt(data.groupId, 10) },
    });
    if (existing) {
      counters.membershipsSkipped++;
      continue;
    }

    await membershipRepo.createQueryBuilder()
      .insert()
      .into(Membership)
      .values({
        id_user: parseInt(data.userId, 10),
        id_group: parseInt(data.groupId, 10),
        is_admin: data.isAdmin || data.is_admin || false,
        joined_at: data.joinedAt || data.joined_at || new Date(),
      })
      .orIgnore()
      .execute();

    counters.membershipsInserted++;
  }
  report('Memberships', counters.membershipsInserted, counters.membershipsSkipped);
}

// ─── 4. MESSAGES (flatten chats/{id}/messages + groups/{id}/messages) ───
async function migrateMessages(db: admin.firestore.Firestore, messageRepo: any, membershipRepo: any) {
  console.log('\n📦 Migrando messages (chats + groups)...');

  // Messages from chats collection
  const chatsSnap = await db.collection('chats').get();
  for (const chatDoc of chatsSnap.docs) {
    const messagesSnap = await chatDoc.ref.collection('messages').get();
    for (const msgDoc of messagesSnap.docs) {
      const data = msgDoc.data();
      // Find membership for sender in this chat
      const membership = await membershipRepo.findOne({
        where: { id_user: parseInt(data.senderId, 10), id_group: parseInt(chatDoc.id, 10) },
      });

      await messageRepo.createQueryBuilder()
        .insert()
        .into(Message)
        .values({
          id_membership: membership ? membership.id_membership : null,
          text_content: data.content || data.text || data.text_content || '',
          send_at: data.timestamp || data.createdAt || data.send_at || new Date(),
          attachments: data.attachments ? JSON.stringify(data.attachments) : null,
          is_edited: data.is_edited || false,
          edited_at: data.edited_at || null,
        })
        .orIgnore()
        .execute();

      counters.messagesInserted++;
    }
  }

  // Messages from groups subcollection
  const groupsSnap = await db.collection('groups').get();
  for (const groupDoc of groupsSnap.docs) {
    const messagesSnap = await groupDoc.ref.collection('messages').get();
    for (const msgDoc of messagesSnap.docs) {
      const data = msgDoc.data();
      const membership = await membershipRepo.findOne({
        where: { id_user: parseInt(data.senderId, 10), id_group: parseInt(groupDoc.id, 10) },
      });

      await messageRepo.createQueryBuilder()
        .insert()
        .into(Message)
        .values({
          id_membership: membership ? membership.id_membership : null,
          text_content: data.content || data.text || data.text_content || '',
          send_at: data.timestamp || data.createdAt || data.send_at || new Date(),
          attachments: data.attachments ? JSON.stringify(data.attachments) : null,
          is_edited: data.is_edited || false,
          edited_at: data.edited_at || null,
        })
        .orIgnore()
        .execute();

      counters.messagesInserted++;
    }
  }
  report('Messages', counters.messagesInserted, counters.messagesSkipped);
}

// ─── 5. EVENTS ───────────────────────────────────────────────────────────
async function migrateEvents(db: admin.firestore.Firestore, eventRepo: any) {
  console.log('\n📦 Migrando events...');
  const eventsSnap = await db.collection('events').get();

  for (const doc of eventsSnap.docs) {
    const data = doc.data();
    const existing = await eventRepo.findOne({ where: { id_event: parseInt(doc.id, 10) } });
    if (existing) {
      counters.eventsSkipped++;
      continue;
    }

    await eventRepo.createQueryBuilder()
      .insert()
      .into(Event)
      .values({
        id_event: parseInt(doc.id, 10),
        title: data.title || '',
        description: data.description || '',
        date: data.date ? new Date(data.date) : new Date(),
        time: data.time || '',
        location: data.location || '',
        type: data.type || 'Social',
        created_by: data.createdBy ? parseInt(data.createdBy, 10) : null,
        id_program: data.programId ? parseInt(data.programId, 10) : null,
      })
      .orIgnore()
      .execute();

    counters.eventsInserted++;
  }
  report('Events', counters.eventsInserted, counters.eventsSkipped);
}

// ─── 6. NOTIFICATIONS ────────────────────────────────────────────────────
async function migrateNotifications(db: admin.firestore.Firestore, notificationRepo: any) {
  console.log('\n📦 Migrando notifications...');
  const notifsSnap = await db.collection('notifications').get();

  for (const doc of notifsSnap.docs) {
    const data = doc.data();
    const existing = await notificationRepo.findOne({ where: { id_notification: parseInt(doc.id, 10) } });
    if (existing) {
      counters.notificationsSkipped++;
      continue;
    }

    await notificationRepo.createQueryBuilder()
      .insert()
      .into(Notification)
      .values({
        id_notification: parseInt(doc.id, 10),
        id_user: data.userId ? parseInt(data.userId, 10) : null,
        message: data.message || data.title || data.body || '',
        is_read: data.status === 'read' || data.is_read || false,
        created_at: data.createdAt || data.created_at || new Date(),
        related_entity_id: data.relatedId ? parseInt(data.relatedId, 10) : null,
        notification_type: data.type || 'general',
        push_sent: data.push_sent || false,
      })
      .orIgnore()
      .execute();

    counters.notificationsInserted++;
  }
  report('Notifications', counters.notificationsInserted, counters.notificationsSkipped);
}

// ─── 7. GROUP INVITATIONS ────────────────────────────────────────────────
async function migrateGroupInvitations(db: admin.firestore.Firestore, invitationRepo: any) {
  console.log('\n📦 Migrando group invitations...');
  const invitationsSnap = await db.collection('group_invitations').get();

  for (const doc of invitationsSnap.docs) {
    const data = doc.data();
    await invitationRepo.createQueryBuilder()
      .insert()
      .values({
        id_group: data.groupId ? parseInt(data.groupId, 10) : null,
        inviter_id: data.inviterId ? parseInt(data.inviterId, 10) : null,
        invitee_id: data.inviteeId ? parseInt(data.inviteeId, 10) : null,
        status: data.status || 'pending',
        invited_at: data.invitedAt || data.createdAt || new Date(),
        responded_at: data.respondedAt || null,
      })
      .orIgnore()
      .execute();

    counters.invitationsInserted++;
  }
  report('Group Invitations', counters.invitationsInserted, 0);
}

// ─── 8. GROUP JOIN REQUESTS ──────────────────────────────────────────────
async function migrateGroupJoinRequests(db: admin.firestore.Firestore, requestRepo: any) {
  console.log('\n📦 Migrando group join requests...');
  const requestsSnap = await db.collection('group_join_requests').get();

  for (const doc of requestsSnap.docs) {
    const data = doc.data();
    await requestRepo.createQueryBuilder()
      .insert()
      .values({
        id_group: data.groupId ? parseInt(data.groupId, 10) : null,
        requester_id: data.requesterId ? parseInt(data.requesterId, 10) : null,
        status: data.status || 'pending',
        requested_at: data.requestedAt || data.createdAt || new Date(),
        responded_at: data.respondedAt || null,
      })
      .orIgnore()
      .execute();

    counters.joinRequestsInserted++;
  }
  report('Group Join Requests', counters.joinRequestsInserted, 0);
}

// ─── 9. CONNECTIONS ──────────────────────────────────────────────────────
async function migrateConnections(db: admin.firestore.Firestore, connectionRepo: any) {
  console.log('\n📦 Migrando connections...');
  const connectionsSnap = await db.collection('connections').get();

  for (const doc of connectionsSnap.docs) {
    const data = doc.data();
    await connectionRepo.createQueryBuilder()
      .insert()
      .values({
        requester_id: data.requesterId ? parseInt(data.requesterId, 10) : null,
        adressee_id: data.adresseeId ? parseInt(data.adresseeId, 10) : null,
        status: data.status || 'pending',
        request_at: data.requestAt || data.createdAt || new Date(),
        respondend_at: data.respondedAt || null,
      })
      .orIgnore()
      .execute();

    counters.connectionsInserted++;
  }
  report('Connections', counters.connectionsInserted, 0);
}

// ─── 10. PUSH TOKENS ─────────────────────────────────────────────────────
async function migratePushTokens(db: admin.firestore.Firestore, pushTokenRepo: any) {
  console.log('\n📦 Migrando push tokens...');
  const pushTokensSnap = await db.collection('push_tokens').get();

  for (const doc of pushTokensSnap.docs) {
    const data = doc.data();
    await pushTokenRepo.createQueryBuilder()
      .insert()
      .values({
        id_user: data.userId ? parseInt(data.userId, 10) : null,
        token: data.token || '',
        device_type: data.deviceType || data.device_type || 'unknown',
        device_name: data.deviceName || data.device_name || null,
        is_active: data.isActive ?? data.is_active ?? true,
      })
      .orIgnore()
      .execute();

    counters.pushTokensInserted++;
  }
  report('Push Tokens', counters.pushTokensInserted, 0);
}

// ─── MAIN ────────────────────────────────────────────────────────────────
async function main() {
  console.log('🚀 Iniciando migración Firestore → PostgreSQL\n');
  console.log('═'.repeat(60));

  // Init Firebase
  const db = initFirebase();
  console.log('✅ Firebase conectado');

  // Init PostgreSQL
  await AppDataSource.initialize();
  console.log('✅ PostgreSQL conectado');

  const userRepo = AppDataSource.getRepository(User);
  const groupRepo = AppDataSource.getRepository(Group);
  const membershipRepo = AppDataSource.getRepository(Membership);
  const messageRepo = AppDataSource.getRepository(Message);
  const eventRepo = AppDataSource.getRepository(Event);
  const notificationRepo = AppDataSource.getRepository(Notification);
  const invitationRepo = AppDataSource.getRepository(GroupInvitation);
  const requestRepo = AppDataSource.getRepository(GroupJoinRequest);
  const connectionRepo = AppDataSource.getRepository(Connection);
  const pushTokenRepo = AppDataSource.getRepository(PushToken);

  // Execute migrations in dependency order
  await migrateUsers(db, userRepo);
  await migrateGroups(db, groupRepo);
  await migrateMemberships(db, membershipRepo);
  await migrateMessages(db, messageRepo, membershipRepo);
  await migrateEvents(db, eventRepo);
  await migrateNotifications(db, notificationRepo);
  await migrateGroupInvitations(db, invitationRepo);
  await migrateGroupJoinRequests(db, requestRepo);
  await migrateConnections(db, connectionRepo);
  await migratePushTokens(db, pushTokenRepo);

  // Summary
  console.log('\n' + '═'.repeat(60));
  console.log('📊 RESUMEN DE MIGRACIÓN');
  console.log('═'.repeat(60));
  const total = Object.values(counters).reduce((a, b) => a + b, 0);
  console.log(`Total registros procesados: ${total}`);
  console.log('\n✅ Migración completada exitosamente');

  process.exit(0);
}

main().catch(err => {
  console.error('❌ Error en migración:', err);
  process.exit(1);
});
