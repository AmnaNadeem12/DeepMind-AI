import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  documents: defineTable({
    fileName: v.string(),
    content: v.string(),
    embedding: v.array(v.number()),
    chunkIndex: v.number(),
  }).vectorIndex("by_embedding", {
    vectorField: "embedding",
    dimensions: 768,
  }),

  chatHistory: defineTable({
    question: v.string(),
    answer: v.string(),
    createdAt: v.number(),
  }),
});