<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Avatar from 'primevue/avatar';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import Skeleton from 'primevue/skeleton';
import router, { navigate } from '../router';
import { attendanceFetch } from '../api';
import { useSession } from '../composables/useSession';
import BrandMark from '../components/BrandMark.vue';
import { dateLocale, roleLabel, t } from '../i18n';
import { useAppBadges } from '../composables/useAppBadges';

const session = useSession();
const badges = useAppBadges();
const online = ref(navigator.onLine);
const pwaInstalled = ref(window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true);
const notificationDialog = ref(false);
const notificationLoading = ref(false);
const notificationError = ref(null);
const notifications = ref([]);
const notificationPushKey = ref(null);
const notificationPushProcessing = ref(false);
const notificationPushPermission = ref('default');
const notificationPushSubscribed = ref(false);
let badgeTimer = null;
const nav = computed(() => {
    const items = [
        { label: t('Beranda'), href: '/', icon: 'pi pi-home' },
        { label: t('Presensi'), href: '/attendance', icon: 'pi pi-clock' },
        { label: t('Slip'), href: '/payslip', icon: 'pi pi-wallet' },
        {
            label: t('Cuti'),
            href: '/leave',
            icon: 'pi pi-calendar',
            hasBadge: badges.state.leaveUnread || badges.state.notificationUnread > 0,
        },
        { label: t('Profil'), href: '/profile', icon: 'pi pi-user' },
    ];

    if (
        [3, 4].includes(Number(session.state.user?.role))
        && badges.state.featureEnabled === true
    ) {
        items.splice(4, 0, {
            label: t('Approval'),
            href: '/leave-approvals',
            icon: 'pi pi-bell',
            hasBadge: badges.state.approvalPending > 0,
        });
    }

    return items;
});
const active = computed(() => (router.name === 'dashboard' ? '/' : `/${router.name}`));
const notificationPushSupported = computed(() => (
    'Notification' in window
    && 'serviceWorker' in navigator
    && 'PushManager' in window
    && Boolean(notificationPushKey.value)
));

function go(event, href) {
    event.preventDefault();
    navigate(href);
}

function updateConnectivity() {
    online.value = navigator.onLine;
}

function updatePwaInstalled() {
    pwaInstalled.value = window.matchMedia('(display-mode: standalone)').matches
        || window.navigator.standalone === true;
}

function refreshOnResume() {
    if (document.visibilityState === 'visible') {
        badges.refresh();
    }
}

function openPwaInstall() {
    window.dispatchEvent(new CustomEvent('presensi:install-pwa'));
}

function formatNotificationDate(value) {
    if (!value) {
        return '';
    }

    return new Intl.DateTimeFormat(dateLocale.value, {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(new Date(value));
}

async function refreshNotificationPushState() {
    if (!notificationPushSupported.value) {
        return;
    }

    notificationPushPermission.value = Notification.permission;

    try {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        notificationPushSubscribed.value = Boolean(subscription);
    } catch {
        notificationPushSubscribed.value = false;
    }
}

async function loadNotifications() {
    notificationLoading.value = true;
    notificationError.value = null;

    try {
        const payload = await attendanceFetch('/notifications');
        notifications.value = payload.notifications || [];
        notificationPushKey.value = payload.push_public_key || null;
        badges.state.notificationUnread = Number(payload.unread_count || 0);
        await refreshNotificationPushState();
    } catch (error) {
        notificationError.value = error.message;
    } finally {
        notificationLoading.value = false;
    }
}

async function openNotifications() {
    notificationDialog.value = true;
    await loadNotifications();
}

async function markNotificationRead(notification) {
    if (notification.read_at) {
        return;
    }

    const payload = await attendanceFetch(`/notifications/${notification.id}/read`, {
        method: 'POST',
    });
    notification.read_at = new Date().toISOString();
    badges.state.notificationUnread = Number(payload.unread_count || 0);
}

async function openNotification(notification) {
    try {
        await markNotificationRead(notification);
        notificationDialog.value = false;
        navigate(notification.action_url || '/');
    } catch (error) {
        notificationError.value = error.message;
    }
}

async function markAllNotificationsRead() {
    try {
        const payload = await attendanceFetch('/notifications/read-all', { method: 'POST' });
        notifications.value.forEach((notification) => {
            notification.read_at ||= new Date().toISOString();
        });
        badges.state.notificationUnread = Number(payload.unread_count || 0);
    } catch (error) {
        notificationError.value = error.message;
    }
}

function urlBase64ToUint8Array(value) {
    const padding = '='.repeat((4 - (value.length % 4)) % 4);
    const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = window.atob(base64);

    return Uint8Array.from([...raw].map((character) => character.charCodeAt(0)));
}

async function enableNotificationPush() {
    if (!notificationPushSupported.value || Notification.permission === 'denied') {
        notificationPushPermission.value = 'denied';

        return;
    }

    notificationPushProcessing.value = true;
    notificationError.value = null;

    try {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
            throw new Error(t('Izin notifikasi tidak diberikan.'));
        }

        const registration = await navigator.serviceWorker.register('/sw.js?v=10');
        await registration.update();
        const existing = await registration.pushManager.getSubscription();
        const subscription = existing || await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(notificationPushKey.value),
        });
        await attendanceFetch('/notifications/push-subscriptions', {
            method: 'POST',
            body: {
                ...subscription.toJSON(),
                content_encoding: 'aes128gcm',
            },
        });
        notificationPushPermission.value = 'granted';
        notificationPushSubscribed.value = true;
    } catch (error) {
        notificationError.value = error.message;
    } finally {
        notificationPushProcessing.value = false;
        await refreshNotificationPushState();
    }
}

