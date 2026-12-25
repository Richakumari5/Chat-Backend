import test from "node:test";
import assert from "node:assert/strict";

import {
  createChatSchema,
  getMessagesSchema,
  sendMessageSchema,
} from "../dist/validations/chat.validation.js";
import { parseDatabaseId } from "../dist/utils/database-id.js";

test("create chat validation accepts two positive user IDs", () => {
  const result = createChatSchema.safeParse({
    body: { userAId: 1, userBId: 2 },
    params: {},
    query: {},
  });

  assert.equal(result.success, true);
});

test("send message validation rejects whitespace-only text", () => {
  const result = sendMessageSchema.safeParse({
    params: { chatId: "1" },
    body: { senderId: 1, text: "   " },
    query: {},
  });

  assert.equal(result.success, false);
});

test("message pagination applies the default limit", () => {
  const result = getMessagesSchema.safeParse({
    params: { chatId: "1" },
    body: {},
    query: {},
  });

  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.query.limit, 50);
  }
});

test("PostgreSQL BIGINT IDs are normalized to safe numbers", () => {
  assert.equal(parseDatabaseId("42"), 42);
  assert.throws(() => parseDatabaseId("9007199254740992"), {
    message: "Internal server error",
  });
});
