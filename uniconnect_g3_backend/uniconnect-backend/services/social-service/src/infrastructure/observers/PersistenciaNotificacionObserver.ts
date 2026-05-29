import { IObserver } from '../../domain/observer/IObserver';
import { AppDataSource, Notification } from '@uniconnect/database';

export class PersistenciaNotificacionObserver extends IObserver {
  private repo = AppDataSource.getRepository(Notification);

  async update(event: string, data: Record<string, unknown>): Promise<void> {
    try {
      console.log(`[Observer Persistencia] Procesando evento: ${event}`);

      const standardizedType = this._mapEventType(event);

      const targetUser = (data.targetUserId || data.candidateId || data.userId) as number | undefined;

      const notification = this.repo.create({
        id_user: targetUser ? Number(targetUser) : undefined,
        message: this.generateMessage(event, data),
        is_read: false,
        related_entity_id: data.groupId ? Number(data.groupId) : undefined,
        notification_type: standardizedType,
        push_sent: false,
      });

      await this.repo.save(notification);
      console.log(`[Observer Persistencia] Notificación guardada en PostgreSQL para el usuario: ${targetUser}`);
    } catch (error) {
      console.error('[Observer Persistencia] Error persistiendo notificación:', error);
    }
  }

  generateMessage(event: string, data: Record<string, unknown>): string {
    switch (event) {
      case 'SOLICITUD_INGRESO':
        return `${data.userName} ha solicitado unirse a tu grupo ${data.groupName}.`;
      case 'MIEMBRO_ACEPTADO':
        return `Has sido aceptado en el grupo ${data.groupName}.`;
      case 'MIEMBRO_RECHAZADO':
        return `Tu solicitud para el grupo ${data.groupName} ha sido rechazada.`;
      case 'TRANSFERENCIA_ADMIN':
        return `Ahora eres el administrador del grupo ${data.groupName}.`;
      case 'TRANSFERENCIA_ADMIN_SOLICITADA':
      case 'ADMIN_TRANSFER_REQUESTED':
        return `${data.userName || 'Un administrador'} te ha solicitado ser el administrador del grupo ${data.groupName || 'tu grupo'}.`;
      case 'TRANSFERENCIA_ADMIN_ACEPTADA':
      case 'ADMIN_TRANSFER_COMPLETED':
        return `${data.userName || 'Un administrador'} ha aceptado ser el administrador del grupo ${data.groupName || 'tu grupo'}.`;
      case 'TRANSFERENCIA_ADMIN_RECHAZADA':
      case 'ADMIN_TRANSFER_REJECTED':
        return `${data.userName || 'Un administrador'} ha rechazado ser el administrador del grupo ${data.groupName || 'tu grupo'}.`;
      case 'NOTIFICACION_SISTEMA':
        if (data.type === 'group_request_accepted') {
          return `Tu solicitud para unirte al grupo ${data.groupName || 'seleccionado'} ha sido aceptada.`;
        }
        return String(data.message || '') || `Notificación del sistema para el grupo ${String(data.groupName || 'desconocido')}.`;
      case 'SESION_CREADA':
        return `Nueva sesión "${data.sessionTitle || 'sesión'}" programada en ${data.groupName || 'el grupo'}.`;
      case 'SESION_CANCELADA':
        return `La sesión "${data.sessionTitle || 'sesión'}" en ${data.groupName || 'el grupo'} fue cancelada.`;
      case 'DISPONIBILIDAD_ACTUALIZADA':
        return `${data.userName || 'Un participante'} actualizó su disponibilidad en ${data.groupName || 'el grupo'}.`;
      case 'RECORDATORIO_SESION':
        return `Recordatorio: La sesión "${data.sessionTitle || 'sesión'}" comienza pronto.`;
      default:
        return `Nueva notificación en el grupo ${String(data.groupName || 'desconocido')}.`;
    }
  }

  private _mapEventType(event: string): string {
    if (event === 'SOLICITUD_INGRESO') return 'group_request';
    if (event === 'NOTIFICACION_SISTEMA') return 'notification_system';
    if (event === 'SESION_CREADA' || event === 'SESION_CANCELADA') return 'session_update';
    if (event === 'DISPONIBILIDAD_ACTUALIZADA') return 'availability_update';
    if (event === 'RECORDATORIO_SESION') return 'session_reminder';
    return 'group_update';
  }
}
export default PersistenciaNotificacionObserver;
