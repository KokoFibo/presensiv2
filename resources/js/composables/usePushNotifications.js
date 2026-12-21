import { reactive } from 'vue';
import { attendanceBaseUrl, attendanceFetch } from '../api';
import { useSession } from './useSession';
import { t } from '../i18n';

const session = useSession();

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
let activeIdentity = null;
let registeredIdentity = null;
let generation = 0;

function browserSupportsPush() {
    return 'Notification' in window
        && 'serviceWorker' in navigator
        && 'PushManager' in window;
}

function currentIdentity() {
    const user = session.state.user;

    if (!user) {
        return null;
    }

    return [user.db_code || '', user.nip || '', attendanceBaseUrl()].join('|');
}

function resetPushState() {
    generation += 1;
    initialization = null;
    registeredIdentity = null;
    state.ready = false;
    state.supported = false;
    state.publicKey = null;
    state.permission = browserSupportsPush() ? Notification.permission : 'unsupported';
    state.subscribed = false;
    state.processing = false;
    state.error = null;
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

function sameApplicationServerKey(subscription, publicKey) {
    const current = subscription?.options?.applicationServerKey;

    if (!current || !publicKey) {
        return false;
    }

    const expected = urlBase64ToUint8Array(publicKey);
    const actual = new Uint8Array(current);

    return actual.length === expected.length
        && actual.every((byte, index) => byte === expected[index]);
}

async function existingSubscription() {
    const registration = await navigator.serviceWorker.getRegistration();

    return registration?.pushManager.getSubscription() || null;
}

async function registerSubscription(subscription) {
    const identity = currentIdentity();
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

    if (identity !== null && identity === currentIdentity()) {
        registeredIdentity = identity;
    }
}

async function provisionSubscription() {
    const registration = await navigator.serviceWorker.register('/sw.js?v=10');
    await registration.update();
    let subscription = await registration.pushManager.getSubscription();

    if (subscription && !sameApplicationServerKey(subscription, state.publicKey)) {
        await subscription.unsubscribe();
        subscription = null;
    }

    if (!subscription) {
        subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(state.publicKey),
        });
    }

    await registerSubscription(subscription);

    return subscription;
}

function shouldProvisionSubscription() {
    return state.permission === 'granted'
        && state.supported
        && Boolean(state.publicKey)
        && (registeredIdentity !== activeIdentity || !state.subscribed);
}

async function initialize() {
    const identity = currentIdentity();

    if (identity !== activeIdentity) {
        activeIdentity = identity;
        resetPushState();
    }

    if (identity === null || state.ready) {
        return;
    }
    if (initialization) {
        return initialization;
    }

    const currentGeneration = generation;
    initialization = (async () => {
        try {
            if (!browserSupportsPush()) {
                state.permission = 'unsupported';

                return;
            }

            state.permission = Notification.permission;
            const payload = await attendanceFetch('/notifications');
            if (generation !== currentGeneration) {
                return;
            }
            updatePublicKey(payload.push_public_key);
            state.subscribed = Boolean(await existingSubscription());
            if (generation !== currentGeneration) {
                return;
            }

            if (shouldProvisionSubscription()) {
                state.processing = true;
                await provisionSubscription();
                if (generation !== currentGeneration) {
                    return;
                }
                state.subscribed = true;
            }
        } catch (error) {
            if (generation === currentGeneration) {
                state.error = error.message || t('Notifikasi gagal diaktifkan');
            }
        } finally {
            if (generation === currentGeneration) {
                state.ready = true;
                state.processing = false;
            }
        }
    })().finally(() => {
        if (generation === currentGeneration) {
            initialization = null;
        }
    });

    return initialization;
}

async function refresh(publicKey) {
    const identity = currentIdentity();

    if (identity !== activeIdentity) {
        activeIdentity = identity;
        resetPushState();
    }

    state.error = null;

    if (identity === null) {
        return;
    }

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

    const currentGeneration = generation;
    try {
        state.subscribed = Boolean(await existingSubscription());
        if (generation !== currentGeneration) {
            return;
        }

        if (shouldProvisionSubscription()) {
            state.processing = true;
            await provisionSubscription();
            if (generation !== currentGeneration) {
                return;
            }
            state.subscribed = true;
        }
    } catch (error) {
        if (generation === currentGeneration) {
            state.error = error.message || t('Notifikasi gagal diaktifkan');
        }
    } finally {
        if (generation === currentGeneration) {
            state.processing = false;
        }
    }
}

async function activate() {
    state.error = null;

    if (!browserSupportsPush()) {
        return false;
    }

    const identity = currentIdentity();

    if (identity !== activeIdentity) {
        activeIdentity = identity;
        resetPushState();
    }
    if (identity === null) {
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

window.addEventListener('presensi:session-cleared', () => {
    activeIdentity = null;
    resetPushState();
});

export function usePushNotifications() {
    return {
        state,
        initialize,
        refresh,
        activate,
    };
}
