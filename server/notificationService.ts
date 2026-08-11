export interface NotificationPayload {
  deadlineId: string;
  vendorName: string;
  deadlineType: string;
  message: string;
  type: '7-day' | '1-day' | 'day-of' | 'general';
  valueAtRisk: number;
  deadlineDate: string;
}

export interface INotificationProvider {
  name: string;
  send(payload: NotificationPayload): Promise<boolean>;
}

// Default provider: In-App Database Notifications
export class InAppNotificationProvider implements INotificationProvider {
  name = 'In-App Badge & Activity Log';

  async send(payload: NotificationPayload): Promise<boolean> {
    console.log(`[NotificationService:InApp] Triggered alert for ${payload.vendorName}: ${payload.message}`);
    return true;
  }
}

// Extensible SendGrid/Email Stub Provider for future integration
export class SendGridEmailStubProvider implements INotificationProvider {
  name = 'SendGrid Email Service (Stub)';

  async send(payload: NotificationPayload): Promise<boolean> {
    console.log(`[NotificationService:SendGrid] [STUB] Would dispatch email for ${payload.vendorName} to user: ${payload.message}`);
    return true;
  }
}

// Extensible Web Push Stub Provider
export class WebPushStubProvider implements INotificationProvider {
  name = 'Web Push Notification Service (Stub)';

  async send(payload: NotificationPayload): Promise<boolean> {
    console.log(`[NotificationService:WebPush] [STUB] Would trigger push notification: ${payload.message}`);
    return true;
  }
}

export class NotificationService {
  private providers: INotificationProvider[] = [
    new InAppNotificationProvider(),
    new SendGridEmailStubProvider(),
    new WebPushStubProvider()
  ];

  async dispatch(payload: NotificationPayload): Promise<void> {
    for (const provider of this.providers) {
      try {
        await provider.send(payload);
      } catch (err) {
        console.error(`[NotificationService] Error in ${provider.name}:`, err);
      }
    }
  }
}

export const notificationService = new NotificationService();
