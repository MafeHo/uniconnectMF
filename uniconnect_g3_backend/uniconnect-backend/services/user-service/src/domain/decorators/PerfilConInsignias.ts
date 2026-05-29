import { PerfilDecorator, PerfilComponent } from './PerfilDecorator';

export class PerfilConInsignias extends PerfilDecorator {
  constructor(perfil: PerfilComponent) {
    super(perfil);
  }

  getProfileData(): Record<string, unknown> {
    const baseData = super.getProfileData();
    const stats = (baseData.estadisticas as Record<string, number> | undefined) || { gruposCreados: 0, gruposParticipa: 0, mensajesEnviados: 0 };

    const insignias: string[] = [];

    if ((stats.mensajesEnviados || 0) > 10) {
      insignias.push('Comunicador Frecuente');
    }
    if ((stats.mensajesEnviados || 0) >= 50) {
      insignias.push('Gran Hablador');
    }
    if ((stats.gruposCreados || 0) >= 1) {
      insignias.push('Líder de Estudio');
    }
    if ((stats.gruposParticipa || 0) >= 3) {
      insignias.push('Colaborador Activo');
    }

    return {
      ...baseData,
      insignias
    };
  }
}
