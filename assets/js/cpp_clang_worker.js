/**
 * TEENSCHOOLS — CLANG-WASM WEB WORKER JUDGE ENGINE (C++17 WebAssembly)
 * Biên dịch & chạy mã C++17 trực tiếp trên trình duyệt học sinh (0 tải server):
 *  - Dùng @live-codes/clang-wasm@0.3.0 (Clang + LLD + libc++ WASI sandbox).
 *  - Hỗ trợ đầy đủ STL + tự động ánh xạ #include <bits/stdc++.h> sang các header chuẩn C++17.
 *  - Hỗ trợ STDIN / STDOUT / STDERR, đo riêng thời gian biên dịch (compileMs) và chạy (runMs).
 *  - Chạy trong Web Worker riêng: main thread tự terminate khi vượt timeout -> báo TLE an toàn.
 */

const CLANG_WASM_VERSION = '0.3.0';
const CLANG_CDN_ROOT = `https://cdn.jsdelivr.net/npm/@live-codes/clang-wasm@${CLANG_WASM_VERSION}`;
const CLANG_SCRIPT_URL = `${CLANG_CDN_ROOT}/dist/clang-wasm.global.js`;
const CLANG_ASSETS_URL = `${CLANG_CDN_ROOT}/assets/`;

const BITS_STDCPP_HEADERS = [
    'iostream', 'iomanip', 'sstream', 'cstdio', 'cstdlib', 'cstring', 'cmath',
    'climits', 'cstdint', 'cassert', 'cctype', 'ctime', 'chrono',
    'vector', 'string', 'array', 'deque', 'list', 'stack', 'queue',
    'set', 'unordered_set', 'map', 'unordered_map', 'bitset',
    'algorithm', 'numeric', 'functional', 'utility', 'tuple', 'limits',
    'iterator', 'memory', 'complex'
].map(h => `#include <${h}>`).join('\n');

/**
 * Thay thế #include <bits/stdc++.h> bằng tập header chuẩn C++17 của libc++
 * và chèn #line để giữ nguyên số dòng khi báo lỗi biên dịch (CE).
 */
function preprocessCppSource(source) {
    const src = String(source || '');
    const lines = src.split(/\r?\n/);
    const out = [];
    let replaced = false;
    for (let i = 0; i < lines.length; i++) {
        if (/^\s*#\s*include\s*[<"]bits\/stdc\+\+\.h[>"]\s*(?:\/\/.*)?$/.test(lines[i])) {
            out.push(BITS_STDCPP_HEADERS);
            out.push(`#line ${i + 2} "main.cpp"`);
            replaced = true;
        } else {
            out.push(lines[i]);
        }
    }
    return replaced ? out.join('\n') : src;
}

let cppCompiler = null;
let cppLoading = null;

async function ensureCppCompiler() {
    if (cppCompiler) return cppCompiler;
    if (cppLoading) return cppLoading;

    cppLoading = (async () => {
        if (!self.clangWasm) {
            importScripts(CLANG_SCRIPT_URL);
        }
        if (!self.clangWasm || typeof self.clangWasm.createCompiler !== 'function') {
            throw new Error('Không tìm thấy self.clangWasm.createCompiler sau khi tải script.');
        }
        let lastPct = -1;
        const compiler = await self.clangWasm.createCompiler('cpp', {
            baseUrl: CLANG_ASSETS_URL,
            std: 'gnu++17',
            onProgress: (val) => {
                const pct = Math.max(0, Math.min(100, Math.round((Number(val) || 0) * 100)));
                if (pct !== lastPct) {
                    lastPct = pct;
                    self.postMessage({ type: 'progress', percent: pct });
                }
            }
        });
        cppCompiler = compiler;
        return compiler;
    })();

    try {
        return await cppLoading;
    } catch (err) {
        cppLoading = null;
        throw err;
    }
}

self.onmessage = async function (event) {
    const msg = event.data || {};
    const reqId = msg.reqId || 0;

    if (msg.type === 'init') {
        try {
            await ensureCppCompiler();
            self.postMessage({ type: 'ready', reqId });
        } catch (err) {
            self.postMessage({
                type: 'error',
                reqId,
                error: 'Không tải được trình biên dịch C++17: ' + (err && err.message ? err.message : String(err))
            });
        }
        return;
    }

    if (msg.type === 'run') {
        const rawCode = String(msg.code || '');
        let stdinText = String(msg.stdin || '');
        if (stdinText.length > 0 && !stdinText.endsWith('\n')) {
            stdinText += '\n';
        }
        try {
            const compiler = await ensureCppCompiler();
            const processedCode = preprocessCppSource(rawCode);
            const t0 = performance.now();
            const res = await compiler.run(processedCode, stdinText, {
                std: 'gnu++17',
                fileName: 'main.cpp'
            });
            const totalMs = Math.max(1, Math.round(performance.now() - t0));
            const compileMs = Math.max(0, Math.round(Number(res.compileMs) || 0));
            const runMs = res.runMs != null ? Math.max(1, Math.round(Number(res.runMs))) : 0;

            const hasCompileErrors = Array.isArray(res.errors) && res.errors.length > 0 && res.exitCode === null;
            if (hasCompileErrors) {
                self.postMessage({
                    type: 'result',
                    reqId,
                    ok: false,
                    stdout: '',
                    stderr: res.errors.join('\n'),
                    errorType: 'CE',
                    compileMs,
                    runMs: 0,
                    elapsedMs: compileMs || totalMs,
                    truncated: false
                });
                return;
            }

            const ok = (res.exitCode === 0);
            const stdoutStr = String(res.stdout || '');
            let stderrStr = String(res.stderr || '');
            if (!ok && !stderrStr) {
                stderrStr = `Runtime Error (exit code: ${res.exitCode})`;
            }
            const truncated = stdoutStr.length > 200000;

            self.postMessage({
                type: 'result',
                reqId,
                ok,
                stdout: truncated ? stdoutStr.slice(0, 200000) : stdoutStr,
                stderr: stderrStr.slice(0, 60000),
                errorType: ok ? '' : 'RE',
                compileMs,
                runMs,
                elapsedMs: runMs || totalMs,
                truncated
            });
        } catch (err) {
            self.postMessage({
                type: 'result',
                reqId,
                ok: false,
                stdout: '',
                stderr: err && err.message ? err.message : String(err),
                errorType: 'WorkerError',
                compileMs: 0,
                runMs: 0,
                elapsedMs: 0,
                truncated: false
            });
        }
    }
};
