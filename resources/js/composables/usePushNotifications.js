import { reactive } from 'vue';
import { attendanceFetch } from '../api';
import { t } from '../i18n';

const state = reactive({
    ready: false,
    supported: false,
    publicKey: null,
    permission: 'default',
    subscribed: false,
    processing: false,
    error: null,
});

let initialization = null;

function browserSupportsPush() {
    return 'Notification' in window
        && 'serviceWorker' in navigator
        && 'PushManager' in window;
}

function updatePublicKey(value) {
    state.publicKey = value || null;
    state.supported = browserSupportsPush() && Boolean(state.publicKey);
}

function urlBase64ToUint8Array(value) {
    const padding = '='.repeat((4 - (value.length % 4)) % 4);
    const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = window.atob(base64);

    return Uint8Array.from([...raw].map((character) => character.charCodeAt(0)));
}

async function existingSubscription() {
    const registration = await navigator.serviceWorker.getRegistration();

    return registration?.pushManager.getSubscription() || null;
}

async function registerSubscription(subscription) {
    const body = {
        ...subscription.toJSON(),
        content_encoding: 'aes128gcm',
    };
    const results = await Promise.allSettled([
        attendanceFetch('/notifications/push-subscriptions', { method: 'POST', body }),
        attendanceFetch('/leave/push-subscriptions', { method: 'POST', body }),
    ]);

    if (results.every((result) => result.status === 'rejected')) {
        throw results[0].reason || results[1].reason;
    }
}

async function provisionSubscription() {
    const registration = await navigator.serviceWorker.register('/sw.js?v=10');
    await registration.update();
    const existing = await registration.pushManager.getSubscription();
    const subscription = existing || await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(state.publicKey),
    });
    await registerSubscription(subscription);

    return subscription;
}

async function initialize() {
    if (state.ready) {
        return;
    }
    if (initialization) {
        return initialization;
    }

    initialization = (async () => {
        try {
            if (!browserSupportsPush()) {
                state.permission = 'unsupported';

                return;
            }

            state.permission = Notification.permission;
            const payload = await attendanceFetch('/notifications');
            updatePublicKey(payload.push_public_key);
            state.subscribed = Boolean(await existingSubscription());

            if (state.permission === 'granted' && state.supported && !state.subscribed) {
                state.processing = true;
                await provisionSubscription();
                state.subscribed = true;
            }
        } catch (error) {
            state.error = error.message || t('Notifikasi gagal diaktifkan');
        } finally {
            state.ready = true;
            state.processing = false;
        }
    })().finally(() => {
        initialization = null;
    });

    return initialization;
}

async function refresh(publicKey) {
    state.error = null;

    if (publicKey !== undefined) {
        updatePublicKey(publicKey);
    }

    if (!browserSupportsPush()) {
        state.permission = 'unsupported';
        state.supported = false;

        return;
    }

    state.permission = Notification.permission;

    if (!state.ready) {
        await initialize();

        return;
    }

    try {
        state.subscribed = Boolean(await existingSubscription());

        if (state.permission === 'granted' && state.supported && !state.subscribed) {
            state.processing = true;
            await provisionSubscription();
            state.subscribed = true;
        }
    } catch (error) {
        state.error = error.message || t('Notifikasi gagal diaktifkan');
    } finally {
        state.processing = false;
    }
}

async function activate() {
    state.error = null;

    if (!browserSupportsPush()) {
        return false;
    }
    if (!state.ready) {
        await initialize();
    }
    if (Notification.permission === 'denied') {
        state.permission = 'denied';

        return false;
    }

    state.processing = true;

    try {
        const permission = await Notification.requestPermission();
        state.permission = permission;

        if (permission !== 'granted') {
            throw new Error(t('Izin notifikasi tidak diberikan.'));
        }

        if (!state.publicKey) {
            const payload = await attendanceFetch('/notifications');
            updatePublicKey(payload.push_public_key);
        }
        if (!state.supported) {
            throw new Error(t('Notifikasi gagal diaktifkan'));
        }

        await provisionSubscription();
        state.subscribed = true;

        return true;
    } catch (error) {
        state.error = error.message || t('Notifikasi gagal diaktifkan');

        return false;
    } finally {
        state.processing = false;
    }
}

export function usePushNotifications() {
    return {
        state,
        initialize,
        refresh,
        activate,
    };
}
