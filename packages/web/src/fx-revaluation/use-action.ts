import { useRef, useState } from "react";

/** One request at a time; [Retry] repeats the last one. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);
  const last = useRef(() => {});
  function act<T>(send: () => Promise<T>, done: (value: T) => void, failed = (_: unknown) => {}) {
    last.current = () => act(send, done, failed);
    setBusy(true);
    setFailure(null);
    send()
      .then(done, (error: unknown) => {
        setFailure(error);
        failed(error);
      })
      .finally(() => setBusy(false));
  }
  return { busy, failure, act, retry: () => last.current() };
}
