<script setup>
import { computed, onMounted, ref } from 'vue';
import Button from 'primevue/button';
import Skeleton from 'primevue/skeleton';
import Tag from 'primevue/tag';
import { useToast } from 'primevue/usetoast';
import { attendanceFetch } from '../api';
import { useSession } from '../composables/useSession';
import { attendanceStatusLabel, dateLocale, t } from '../i18n';
import { useAppBadges } from '../composables/useAppBadges';
import PageHeader from '../components/PageHeader.vue';
import { navigate } from '../router';

const toast = useToast();
const session = useSession();
const badges = useAppBadges();
const data = ref(null);
const loading = ref(true);
const clocking = ref(false);
const error = ref(null);

const greeting = computed(() => {
    const hour = new Date().getHours();
    if (hour < 11) return t('Selamat pagi');
    if (hour < 15) return t('Selamat siang');
    if (hour < 19) return t('Selamat sore');
    return t('Selamat malam');
});
const longDate = computed(() => new Intl.DateTimeFormat(dateLocale.value, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
}).format(new Date()));
const nextSlot = computed(() => {
    const today = data.value?.today;
    if (!today?.first_in) return { key: 'first_in', label: t('Masuk 1'), icon: 'pi pi-sign-in' };
    if (!today?.first_out) return { key: 'first_out', label: t('Keluar 1'), icon: 'pi pi-sign-out' };
    if (!today?.second_in) return { key: 'second_in', label: t('Masuk 2'), icon: 'pi pi-sign-in' };
    if (!today?.second_out) return { key: 'second_out', label: t('Keluar 2'), icon: 'pi pi-sign-out' };
    return null;
});

function statusSeverity(status) {
    return ({
        present: 'success',
        late: 'warn',
        leave: 'info',
        sick: 'danger',
        permission: 'secondary',
        absent: 'danger',
        remote: 'contrast',
    }[status] || 'secondary');
}

async function load() {
    loading.value = true;
    error.value = null;
    try {
        data.value = await loadAttendance();
    } catch (requestError) {
        error.value = requestError.message;
    } finally {
        loading.value = false;
    }
}

async function loadAttendance() {
    try {
        return await attendanceFetch();
    } catch (requestError) {
        if (requestError.status !== 401) {
            throw requestError;
        }

        await session.refreshAttendance();

        return attendanceFetch();
    }
}

async function quickClock() {
    if (!nextSlot.value) {
        navigate('/attendance');
        return;
    }

    const slot = nextSlot.value;
    clocking.value = true;
    try {
        let response;

        try {
            response = await attendanceFetch('/clock', {
                method: 'POST',
                body: { slot: slot.key },
            });
        } catch (requestError) {
            if (requestError.status !== 401) {
                throw requestError;
            }

            await session.refreshAttendance();
            response = await attendanceFetch('/clock', {
                method: 'POST',
                body: { slot: slot.key },
            });
        }
        data.value.today = response.today;
        toast.add({ severity: 'success', summary: response.message, detail: t('{label} tercatat.', { label: slot.label }), life: 2600 });
        await load();
    } catch (requestError) {
        toast.add({ severity: 'error', summary: t('Presensi gagal'), detail: requestError.errors?.slot?.[0] || requestError.message, life: 3500 });
    } finally {
        clocking.value = false;
    }
}

onMounted(load);
</script>

