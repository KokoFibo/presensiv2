<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import Avatar from 'primevue/avatar';
import router, { navigate } from '../router';
import { useSession } from '../composables/useSession';
import BrandMark from '../components/BrandMark.vue';

const session = useSession();
const online = ref(navigator.onLine);
const nav = [
    { label: 'Beranda', href: '/', icon: 'pi pi-home' },
    { label: 'Presensi', href: '/attendance', icon: 'pi pi-clock' },
    { label: 'Slip', href: '/payslip', icon: 'pi pi-wallet' },
    { label: 'Cuti', href: '/leave', icon: 'pi pi-calendar' },
    { label: 'Profil', href: '/profile', icon: 'pi pi-user' },
];
const active = computed(() => (router.name === 'dashboard' ? '/' : `/${router.name}`));

function go(event, href) {
    event.preventDefault();
    navigate(href);
}

function updateConnectivity() {
    online.value = navigator.onLine;
}

onMounted(() => {
    window.addEventListener('online', updateConnectivity);
    window.addEventListener('offline', updateConnectivity);
});

onBeforeUnmount(() => {
    window.removeEventListener('online', updateConnectivity);
    window.removeEventListener('offline', updateConnectivity);
});
</script>

<template>
    <div class="app-shell min-h-dvh bg-ivory md:grid md:grid-cols-[5.75rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)]">
        <aside class="fixed inset-y-0 left-0 z-30 hidden w-[5.75rem] flex-col bg-ink px-3 py-5 md:flex xl:w-[17rem] xl:px-5">
            <div class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cinnabar via-gold to-cinnabar" />
            <a href="/" class="mx-auto mb-9 mt-2 xl:mx-0" aria-label="Beranda" @click="go($event, '/')">
                <BrandMark class="hidden xl:flex" />
                <BrandMark class="xl:hidden" compact />
            </a>

            <nav class="flex flex-1 flex-col gap-2" aria-label="Navigasi utama">
                <a
                    v-for="item in nav"
                    :key="item.href"
                    :href="item.href"
                    class="nav-link justify-center xl:justify-start"
                    :aria-label="item.label"
                    :aria-current="active === item.href ? 'page' : undefined"
                    @click="go($event, item.href)"
                >
                    <i :class="item.icon" />
                    <span class="hidden xl:inline">{{ item.label }}</span>
                </a>
            </nav>

            <div class="hidden rounded-xl border border-white/10 bg-white/5 p-3 xl:block">
                <p class="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-gold-soft">Terhubung</p>
                <p class="mt-1 text-xs leading-relaxed text-[#baa994]">Presensi langsung tersimpan ke database perusahaan.</p>
            </div>

            <button
                v-if="session.state.developerContext"
                type="button"
                class="mt-3 rounded-xl border border-gold/30 bg-gold/10 p-3 text-left transition hover:bg-gold/15"
                @click="navigate('/select-employee')"
            >
                <span class="hidden text-[0.62rem] font-bold uppercase tracking-[0.18em] text-gold-soft xl:block">Mode developer · Ganti DB/NIP</span>
                <span class="mt-1 hidden text-xs leading-relaxed text-white xl:block">
                    {{ session.state.developerContext.employee.name }} · NIP {{ session.state.developerContext.employee.nip }}
                </span>
                <span class="grid place-items-center xl:hidden"><i class="pi pi-user-edit text-gold" /></span>
            </button>

            <button type="button" class="mt-4 flex items-center justify-center gap-3 rounded-xl p-2 transition hover:bg-white/5 xl:justify-start" @click="navigate('/profile')">
                <Avatar :label="session.state.user.initials" shape="circle" style="background: #c9a44c; color: #281d16; font-weight: 600" />
                <span class="hidden min-w-0 flex-1 text-left xl:block">
                    <span class="block truncate text-sm font-semibold text-white">{{ session.state.user.name }}</span>
                    <span class="block truncate text-xs text-[#baa994]">{{ session.state.user.role_label }}</span>
                </span>
            </button>
        </aside>

        <div class="min-w-0 md:col-start-2">
            <header class="safe-top sticky top-0 z-20 border-b border-line bg-ivory/95 px-4 py-3 backdrop-blur md:hidden">
                <div class="flex items-center justify-between gap-3">
                    <a href="/" aria-label="Beranda" @click="go($event, '/')"><BrandMark tone="dark" /></a>
                    <div class="flex items-center gap-2">
                        <button
                            v-if="session.state.developerContext"
                            type="button"
                            class="rounded-full bg-amber-100 px-2.5 py-1 text-[0.62rem] font-bold text-amber-900"
                            @click="navigate('/select-employee')"
                        >
                            Ganti DB/NIP
                        </button>
                        <span v-if="!online" class="rounded-full bg-amber-100 px-2 py-1 text-[0.62rem] font-bold text-amber-800">Offline</span>
                        <button type="button" class="grid size-9 place-items-center rounded-full bg-stone-100 text-cinnabar" aria-label="Profil" @click="navigate('/profile')">
                            <span class="text-xs font-semibold">{{ session.state.user.initials }}</span>
                        </button>
                    </div>
                </div>
            </header>

            <main class="mx-auto w-full max-w-[1180px] px-4 pb-28 pt-5 sm:px-6 md:px-7 md:pb-10 md:pt-8 xl:px-10">
                <slot />
            </main>
        </div>

        <nav class="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-2 pb-2 pt-1.5 backdrop-blur md:hidden" aria-label="Navigasi mobile">
            <div class="grid grid-cols-5">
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
                    <i :class="item.icon" />
                    <span>{{ item.label }}</span>
                </a>
            </div>
        </nav>
    </div>
</template>
