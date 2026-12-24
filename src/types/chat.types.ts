export interface Chat {
  id: number;
  type: "direct" | "group";
  createdAt: Date;
}
export interface ChatSummary {
  chatId: number;
  memberIds: number[];
  createdAt: Date;
}
export interface FirestoreMessage {
  id: string;
  chatId: number;
  senderId: number;
  text: string;
  createdAt: string | null;
  readBy: number[];
  readAt: Record<string, string | null>;
}
export interface MessagePage {
  messages: FirestoreMessage[];
  nextCursor: string | null;
}
