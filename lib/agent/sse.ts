// Server-Sent Events response helper for the agent routes.
export function sseResponse(run: (send: (event: string, data: unknown) => void) => Promise<void>) {
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => controller.enqueue(new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      try { await run(send); } catch (e) { send("error", { message: String(e).slice(0, 300) }); } finally { controller.close(); }
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform" } });
}

// Trades move testnet funds, so the public deployment asks for DEMO_PASSCODE before executing.
export function passcodeOk(passcode: string | undefined) {
  const required = process.env.DEMO_PASSCODE;
  return !required || passcode === required;
}
