import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from '@microsoft/signalr';
import { supabase } from './supabaseClient';

export type RealtimeConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected';

export interface AppointmentRealtimeEvent {
  appointmentId: string;
  action: 'created' | 'status-updated';
  status: string;
  petName: string;
  occurredAt: string;
}

const hubUrl =
  import.meta.env.VITE_SIGNALR_URL?.trim() ||
  'http://127.0.0.1:5080/hubs/appointments';

async function getAccessToken(): Promise<string> {
  if (!supabase) return '';
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? '';
}

export async function createAppointmentRealtimeConnection(
  onAppointmentChanged: (event: AppointmentRealtimeEvent) => void,
  onStatusChanged: (status: RealtimeConnectionStatus) => void
): Promise<HubConnection> {
  onStatusChanged('connecting');
  const connection = new HubConnectionBuilder()
    .withUrl(hubUrl, { accessTokenFactory: getAccessToken })
    .withAutomaticReconnect([0, 2000, 5000, 10000])
    .configureLogging(LogLevel.Warning)
    .build();

  connection.on('AppointmentChanged', onAppointmentChanged);
  connection.onreconnecting(() => onStatusChanged('reconnecting'));
  connection.onreconnected(() => onStatusChanged('connected'));
  connection.onclose(() => onStatusChanged('disconnected'));

  try {
    await connection.start();
    onStatusChanged('connected');
    return connection;
  } catch (error) {
    onStatusChanged('disconnected');
    throw error;
  }
}

export async function stopAppointmentRealtimeConnection(
  connection: HubConnection
): Promise<void> {
  connection.off('AppointmentChanged');
  if (connection.state !== HubConnectionState.Disconnected) {
    await connection.stop();
  }
}

export async function publishAppointmentChange(
  connection: HubConnection | null,
  event: Omit<AppointmentRealtimeEvent, 'occurredAt'>
): Promise<boolean> {
  if (!connection || connection.state !== HubConnectionState.Connected) {
    return false;
  }

  try {
    await connection.invoke('PublishAppointmentChange', {
      ...event,
      occurredAt: new Date().toISOString(),
    });
    return true;
  } catch {
    return false;
  }
}
