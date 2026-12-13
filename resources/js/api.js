const inferredApiBase = window.location.hostname.endsWith('yifang.co.id')
    ? 'https://presensidbv2.yifang.co.id/api'
    : 'http://127.0.0.1:8001/api';

const API_BASE = (import.meta.env.VITE_API_URL || inferredApiBase)
    .replace(/\/+$/, '')
    .replace(/\/v1$/, '');

let authToken = null;
let attendanceSession = null;
let attendanceRefreshHandler = null;

export class ApiError extends Error {
    constructor(message, status, errors = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
    }
}

export function setAuthToken(token) {
    authToken = token || null;
}

export function setAttendanceSession(session) {
    attendanceSession = session || null;
}

export function setAttendanceRefreshHandler(handler) {
    attendanceRefreshHandler = handler || null;
}

export async function apiFetch(path, { method = 'GET', body = null, auth = true } = {}) {
    const headers = { Accept: 'application/json' };
    const requestToken = auth ? authToken : null;
    if (body !== null) headers['Content-Type'] = 'application/json';
    if (requestToken) headers.Authorization = `Bearer ${requestToken}`;

    let response;
    try {
        response = await fetch(`${API_BASE}${path}`, {
            method,
            headers,
            body: body === null ? undefined : JSON.stringify(body),
        });
    } catch {
        throw new ApiError('Tidak dapat terhubung ke server presensi.', 0);
    }

    const data = response.status === 204 ? {} : await response.json().catch(() => ({}));

    if (!response.ok) {
        if (response.status === 401 && auth) {
            window.dispatchEvent(new CustomEvent('presensi:unauthorized', {
                detail: { token: requestToken },
            }));
        }

        throw new ApiError(
            data.message || 'Permintaan tidak dapat diproses.',
            response.status,
            data.errors || {},
        );
    }

    return data;
}

export async function attendanceFetch(path = '', options = {}, retryOnExpired = true) {
    if (!attendanceSession?.url || !attendanceSession?.token) {
        throw new ApiError('Sesi attendance belum tersedia.', 401);
    }

    const bodyIsFormData = options.body instanceof FormData;
    const headers = {
        Accept: 'application/json',
        Authorization: `Bearer ${attendanceSession.token}`,
    };
    if (options.body != null && !bodyIsFormData) headers['Content-Type'] = 'application/json';
    const requestBaseUrl = path.startsWith('/leave') || path.startsWith('/notifications')
        ? attendanceBaseUrl()
        : attendanceSession.url;
    const requestUrl = `${requestBaseUrl}${path}`;

    let response;

    try {
        response = await fetch(requestUrl, {
            method: options.method || 'GET',
            headers,
            body: options.body == null
                ? undefined
                : (bodyIsFormData ? options.body : JSON.stringify(options.body)),
        });
    } catch {
        throw new ApiError(
            `Tidak dapat terhubung ke ${requestUrl} dari ${window.location.origin}. Periksa koneksi, URL tenant, dan CORS.`,
            0,
        );
    }
    const data = response.status === 204 ? {} : await response.json().catch(() => ({}));

    if (!response.ok) {
        if (response.status === 401 && retryOnExpired && attendanceRefreshHandler) {
            try {
                await attendanceRefreshHandler();

                return attendanceFetch(path, options, false);
            } catch {
                // Use the original tenant error when the session cannot be refreshed.
            }
        }

        throw new ApiError(
            data.message || 'Data attendance tidak dapat dimuat.',
            response.status,
            data.errors || {},
        );
    }

    return data;
}

export function attendanceBaseUrl() {
    return (attendanceSession?.url || '').replace(/\/attendance\/?$/, '');
}
