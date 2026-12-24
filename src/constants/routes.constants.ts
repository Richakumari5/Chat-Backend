export const ROUTES = {
  HEALTH: "/health",
  READY: "/ready",

  CHAT: {
    BASE: "/chat",
    CREATE: "/create",
    SEND_MESSAGE: "/:chatId/message/send",
    GET_MESSAGES: "/:chatId/messages",
    MARK_READ: "/:chatId/message/:messageId/read",
    LAST_SEEN: "/:chatId/lastseen",
  },

  USER: {
    BASE: "/user",
    GET_CHATS: "/:userId/chats",
  },
} as const;
