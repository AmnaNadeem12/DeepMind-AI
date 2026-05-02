import { useDropzone } from "react-dropzone";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useState } from "react";

const BACKEND = "http://localhost:8000";

export default function Upload({ onUploaded }) {
  const [status, setStatus] = useState("idle");
  const insertChunk = useMutation(api.documents.insertChunk);

  const onDrop = async ([file]) => {
    if (!file) return;
    setStatus("uploading");

    try {
      const formData = new FormData();
      formData.append("file", file);

      console.log("Sending to:", `${BACKEND}/upload`);

      const res = await fetch(`${BACKEND}/upload`, {
        method: "POST",
        body: formData,
      });

      console.log("Response status:", res.status);
      const json = await res.json();
      console.log("Chunks received:", json.chunks?.length);

      const { chunks } = json;

      for (const chunk of chunks) {
        await insertChunk({
          fileName: file.name,
          content: chunk.content,
          embedding: chunk.embedding,
          chunkIndex: chunk.index,
        });
      }

      setStatus("done");
      onUploaded(file.name);
    } catch (err) {
      console.error("Upload error:", err);
      setStatus("error");
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
  });

  const statusMsg = {
    idle: isDragActive ? "Drop it here!" : "Drag & drop a PDF, or click to select",
    uploading: "⏳ Processing & indexing...",
    done: "✅ Ready to chat!",
    error: "❌ Something went wrong. Try again.",
  };

  return (
    <div
      {...getRootProps()}
      className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition
        ${status === "done" ? "border-green-400 bg-green-50" : "border-blue-400 hover:bg-blue-50"}
        ${status === "uploading" ? "opacity-60 pointer-events-none" : ""}`}
    >
      <input {...getInputProps()} />
      <p className="text-gray-500 text-sm">{statusMsg[status]}</p>
    </div>
  );
}