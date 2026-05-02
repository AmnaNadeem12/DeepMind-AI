import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const insertChunk = mutation({
  args: {
    fileName: v.string(),
    content: v.string(),
    embedding: v.array(v.number()),
    chunkIndex: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("documents", args);
  },
});

export const searchSimilar = query({
  args: {
    embedding: v.array(v.number()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { embedding, limit = 5 }) => {
    const results = await ctx.db
      .query("documents")
      .withIndex("by_embedding")
      .vectorSearch("embedding", embedding, { limit })
      .collect();
    return results;
  },
});

export const saveChatTurn = mutation({
  args: {
    question: v.string(),
    answer: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("chatHistory", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

export const getChatHistory = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("chatHistory")
      .order("desc")
      .take(20);
  },
});
