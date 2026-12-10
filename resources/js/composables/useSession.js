import { computed, reactive } from 'vue';
import { apiFetch, setAttendanceSession, setAuthToken } from '../api';

const TOKEN_KEY = 'presensi.token';
const EXPIRY_KEY = 'presensi.expires_at';
const ATTENDANCE_URL_KEY = 'presensi.attendance_url';
const ATTENDANCE_TOKEN_KEY = 'presensi.attendance_token';
const ATTENDANCE_EXPIRY_KEY = 'presensi.attendance_expires_at';
const state = reactive({
    user: null,
    booting: true,
    token: null,
    attendance: null,
});

let restorePromise = null;

function activeStorage() {
    return localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
}

function clearStoredSession() {
    for (const storage of [localStorage, sessionStorage]) {
        for (const key of [
            TOKEN_KEY,
            EXPIRY_KEY,
            ATTENDANCE_URL_KEY,
            ATTENDANCE_TOKEN_KEY,
            ATTENDANCE_EXPIRY_KEY,
        ]) {
            storage.removeItem(key);
        }
    }
}

function persistAttendance(attendance, storage) {
    if (!attendance) {
        return;
    }

    storage.setItem(ATTENDANCE_URL_KEY, attendance.url);
    storage.setItem(ATTENDANCE_TOKEN_KEY, attendance.token);
    storage.setItem(ATTENDANCE_EXPIRY_KEY, attendance.expires_at);
    state.attendance = attendance;
    setAttendanceSession(attendance);
}

function persistSession(payload, remember) {
    clearStoredSession();
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(TOKEN_KEY, payload.token);
    storage.setItem(EXPIRY_KEY, payload.expires_at);
    persistAttendance(payload.attendance, storage);
    state.token = payload.token;
    state.user = payload.user;
    setAuthToken(payload.token);
}

function clearSession() {
    clearStoredSession();
    state.token = null;
    state.user = null;
    state.attendance = null;
    setAuthToken(null);
    setAttendanceSession(null);
}

async function refreshAttendance() {
    const payload = await apiFetch('/v1/auth/attendance-session', { method: 'POST' });
    persistAttendance(payload.attendance, activeStorage());

    return payload.attendance;
}

async function restore() {
    if (restorePromise) return restorePromise;

    restorePromise = (async () => {
        const storage = activeStorage();
        const token = storage.getItem(TOKEN_KEY);
        const expiresAt = storage.getItem(EXPIRY_KEY);

        if (!token || !expiresAt || new Date(expiresAt).getTime() <= Date.now()) {
            clearSession();
            state.booting = false;
            return;
        }

        setAuthToken(token);
        state.token = token;

        const attendance = {
            url: storage.getItem(ATTENDANCE_URL_KEY),
            token: storage.getItem(ATTENDANCE_TOKEN_KEY),
            expires_at: storage.getItem(ATTENDANCE_EXPIRY_KEY),
        };

        if (attendance.url && attendance.token && attendance.expires_at) {
            state.attendance = attendance;
            setAttendanceSession(attendance);
        }

        try {
            const payload = await apiFetch('/v1/auth/me');
            state.user = payload.user;
        } catch (error) {
            if (error.status === 401) {
                clearSession();
            }

            state.booting = false;
            return;
        }

        try {
            if (
                !state.attendance
                || new Date(state.attendance.expires_at).getTime() <= Date.now() + 60_000
            ) {
                await refreshAttendance();
            }
        } catch {
            state.attendance = null;
            setAttendanceSession(null);
        } finally {
            state.booting = false;
        }
    })();

    return restorePromise;
}

async function login(email, password, remember = false) {
    const payload = await apiFetch('/v1/auth/login', {
        method: 'POST',
        body: { email, password },
        auth: false,
    });
    persistSession(payload, remember);

    return payload.user;
}

async function logout() {
    try {
        await apiFetch('/v1/auth/logout', { method: 'POST' });
    } finally {
        clearSession();
    }
}

async function changePassword(payload) {
    const response = await apiFetch('/v1/auth/change-password', {
        method: 'POST',
        body: payload,
    });
    const storage = activeStorage();
    storage.setItem(TOKEN_KEY, response.token);
    state.token = response.token;
    setAuthToken(response.token);
    await refreshUser();
    await refreshAttendance();

    return response;
}

function setUser(user) {
    state.user = user;
}

async function refreshUser() {
    const payload = await apiFetch('/v1/auth/me');
    state.user = payload.user;

    return payload.user;
}

window.addEventListener('presensi:unauthorized', (event) => {
    const rejectedToken = event.detail?.token;

    if (!rejectedToken || rejectedToken === state.token) {
        clearSession();
    }
});

export function useSession() {
    return {
        state,
        user: computed(() => state.user),
        authenticated: computed(() => Boolean(state.user)),
        login,
        logout,
        restore,
        refreshUser,
        refreshAttendance,
        changePassword,
        clearSession,
        setUser,
    };
}
