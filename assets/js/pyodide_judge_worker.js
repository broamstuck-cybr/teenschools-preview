/**
 * TEENSCHOOLS — PYODIDE WEB WORKER JUDGE ENGINE (Python 3.12 WebAssembly)
 * Chạy mã Python của học sinh trong luồng riêng biệt (Web Worker):
 *  - Hỗ trợ đầy đủ sys.stdin / input() / sys.stdin.read() / stdout / stderr.
 *  - Đo thời gian thực thi chính xác (ms) trên từng test case.
 *  - Không làm đơ trình duyệt khi học sinh viết vòng lặp vô hạn (main thread tự terminate sau timeout -> báo TLE).
 */

let pyodide = null;
let pyodideLoading = null;

async function ensurePyodide() {
    if (pyodide) return pyodide;
    if (pyodideLoading) return pyodideLoading;
    pyodideLoading = (async () => {
        importScripts('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js');
        const py = await loadPyodide({
            indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/'
        });
        pyodide = py;
        return py;
    })();
    return pyodideLoading;
}

self.onmessage = async function (event) {
    const msg = event.data || {};
    const reqId = msg.reqId || 0;

    if (msg.type === 'init') {
        try {
            await ensurePyodide();
            self.postMessage({ type: 'ready', reqId });
        } catch (err) {
            self.postMessage({
                type: 'error',
                reqId,
                error: 'Không tải được Pyodide: ' + (err && err.message ? err.message : String(err))
            });
        }
        return;
    }

    if (msg.type === 'run') {
        const code = String(msg.code || '');
        const stdinText = String(msg.stdin || '');
        try {
            const py = await ensurePyodide();

            py.globals.set('__ts_user_code__', code);
            py.globals.set('__ts_user_stdin__', stdinText);

            const t0 = performance.now();
            const jsonResult = await py.runPythonAsync(`
import sys, io, json, traceback

class _LimitedIO(io.StringIO):
    def __init__(self, limit=200000):
        super().__init__()
        self._limit = limit
        self._written = 0
        self.truncated = False
    def write(self, s):
        if not s:
            return 0
        if self._written >= self._limit:
            self.truncated = True
            return len(s)
        remain = self._limit - self._written
        if len(s) > remain:
            super().write(s[:remain])
            self._written += remain
            self.truncated = True
            return len(s)
        self._written += len(s)
        return super().write(s)

_old_in, _old_out, _old_err = sys.stdin, sys.stdout, sys.stderr
_in_buf = io.StringIO(__ts_user_stdin__)
_out_buf = _LimitedIO()
_err_buf = _LimitedIO(60000)

sys.stdin = _in_buf
sys.stdout = _out_buf
sys.stderr = _err_buf

_ok = True
_err_type = ''
_err_msg = ''

try:
    _ns = {'__name__': '__main__'}
    exec(compile(__ts_user_code__, '<teenschools_dsa.py>', 'exec'), _ns)
except SystemExit as _se:
    if _se.code not in (None, 0):
        _ok = False
        _err_type = 'SystemExit'
        _err_msg = f'SystemExit({_se.code})'
except SyntaxError as _syn:
    _ok = False
    _err_type = 'SyntaxError'
    _err_msg = ''.join(traceback.format_exception_only(type(_syn), _syn))
except BaseException as _ex:
    _ok = False
    _err_type = type(_ex).__name__
    _tb = traceback.format_exc()
    _lines = _tb.splitlines()
    _err_msg = '\\n'.join(_lines[-8:]) if len(_lines) > 8 else _tb
finally:
    sys.stdin, sys.stdout, sys.stderr = _old_in, _old_out, _old_err

json.dumps({
    'ok': _ok,
    'stdout': _out_buf.getvalue(),
    'stderr': _err_buf.getvalue() + (('\\n' + _err_msg) if _err_msg else ''),
    'errorType': _err_type,
    'truncated': _out_buf.truncated
}, ensure_ascii=False)
`);
            const elapsedMs = Math.max(1, Math.round(performance.now() - t0));
            const parsed = JSON.parse(jsonResult);
            self.postMessage({
                type: 'result',
                reqId,
                ok: !!parsed.ok,
                stdout: parsed.stdout || '',
                stderr: parsed.stderr || '',
                errorType: parsed.errorType || '',
                truncated: !!parsed.truncated,
                elapsedMs
            });
        } catch (err) {
            self.postMessage({
                type: 'result',
                reqId,
                ok: false,
                stdout: '',
                stderr: err && err.message ? err.message : String(err),
                errorType: 'WorkerError',
                truncated: false,
                elapsedMs: 0
            });
        }
    }
};
