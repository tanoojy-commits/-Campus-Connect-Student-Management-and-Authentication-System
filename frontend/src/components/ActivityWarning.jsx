import { useEffect, useState } from "react";

export default function ActivityWarning() {
  const [warning, setWarning] = useState("");
  useEffect(() => {
    const show = (event) => setWarning(event.detail);
    window.addEventListener("cc:activity-warning", show);
    return () => window.removeEventListener("cc:activity-warning", show);
  }, []);
  if (!warning) return null;
  return <div role="alert" className="fixed bottom-4 right-4 z-50 max-w-sm rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 shadow-lg">
    <p>{warning}</p>
    <button className="mt-2 font-semibold underline" onClick={() => setWarning("")}>Dismiss</button>
  </div>;
}
