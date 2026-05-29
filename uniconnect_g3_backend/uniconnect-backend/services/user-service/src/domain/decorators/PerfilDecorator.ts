export interface PerfilComponent {
  getProfileData(): Record<string, unknown>;
}

export class PerfilDecorator implements PerfilComponent {
  protected perfil: PerfilComponent;

  constructor(perfil: PerfilComponent) {
    this.perfil = perfil;
  }

  getProfileData(): Record<string, unknown> {
    return this.perfil.getProfileData();
  }
}
