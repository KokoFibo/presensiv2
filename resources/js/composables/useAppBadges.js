import { reactive } from 'vue';
import { attendanceFetch } from '../api';
import { useSession } from './useSession';

const session = useSession();
const state = reactive({
    approvalPending: 0,
    leaveUnread: false,
    notificationUnread: 0,
    featureEnabled: null,
    refreshing: false,
});

function seenKey() {
    const user = session.state.user;

    return user ? `presensi.leave_seen_at:${user.db_code}:${user.nip}` : null;
}

function seenAt() {
    const key = seenKey();

    if (!key) {
        return null;
    }

    let value = null;

    try {
        value = localStorage.getItem(key);
    } catch {
        return new Date().toISOString();
    }

    if (value) {
        return value;
    }

    const now = new Date().toISOString();
    try {
        localStorage.setItem(key, now);
    } catch {
        // The indicator remains in memory for the current tab.
    }

    return now;
}

async function refresh() {
    if (!session.state.user || state.refreshing) {
        return;
    }

    state.refreshing = true;
    const role = Number(session.state.user.role);

    try {
        if ([3, 4].includes(role)) {
            const approvals = await attendanceFetch('/leave/approvals');
            state.featureEnabled = Boolean(approvals.feature_enabled);
            state.approvalPending = Number(approvals.pending_count || 0);
        } else {
            state.approvalPending = 0;
        }
    } catch {
        state.approvalPending = 0;
    }

    try {
        if ([1, 3, 4].includes(role)) {
            const payload = await attendanceFetch('/leave');
            state.featureEnabled = Boolean(payload.feature_enabled);
            state.notificationUnread = Number(payload.notification_unread_count || 0);
            const lastSeen = seenAt();
            state.leaveUnread = (payload.requests || []).some((request) => (
                ['approved', 'rejected'].includes(request.status)
                && request.updated_at
                && (!lastSeen || new Date(request.updated_at).getTime() > new Date(lastSeen).getTime())
            ));
        } else {
            state.leaveUnread = false;
            state.notificationUnread = 0;
        }
    } catch {
        state.leaveUnread = false;
        state.notificationUnread = 0;
    } finally {
        state.refreshing = false;
    }
}

function markLeaveSeen() {
    const key = seenKey();
    state.leaveUnread = false;

    if (key) {
        try {
            localStorage.setItem(key, new Date().toISOString());
        } catch {
            // The current in-memory state is still cleared.
        }
    }
}

export function useAppBadges() {
    return {
        state,
        refresh,
        markLeaveSeen,
    };
}

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data?.type === 'notification-received') {
            refresh();
        }
    });
}