onMounted(() => {
    window.addEventListener('online', updateConnectivity);
    window.addEventListener('offline', updateConnectivity);
    window.addEventListener('appinstalled', updatePwaInstalled);
    window.addEventListener('pageshow', refreshOnResume);
    document.addEventListener('visibilitychange', refreshOnResume);
    badges.refresh();
    badgeTimer = window.setInterval(badges.refresh, 60_000);
});

watch(() => router.name, () => badges.refresh());

onBeforeUnmount(() => {
    window.removeEventListener('online', updateConnectivity);
    window.removeEventListener('offline', updateConnectivity);
    window.removeEventListener('appinstalled', updatePwaInstalled);
    window.removeEventListener('pageshow', refreshOnResume);
    document.removeEventListener('visibilitychange', refreshOnResume);
    window.clearInterval(badgeTimer);
});
</script>

<template>
    <div class="app-shell min-h-dvh bg-ivory md:grid md:grid-cols-[5.75rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)]">
        <aside class="fixed inset-y-0 left-0 z-30 hidden w-[5.75rem] flex-col bg-ink px-3 py-5 md:flex xl:w-[17rem] xl:px-5">
            <div class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cinnabar via-gold to-mint" />
            <a href="/" class="mx-auto mb-9 mt-2 xl:mx-0" :aria-label="$t('Beranda')" @click="go($event, '/')">
                <BrandMark class="hidden xl:flex" />
                <BrandMark class="xl:hidden" compact />
            </a>

            <nav class="flex flex-1 flex-col gap-2" :aria-label="$t('Navigasi utama')">
                <a
                    v-for="item in nav"
                    :key="item.href"
                    :href="item.href"
                    class="nav-link justify-center xl:justify-start"
                    :aria-label="item.label"
                    :aria-current="active === item.href ? 'page' : undefined"
                    @click="go($event, item.href)"
                >
                    <span class="relative">
                        <i :class="item.icon" />
                        <span
                            v-if="item.hasBadge"
                            class="absolute -right-2 -top-1 size-2 rounded-full bg-emerald-400 ring-2 ring-ink"
                            :aria-label="$t('Notifikasi baru')"
                        />
                    </span>
                    <span class="hidden xl:inline">{{ item.label }}</span>
                </a>
            </nav>

            <div class="hidden rounded-xl border border-white/10 bg-white/5 p-3 xl:block">
                <p class="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-gold-soft">{{ $t('Terhubung') }}</p>
                <p class="mt-1 text-xs leading-relaxed text-[#b7d2e2]">{{ $t('Presensi langsung tersimpan ke database perusahaan.') }}</p>
            </div>

            <button
                v-if="!pwaInstalled"
                type="button"
                class="mt-3 flex items-center justify-center gap-3 rounded-xl p-2 text-left transition hover:bg-white/5 xl:justify-start"
                :aria-label="$t('Pasang aplikasi')"
                @click="openPwaInstall"
            >
                <i class="pi pi-download text-lg text-gold-soft" />
                <span class="hidden text-sm font-semibold text-white xl:inline">{{ $t('Pasang aplikasi') }}</span>
            </button>

            <button
                type="button"
                class="mt-3 flex items-center justify-center gap-3 rounded-xl p-2 text-left transition hover:bg-white/5 xl:justify-start"
                :aria-label="$t('Notifikasi')"
                @click="openNotifications"
            >
                <span class="relative">
                    <i class="pi pi-bell text-lg text-gold-soft" />
                    <span
                        v-if="badges.state.notificationUnread > 0"
                        class="absolute -right-2 -top-1 size-2 rounded-full bg-emerald-400 ring-2 ring-ink"
                        :aria-label="$t('Notifikasi baru')"
                    />
                </span>
                <span class="hidden text-sm font-semibold text-white xl:inline">{{ $t('Notifikasi') }}</span>
            </button>

            <button
                v-if="session.state.developerContext"
                type="button"
                class="mt-3 rounded-xl border border-gold/30 bg-gold/10 p-3 text-left transition hover:bg-gold/15"
                @click="navigate('/select-employee')"
            >
                <span class="hidden text-[0.62rem] font-bold uppercase tracking-[0.18em] text-gold-soft xl:block">{{ $t('Mode developer · Ganti DB/NIP') }}</span>
                <span class="mt-1 hidden text-xs leading-relaxed text-white xl:block">
                    {{ session.state.developerContext.employee.name }} · NIP {{ session.state.developerContext.employee.nip }}
                </span>
                <span class="grid place-items-center xl:hidden"><i class="pi pi-user-edit text-gold" /></span>
            </button>

            <button type="button" class="mt-4 flex items-center justify-center gap-3 rounded-xl p-2 transition hover:bg-white/5 xl:justify-start" @click="navigate('/profile')">
                <Avatar :label="session.state.user.initials" shape="circle" style="background: #18bdd7; color: #10253a; font-weight: 600" />
                <span class="hidden min-w-0 flex-1 text-left xl:block">
                    <span class="block truncate text-sm font-semibold text-white">{{ session.state.user.name }}</span>
                    <span class="block truncate text-xs text-[#b7d2e2]">{{ roleLabel(session.state.user.role, session.state.user.role_label) }}</span>
                </span>
            </button>
        </aside>

        <div class="min-w-0 md:col-start-2">
            <header class="safe-top sticky top-0 z-20 border-b border-line bg-ivory/95 px-4 py-3 backdrop-blur md:hidden">
                <div class="flex items-center justify-between gap-3">
                    <a href="/" :aria-label="$t('Beranda')" @click="go($event, '/')"><BrandMark tone="dark" /></a>
                    <div class="flex items-center gap-2">
                        <button
                            v-if="!pwaInstalled"
                            type="button"
                            class="grid size-9 place-items-center rounded-full bg-stone-100 text-cinnabar"
                            :aria-label="$t('Pasang aplikasi')"
                            @click="openPwaInstall"
                        >
                            <i class="pi pi-download" />
                        </button>
                        <button
                            type="button"
                            class="relative grid size-9 place-items-center rounded-full bg-stone-100 text-cinnabar"
                            :aria-label="$t('Notifikasi')"
                            @click="openNotifications"
                        >
                            <i class="pi pi-bell" />
                            <span
                                v-if="badges.state.notificationUnread > 0"
                                class="absolute right-0 top-0 size-2 rounded-full bg-emerald-400 ring-2 ring-ivory"
                                :aria-label="$t('Notifikasi baru')"
                            />
                        </button>
                        <button
                            v-if="session.state.developerContext"
                            type="button"
                            class="rounded-full bg-amber-100 px-2.5 py-1 text-[0.62rem] font-bold text-amber-900"
                            @click="navigate('/select-employee')"
                        >
                            {{ $t('Ganti DB/NIP') }}
                        </button>
                        <span v-if="!online" class="rounded-full bg-amber-100 px-2 py-1 text-[0.62rem] font-bold text-amber-800">{{ $t('Offline') }}</span>
                        <button type="button" class="grid size-9 place-items-center rounded-full bg-stone-100 text-cinnabar" :aria-label="$t('Profil')" @click="navigate('/profile')">
                            <span class="text-xs font-semibold">{{ session.state.user.initials }}</span>
                        </button>
                    </div>
                </div>
            </header>

            <main class="mx-auto w-full max-w-[1180px] px-4 pb-28 pt-5 sm:px-6 md:px-7 md:pb-10 md:pt-8 xl:px-10">
                <slot />
            </main>
        </div>

        <nav class="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-2 pb-2 pt-1.5 backdrop-blur md:hidden" :aria-label="$t('Navigasi mobile')">
            <div class="grid" :style="{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }">
                <a
                    v-for="item in nav"
                    :key="item.href"
                    :href="item.href"
                    class="mobile-nav-item"
                    :class="{ active: active === item.href }"
                    :aria-label="item.label"
                    :aria-current="active === item.href ? 'page' : undefined"
                    @click="go($event, item.href)"
                >
                    <span class="relative">
                        <i :class="item.icon" />
                        <span
                            v-if="item.hasBadge"
                            class="absolute -right-2 -top-1 size-2 rounded-full bg-emerald-400 ring-2 ring-paper"
                            :aria-label="$t('Notifikasi baru')"
                        />
                    </span>
                    <span>{{ item.label }}</span>
                </a>
            </div>
        </nav>

        <Dialog
            v-model:visible="notificationDialog"
            modal
            :header="$t('Notifikasi')"
            :style="{ width: 'min(94vw, 38rem)' }"
        >
            <div class="space-y-4 pt-1">
                <div
                    v-if="notificationPushSupported && !notificationPushSubscribed"
                    class="rounded-xl border border-amber-200 bg-amber-50 p-3"
                >
                    <p class="text-sm font-bold text-amber-900">{{ $t('Aktifkan notifikasi perangkat') }}</p>
                    <p class="mt-1 text-xs leading-relaxed text-amber-800">
                        {{ $t('Izinkan notifikasi agar approval cuti dan hasil pengajuan tetap diterima ketika PWA ditutup.') }}
                    </p>
                    <Button
                        class="mt-3"
                        size="small"
                        :label="$t('Aktifkan notifikasi')"
                        icon="pi pi-bell"
                        :loading="notificationPushProcessing"
                        @click="enableNotificationPush"
                    />
                </div>

                <div v-if="notificationLoading" class="space-y-2">
                    <Skeleton v-for="index in 3" :key="index" height="5.5rem" border-radius="0.75rem" />
                </div>

                <div v-else-if="notificationError" class="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                    {{ notificationError }}
                    <Button class="mt-3" size="small" :label="$t('Coba lagi')" icon="pi pi-refresh" @click="loadNotifications" />
                </div>

                <template v-else>
                    <div class="flex items-center justify-between gap-3">
                        <p class="text-xs font-semibold text-muted">
                            {{ badges.state.notificationUnread > 0 ? $t('{count} belum dibaca', { count: badges.state.notificationUnread }) : $t('Semua notifikasi sudah dibaca') }}
                        </p>
                        <Button
                            v-if="badges.state.notificationUnread > 0"
                            size="small"
                            :label="$t('Tandai semua dibaca')"
                            variant="text"
                            @click="markAllNotificationsRead"
                        />
                    </div>

                    <div class="max-h-[60vh] space-y-2 overflow-y-auto pr-1">
                        <button
                            v-for="notification in notifications"
                            :key="notification.id"
                            type="button"
                            class="w-full rounded-xl border p-4 text-left transition hover:border-cinnabar/40 hover:bg-stone-50"
                            :class="notification.read_at ? 'border-line bg-white' : 'border-emerald-200 bg-emerald-50/60'"
                            @click="openNotification(notification)"
                        >
                            <div class="flex items-start justify-between gap-3">
                                <p class="font-extrabold text-ink">{{ notification.title }}</p>
                                <span v-if="!notification.read_at" class="mt-1 size-2 shrink-0 rounded-full bg-emerald-500" :aria-label="$t('Notifikasi baru')" />
                            </div>
                            <p class="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{{ notification.body }}</p>
                            <p class="mt-3 text-[0.7rem] font-semibold text-muted">{{ formatNotificationDate(notification.created_at) }}</p>
                        </button>
                    </div>

                    <div v-if="!notifications.length" class="py-10 text-center">
                        <i class="pi pi-bell-slash text-3xl text-stone-300" />
                        <p class="mt-3 font-bold">{{ $t('Belum ada notifikasi') }}</p>
                    </div>
                </template>
            </div>
        </Dialog>
    </div>
</template>
