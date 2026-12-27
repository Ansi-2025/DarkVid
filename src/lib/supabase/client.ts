import { createBrowserClient } from "@supabase/ssr";

const networkTimeoutMs = 30000;

const timedFetch: typeof fetch = async (input, init) => {
  const controller = new AbortController();
  const requestSignal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
  const forwardAbort = () => controller.abort(requestSignal?.reason);

  if (requestSignal?.aborted) {
    forwardAbort();
  } else {
    requestSignal?.addEventListener("abort", forwardAbort, { once: true });
  }

  const timeoutId = setTimeout(
    () => controller.abort(new DOMException("A solicitação excedeu o tempo limite.", "TimeoutError")),
    networkTimeoutMs,
  );

  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
    requestSignal?.removeEventListener("abort", forwardAbort);
  }
};

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  return createBrowserClient(url, anonKey, {
    global: {
      fetch: timedFetch,
    },
  });
}
