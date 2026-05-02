import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";

export const ingestPDF = action({
  args: {
    fileName: v.string(),
    base64PDF: v.string(),
  },
  handler: async (ctx, { fileName, base64PDF }) => {
    const res = await fetch(`${process.env.BACKEND_URL}/upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileName, base64PDF }),
    });

    const { chunks } = await res.json();

    for (const chunk of chunks) {
      await ctx.runMutation(api.documents.insertChunk, {
        fileName,
        content: chunk.content,
        embedding: chunk.embedding,
        chunkIndex: chunk.index,
      });
    }

    return { chunksIndexed: chunks.length };
  },
});
