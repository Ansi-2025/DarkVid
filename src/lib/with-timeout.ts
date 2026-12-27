export async function withTimeout<T>(
  operation: PromiseLike<T>,
  label: string,
  timeoutMs = 12000,
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      Promise.resolve(operation),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error(`${label} excedeu ${Math.round(timeoutMs / 1000)} segundos. Verifique a conexão e as credenciais do Supabase.`)),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
