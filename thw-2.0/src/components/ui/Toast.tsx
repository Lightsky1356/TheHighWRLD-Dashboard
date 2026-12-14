export interface ToastMessage {
  id: number;
  text: string;
  tone: "info" | "success" | "error";
}

const tones = {
  info: "border-violet-400/30 bg-violet-500/15 text-violet-100",
  success: "border-emerald-400/30 bg-emerald-500/15 text-emerald-100",
  error: "border-red-400/30 bg-red-500/15 text-red-100",
};

export function ToastStack({ messages }: { messages: ToastMessage[] }) {
  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-50 flex w-80 flex-col gap-2" aria-live="polite">
      {messages.map((message) => (
        <div key={message.id} className={`thw-glass rounded-xl border px-4 py-3 text-xs font-semibold ${tones[message.tone]}`}>
          {message.text}
        </div>
      ))}
    </div>
  );
}
