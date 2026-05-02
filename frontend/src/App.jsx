import { useState } from "react";
import Upload from "./components/Upload";
import Chat from "./components/Chat";
import VoiceChat from "./components/VoiceChat";

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [fileName, setFileName] = useState("");

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-2xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">📄 DocChat</h1>
          {isReady && (
            <span className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full">
              ✓ {fileName}
            </span>
          )}
        </div>

        <Upload
          onUploaded={(name) => {
            setFileName(name);
            setIsReady(true);
          }}
        />

        {isReady && (
          <>
            <VoiceChat />
            <div className="border-t pt-4">
              <Chat />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
