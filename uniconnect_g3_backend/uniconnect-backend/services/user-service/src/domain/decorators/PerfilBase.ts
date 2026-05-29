import { PerfilComponent } from './PerfilDecorator';

export class PerfilBase implements PerfilComponent {
  private profileData: Record<string, unknown>;

  constructor(profileData: Record<string, unknown>) {
    this.profileData = profileData;
  }

  getProfileData(): Record<string, unknown> {
    return this.profileData;
  }
}
