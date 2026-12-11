export function workerClient(worker: Worker, signal: AbortSignal) {
    let serial = 0;
    function call<T>(name: string, ...args: unknown[]): Promise<T> {
        signal.throwIfAborted();
        return new Promise((resolve, reject) => {
            const id = ++serial;
            const cleanup = () => {
                clearTimeout(timer);
                signal.removeEventListener("abort", abort);
                worker.onmessage = null;
                worker.onerror = null;
            };
            const abort = () => {
                cleanup();
                reject(new DOMException("Cancelled", "AbortError"));
            };
            const fail = () => {
                cleanup();
                reject(Error("Translation engine unavailable"));
            };
            const timer = setTimeout(fail, 90000);
            signal.addEventListener("abort", abort, { once: true });
            worker.onerror = fail;
            worker.onmessage = (e) => {
                if (e.data.id !== id) {
                    return;
                }
                cleanup();
                if (e.data.error) {
                    reject(Error("Translation failed"));
                } else {
                    resolve(e.data.result);
                }
            };
            worker.postMessage({ id, name, args });
        });
    }
    return call;
}
