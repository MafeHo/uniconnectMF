import { AppDataSource } from '@uniconnect/database';
import { DataSource } from 'typeorm';

/**
 * Test database helper for PostgreSQL.
 *
 * Usage in test files:
 *
 *   import { TestDB } from '../../test-helpers/test-db';
 *
 *   let dataSource: DataSource;
 *
 *   beforeAll(async () => {
 *     dataSource = await TestDB.connect();
 *   });
 *
 *   beforeEach(async () => {
 *     await TestDB.clearTables(dataSource);
 *   });
 *
 *   afterAll(async () => {
 *     await TestDB.disconnect(dataSource);
 *   });
 */
export class TestDB {
  /**
   * Connect to the test PostgreSQL database.
   * Reuses AppDataSource configuration with test env vars.
   */
  static async connect(): Promise<DataSource> {
    if (AppDataSource.isInitialized) {
      return AppDataSource;
    }

    await AppDataSource.initialize();
    return AppDataSource;
  }

  /**
   * Truncate all application tables while preserving schema.
   * Order matters: child tables first, parent tables last.
   * Uses CASCADE to handle FK dependencies automatically.
   */
  static async clearTables(dataSource?: DataSource): Promise<void> {
    const ds = dataSource || AppDataSource;
    if (!ds.isInitialized) return;

    // Disable FK checks temporarily, truncate, re-enable
    await ds.query('SET session_replication_role = replica');

    const tables = [
      'message',
      'file',
      'group_invitation',
      'group_join_request',
      'membership',
      'group',
      'event',
      'notification',
      'push_token',
      'token_blacklist',
      'connection',
      'enrollment',
      'course',
      'program',
      'academic_mapping',
      'section',
      'subject',
      'career',
      'academic_level',
      'formation_level',
      'faculty',
      'access',
      'permission',
      'role',
      'user',
    ];

    for (const table of tables) {
      try {
        await ds.query(`TRUNCATE TABLE "${table}" CASCADE`);
      } catch {
        // Table may not exist in some test contexts — skip silently
      }
    }

    await ds.query('SET session_replication_role = DEFAULT');
  }

  /**
   * Close the database connection.
   */
  static async disconnect(dataSource?: DataSource): Promise<void> {
    const ds = dataSource || AppDataSource;
    if (ds.isInitialized) {
      await ds.destroy();
    }
  }

  /**
   * Create a test user fixture and return the entity.
   */
  static async createUserFixture(
    overrides: Partial<Record<string, unknown>> = {}
  ): Promise<any> {
    const ds = AppDataSource;
    const userRepo = ds.getRepository('User');

    const user = userRepo.create({
      full_name: `Test User ${Date.now()}`,
      email: `test${Date.now()}@ucaldas.edu.co`,
      password_hash: 'hashed_password_for_tests',
      ...overrides,
    });

    return userRepo.save(user);
  }

  /**
   * Create a test group fixture.
   */
  static async createGroupFixture(
    overrides: Partial<Record<string, unknown>> = {}
  ): Promise<any> {
    const ds = AppDataSource;
    const groupRepo = ds.getRepository('Group');

    const group = groupRepo.create({
      name: `Test Group ${Date.now()}`,
      subject_id: 'test-subject-id',
      creator_id: (overrides.creator_id as string) || 'test-creator-id',
      ...overrides,
    });

    return groupRepo.save(group);
  }
}
