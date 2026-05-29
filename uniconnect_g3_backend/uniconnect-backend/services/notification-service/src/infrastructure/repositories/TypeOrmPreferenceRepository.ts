import { IPreferenceRepository, UserPreferences } from '../../application/use-cases/SendNotification';

const DEFAULT_PREFERENCES: UserPreferences = {
  userId: '',
  enabledChannels: {
    in_app: true,
    email: true,
    push: true,
  },
};

export class TypeOrmPreferenceRepository implements IPreferenceRepository {
  private cache: Map<string, UserPreferences> = new Map();

  async getPreferences(userId: string): Promise<UserPreferences> {
    const cached = this.cache.get(userId);
    if (cached) return cached;

    const prefs = {
      ...DEFAULT_PREFERENCES,
      userId,
    };
    this.cache.set(userId, prefs);
    return prefs;
  }

  async setPreferences(userId: string, preferences: Partial<UserPreferences['enabledChannels']>): Promise<void> {
    const current = await this.getPreferences(userId);
    const updated: UserPreferences = {
      ...current,
      enabledChannels: { ...current.enabledChannels, ...preferences } as Record<string, boolean>,
    };
    this.cache.set(userId, updated);
  }
}
