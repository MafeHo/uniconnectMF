import type { User as SharedUser } from '@uniconnect/shared';

export class User implements SharedUser {
  id_user: number;
  uid: string;
  name: string;
  email: string;
  onboarding_completed: boolean;
  lastLogin?: Date | string | number;
  biography?: string;
  showEmail?: boolean;
  phone?: string;
  age?: number | string;
  studyPreference?: string;

  constructor(data: Partial<SharedUser>) {
    this.id_user = data.id_user || 0;
    this.uid = String(data.id_user || 0);
    this.name = data.name || '';
    this.email = data.email || '';
    this.onboarding_completed = data.onboarding_completed ?? false;
    this.lastLogin = data.lastLogin;
    this.biography = data.biography || '';
    this.showEmail = data.showEmail ?? true;
    this.phone = data.phone || '';
    this.age = data.age || '';
    this.studyPreference = data.studyPreference || '';
  }
}