<template>
    <PageHeader :eyebrow="$t('Portal karyawan')" :title="greeting + '.'" :description="$t('Ringkasan kehadiran dan aktivitas Anda bulan ini.')" />

    <div v-if="loading" class="space-y-4">
        <Skeleton height="10rem" border-radius="1rem" />
        <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Skeleton v-for="index in 4" :key="index" height="7rem" border-radius="1rem" />
        </div>
        <Skeleton height="16rem" border-radius="1rem" />
    </div>

    <div v-else-if="error" class="panel p-6 text-center">
        <i class="pi pi-cloud-off text-2xl text-cinnabar" />
        <p class="mt-3 font-bold">{{ $t('Data belum dapat dimuat') }}</p>
        <p class="mt-1 text-sm text-muted">{{ error }}</p>
        <Button class="mt-4" :label="$t('Coba lagi')" icon="pi pi-refresh" @click="load" />
    </div>

    <template v-else-if="data">
        <section class="hero-panel relative overflow-hidden">
            <div class="lattice absolute inset-0 opacity-30" />
            <div class="relative">
                <p class="text-[0.64rem] font-bold uppercase tracking-[0.24em] text-gold-soft">{{ longDate }}</p>
                <h2 class="mt-2 text-[1.75rem] font-extrabold leading-tight text-white sm:text-4xl">
                    {{ greeting }}, {{ data.employee.nama.split(' ')[0] }}.
                </h2>
                <p class="mt-2 text-sm text-[#bfe8f4]">{{ data.employee.jabatan || $t('Karyawan') }} · {{ data.employee.department || $t('Perusahaan') }} · NIP {{ data.employee.nip }}</p>

                <div class="mt-6 flex flex-col gap-3 sm:flex-row">
                    <Button :label="$t('Scan QR')" icon="pi pi-camera" severity="warn" @click="navigate('/scan-qr')" />
                    <Button
                        :label="nextSlot ? $t('Catat {label}', { label: nextSlot.label }) : $t('Buka presensi')"
                        :icon="nextSlot?.icon || 'pi pi-clock'"
                        :loading="clocking"
                        severity="contrast"
                        @click="quickClock"
                    />
                    <Button v-if="badges.state.featureEnabled === true" :label="$t('Ajukan cuti')" icon="pi pi-calendar-plus" severity="secondary" variant="outlined" @click="navigate('/leave')" />
                </div>
            </div>
        </section>

        <div class="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <article class="stat-card panel p-4 sm:p-5">
                <p class="text-[0.68rem] font-semibold text-muted">{{ $t('Hadir bulan ini') }}</p>
                <p class="mt-2 text-2xl font-extrabold tabular-nums sm:text-3xl">{{ data.stats.present }}</p>
                <p class="text-[0.68rem] text-muted">{{ $t('hari tercatat') }}</p>
            </article>
            <article class="stat-card panel p-4 sm:p-5">
                <p class="text-[0.68rem] font-semibold text-muted">{{ $t('Terlambat') }}</p>
                <p class="mt-2 text-2xl font-extrabold tabular-nums sm:text-3xl">{{ data.stats.late }}</p>
                <p class="text-[0.68rem] text-muted">{{ $t('hari') }}</p>
            </article>
            <article class="stat-card panel p-4 sm:p-5">
                <p class="text-[0.68rem] font-semibold text-muted">{{ $t('Jam kerja') }}</p>
                <p class="mt-2 text-2xl font-extrabold tabular-nums sm:text-3xl">{{ data.stats.hours }}</p>
                <p class="text-[0.68rem] text-muted">{{ $t('bulan ini') }}</p>
            </article>
            <article v-if="badges.state.featureEnabled === true" class="stat-card panel p-4 sm:p-5">
                <p class="text-[0.68rem] font-semibold text-muted">{{ $t('Cuti pending') }}</p>
                <p class="mt-2 text-2xl font-extrabold tabular-nums sm:text-3xl">{{ data.stats.pending_leave }}</p>
                <p class="text-[0.68rem] text-muted">{{ $t('pengajuan') }}</p>
            </article>
        </div>

        <section class="panel mt-4 p-4 sm:p-6">
            <div class="flex items-center justify-between gap-3">
                <div>
                    <h2 class="panel-title">{{ $t('Riwayat terbaru') }}</h2>
                    <p class="mt-1 text-xs text-muted">{{ $t('Tujuh catatan terakhir.') }}</p>
                </div>
                <Button :label="$t('Lihat semua')" size="small" variant="text" @click="navigate('/attendance')" />
            </div>
            <div class="mt-3 divide-y divide-line">
                <article v-for="record in data.recent" :key="record.id" class="flex items-center justify-between gap-3 py-3.5">
                    <div class="min-w-0">
                        <p class="text-sm font-bold">{{ record.attendance_date }}</p>
                        <p class="mt-0.5 text-xs text-muted">{{ record.first_in?.slice(0, 5) || '—' }} → {{ record.first_out?.slice(0, 5) || '—' }}</p>
                    </div>
                    <div class="shrink-0 text-right">
                        <Tag :value="attendanceStatusLabel(record.status, record.status_label)" :severity="statusSeverity(record.status)" rounded />
                        <p class="mt-1 text-xs font-semibold tabular-nums">{{ record.worked_hours }} {{ $t('jam') }}</p>
                    </div>
                </article>
                <p v-if="!data.recent.length" class="py-10 text-center text-sm text-muted">{{ $t('Belum ada riwayat presensi.') }}</p>
            </div>
        </section>
    </template>
</template>
