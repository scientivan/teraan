// Runs a sealed seller method inside a QuickJS WebAssembly sandbox.
// The method gets its input and nothing else: no fetch, no filesystem, no clock, no randomness
// other than a seed in the input. It returns a structured result and a prompt; the harness (not
// the method) makes the model call, so the method cannot reach the network.
import { getQuickJS, shouldInterruptAfterDeadline } from "quickjs-emscripten";

export type MethodOutput = { result: unknown; explainPrompt: string };

export async function runInSandbox(source: string, input: unknown, timeoutMs = 5000): Promise<MethodOutput> {
  const QuickJS = await getQuickJS();
  const runtime = QuickJS.newRuntime();
  runtime.setMemoryLimit(32 * 1024 * 1024);
  runtime.setMaxStackSize(1024 * 1024);
  runtime.setInterruptHandler(shouldInterruptAfterDeadline(Date.now() + timeoutMs));
  const vm = runtime.newContext();
  try {
    const code = `${source}\n;JSON.stringify(run(${JSON.stringify(input)}));`;
    const res = vm.evalCode(code);
    if (res.error) {
      const err = vm.dump(res.error);
      res.error.dispose();
      throw new Error(`method failed in sandbox: ${JSON.stringify(err)}`);
    }
    const json = vm.getString(res.value);
    res.value.dispose();
    return JSON.parse(json) as MethodOutput;
  } finally {
    vm.dispose();
    runtime.dispose();
  }
}
