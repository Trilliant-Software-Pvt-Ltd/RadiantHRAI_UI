import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { env } from '@/config/env';

export function createSignalRConnection() {
  if (!env.signalRHubUrl) return null;

  return new HubConnectionBuilder()
    .withUrl(env.signalRHubUrl, { withCredentials: true })
    .withAutomaticReconnect()
    .configureLogging(LogLevel.Warning)
    .build();
}
