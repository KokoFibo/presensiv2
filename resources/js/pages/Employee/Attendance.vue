<script setup>
import { computed, onMounted, ref } from 'vue';
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import Tag from 'primevue/tag';
import { attendanceFetch } from '../../api';
import PageHeader from '../../components/PageHeader.vue';
import { useSession } from '../../composables/useSession';
import { attendanceStatusLabel, dateLocale, t } from '../../i18n';
import { navigate } from '../../router';

const attendance = ref([
    {
        id: 1,
        date: '2026-12-01',
        day: 'Selasa',
        type: 'Hari kerja',
        holiday: false,
        work_minutes: 450,
        overtime_minutes: 60,
        holiday_work_minutes: 0,
        holiday_overtime_minutes: 0,
        night_shift_minutes: 0,
        times: { in: '08:00', break_out: '12:00', break_in: '13:00', out: '16:30', overtime_in: '16:45', overtime_out: '17:45' },
    },
    {
        id: 2,
        date: '2026-12-02',
        day: 'Rabu',
        type: 'Hari kerja',
        holiday: false,
        work_minutes: 480,
        overtime_minutes: 0,
        holiday_work_minutes: 0,
        holiday_overtime_minutes: 0,
        night_shift_minutes: 0,
        times: { in: '08:00', break_out: '12:00', break_in: '13:00', out: '17:00', overtime_in: '—', overtime_out: '—' },
    },
    {
        id: 3,
        date: '2026-12-03',
        day: 'Kamis',
        type: 'Shift malam',
        holiday: false,
        work_minutes: 450,
        overtime_minutes: 30,
        holiday_work_minutes: 0,
        holiday_overtime_minutes: 0,
        night_shift_minutes: 450,
        times: { in: '21:00', break_out: '00:00', break_in: '00:30', out: '05:00', overtime_in: '05:15', overtime_out: '05:45' },
    },
    {
        id: 4,
        date: '2026-12-04',
        day: 'Jumat',
        type: 'Hari kerja',
        holiday: false,
        work_minutes: 435,
        overtime_minutes: 90,
        holiday_work_minutes: 0,
        holiday_overtime_minutes: 0,
        night_shift_minutes: 0,
        times: { in: '08:05', break_out: '12:05', break_in: '13:00', out: '16:15', overtime_in: '16:30', overtime_out: '18:00' },
    },
    {
        id: 5,
        date: '2026-12-05',
        day: 'Sabtu',
        type: 'Hari libur',
        holiday: true,
        work_minutes: 0,
        overtime_minutes: 0,
        holiday_work_minutes: 480,
        holiday_overtime_minutes: 120,
        night_shift_minutes: 0,
        times: { in: '08:00', break_out: '12:00', break_in: '13:00', out: '17:00', overtime_in: '17:15', overtime_out: '19:15' },
    },
    {
        id: 6,
        date: '2026-12-07',
        day: 'Senin',
        type: 'Hari kerja',
        holiday: false,
        work_minutes: 480,
        overtime_minutes: 30,
        holiday_work_minutes: 0,
        holiday_overtime_minutes: 0,
        night_shift_minutes: 0,
        times: { in: '07:55', break_out: '12:00', break_in: '13:00', out: '16:55', overtime_in: '17:05', overtime_out: '17:35' },
    },
    {
        id: 7,
        date: '2026-12-08',
        day: 'Selasa',
        type: 'Hari kerja',
        holiday: false,
        work_minutes: 465,
        overtime_minutes: 60,
        holiday_work_minutes: 0,
        holiday_overtime_minutes: 0,
        night_shift_minutes: 0,
        times: { in: '08:02', break_out: '12:01', break_in: '12:46', out: '16:32', overtime_in: '16:45', overtime_out: '17:45' },
    },
    {
        id: 8,
        date: '2026-12-09',
        day: 'Rabu',
        type: 'Libur perusahaan',
        holiday: true,
        work_minutes: 0,
        overtime_minutes: 0,
        holiday_work_minutes: 390,
        holiday_overtime_minutes: 60,
        night_shift_minutes: 0,
        times: { in: '09:00', break_out: '12:00', break_in: '13:00', out: '16:30', overtime_in: '16:40', overtime_out: '17:40' },
    },
    {
        id: 9,
        date: '2026-12-10',
        day: 'Kamis',
        type: 'Shift malam',
        holiday: false,
        work_minutes: 470,
        overtime_minutes: 120,
        holiday_work_minutes: 0,
        holiday_overtime_minutes: 0,
        night_shift_minutes: 470,
        times: { in: '20:00', break_out: '00:00', break_in: '00:30', out: '04:20', overtime_in: '04:30', overtime_out: '06:30' },
    },
    {
        id: 10,
        date: '2026-12-11',
        day: 'Jumat',
        type: 'Hari kerja',
        holiday: false,
        work_minutes: 440,
        overtime_minutes: 30,
        holiday_work_minutes: 0,
        holiday_overtime_minutes: 0,
        night_shift_minutes: 0,
        times: { in: '08:00', break_out: '12:00', break_in: '12:30', out: '15:50', overtime_in: '16:00', overtime_out: '16:30' },
    },
]);

const page = ref(1);
const pageSize = 5;
const selected = ref(null);
const session = useSession();
const loading = ref(true);
const error = ref(null);
const periodLabel = ref('Bulan berjalan');
const totalPages = computed(() => Math.max(1, Math.ceil(attendance.value.length / pageSize)));
const visibleAttendance = computed(() => attendance.value.slice((page.value - 1) * pageSize, page.value * pageSize));
const firstItem = computed(() => (page.value - 1) * pageSize + 1);
const lastItem = computed(() => Math.min(page.value * pageSize, attendance.value.length));

function duration(minutes) {
    if (!minutes) return '—';
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    return remainder
        ? t('{hours}j {minutes}m', { hours, minutes: remainder })
        : t('{hours}j', { hours });
}

function changePage(nextPage) {
    page.value = Math.min(totalPages.value, Math.max(1, nextPage));
}

async function loadAttendance() {
    try {
        return await attendanceFetch('/month');
    } catch (requestError) {
        if (requestError.status !== 401) {
            throw requestError;
        }

        await session.refreshAttendance();

        return attendanceFetch('/month');
    }
}

async function load() {
    loading.value = true;
    error.value = null;

    try {
        const payload = await loadAttendance();
        const formatter = new Intl.DateTimeFormat(dateLocale.value, { weekday: 'long' });
        const dateFormatter = new Intl.DateTimeFormat(dateLocale.value, { month: 'long', year: 'numeric' });
        const monthDate = new Date(`${payload.month}-01T00:00:00`);

        attendance.value = payload.records.map((record) => ({
            id: record.id,
            date: record.attendance_date,
            day: formatter.format(new Date(`${record.attendance_date}T00:00:00`)),
            type: attendanceStatusLabel(record.status, record.status_label),
            holiday: record.status === 'leave' || record.status === 'sick',
            work_minutes: Math.round(record.worked_hours * 60),
            overtime_minutes: Math.round(record.overtime_hours * 60),
            holiday_work_minutes: Math.round(record.holiday_worked_hours * 60),
            holiday_overtime_minutes: Math.round(record.holiday_overtime_hours * 60),
            night_shift_minutes: Math.round(record.night_shift_allowance * 60),
            times: {
                in: record.first_in?.slice(0, 5) || '—',
                break_out: record.first_out?.slice(0, 5) || '—',
                break_in: record.second_in?.slice(0, 5) || '—',
                out: record.second_out?.slice(0, 5) || '—',
                overtime_in: record.overtime_in?.slice(0, 5) || '—',
                overtime_out: record.overtime_out?.slice(0, 5) || '—',
            },
        }));
        periodLabel.value = dateFormatter.format(monthDate);
        page.value = 1;
    } catch (requestError) {
        attendance.value = [];
        error.value = requestError.message;
    } finally {
        loading.value = false;
    }
}

onMounted(load);
</script>

<template>
    <PageHeader :eyebrow="$t('Kehadiran')" :title="$t('Presensi 5 hari')" :description="$t('Ringkasan lima hari per halaman. Ketuk card untuk melihat detail jam kerja, istirahat, dan overtime.')">
        <Button :label="$t('Scan QR')" icon="pi pi-camera" @click="navigate('/scan-qr')" />
    </PageHeader>

    <section class="panel p-3.5 sm:p-4">
        <div class="flex items-center justify-between gap-3">
            <div>
                <p class="text-[0.68rem] font-medium uppercase tracking-[0.16em] text-muted">{{ $t('Periode attendance') }}</p>
                <p class="mt-0.5 text-sm text-ink">{{ periodLabel }}</p>
            </div>
            <div class="rounded-full bg-stone-100 px-3 py-1.5 text-[0.65rem] text-muted">
                {{ $t('{from}–{to} dari {total}', { from: firstItem, to: lastItem, total: attendance.length }) }}
            </div>
        </div>
        <p v-if="loading" class="mt-3 text-sm text-muted">{{ $t('Memuat data attendance...') }}</p>
        <p v-else-if="error" class="mt-3 text-sm text-red-700">{{ error }}</p>
    </section>

    <div v-if="!loading && !error" class="mt-3 grid gap-3 md:grid-cols-2">
        <button
            v-for="record in visibleAttendance"
            :key="record.id"
            type="button"
            class="attendance-card panel w-full p-4 text-left transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cinnabar sm:p-5"
            @click="selected = record"
        >
            <div class="flex items-start justify-between gap-3">
                <div>
                    <div class="flex items-center gap-2">
                        <span class="text-lg tabular-nums text-ink">{{ record.date.slice(8) }}</span>
                        <span class="text-xs text-muted">{{ record.day }}</span>
                    </div>
                    <p class="mt-0.5 text-[0.68rem] text-muted">{{ record.date }}</p>
                </div>
                <div class="flex items-center gap-2">
                    <Tag :value="record.type" :severity="record.holiday ? 'warn' : 'success'" rounded />
                    <i class="pi pi-chevron-right text-[0.65rem] text-muted" />
                </div>
            </div>

            <div class="mt-4 grid grid-cols-2 gap-2.5">
                <div class="metric-box">
                    <span>{{ $t('Jam kerja') }}</span>
                    <strong>{{ duration(record.work_minutes) }}</strong>
                </div>
                <div class="metric-box">
                    <span>{{ $t('Jam lembur') }}</span>
                    <strong>{{ duration(record.overtime_minutes) }}</strong>
                </div>
                <div class="metric-box">
                    <span>{{ $t('Jam kerja libur') }}</span>
                    <strong>{{ duration(record.holiday_work_minutes) }}</strong>
                </div>
                <div class="metric-box">
                    <span>{{ $t('Jam lembur libur') }}</span>
                    <strong>{{ duration(record.holiday_overtime_minutes) }}</strong>
                </div>
                <div class="metric-box col-span-2">
                    <span>{{ $t('Tambahan shift malam') }}</span>
                    <strong class="text-cinnabar">{{ duration(record.night_shift_minutes) }}</strong>
                </div>
            </div>
        </button>
    </div>

    <div v-if="!loading && !error" class="mt-5 flex flex-col items-center justify-between gap-3 rounded-2xl border border-line bg-paper p-3 sm:flex-row">
        <p class="text-xs text-muted">{{ $t('Halaman {page} dari {pages}', { page, pages: totalPages }) }}</p>
        <div class="flex w-full items-center justify-between gap-2 sm:w-auto">
            <Button :label="$t('Sebelumnya')" icon="pi pi-chevron-left" size="small" severity="secondary" variant="outlined" :disabled="page === 1" @click="changePage(page - 1)" />
            <div class="flex gap-1">
                <Button
                    v-for="number in totalPages"
                    :key="number"
                    :label="String(number)"
                    size="small"
                    :severity="page === number ? 'primary' : 'secondary'"
                    :variant="page === number ? undefined : 'text'"
                    @click="changePage(number)"
                />
            </div>
            <Button :label="$t('Berikutnya')" icon="pi pi-chevron-right" icon-pos="right" size="small" severity="secondary" variant="outlined" :disabled="page === totalPages" @click="changePage(page + 1)" />
        </div>
    </div>

    <Dialog
        :visible="!!selected"
        modal
        :style="{ width: 'min(94vw, 38rem)' }"
        :content-style="{ maxHeight: '76vh', overflowY: 'auto' }"
        @update:visible="selected = null"
    >
        <template #header>
            <div>
                <p class="text-[0.64rem] font-medium uppercase tracking-[0.16em] text-cinnabar">{{ $t('Detail presensi') }}</p>
                <h2 class="mt-1 text-xl">{{ selected?.day }}, {{ selected?.date }}</h2>
            </div>
        </template>

        <template v-if="selected">
            <div class="rounded-xl bg-stone-50 p-3 text-sm">
                <div class="flex items-center justify-between gap-3">
                    <span class="text-muted">{{ $t('Jenis hari') }}</span>
                    <Tag :value="selected.type" :severity="selected.holiday ? 'warn' : 'success'" rounded />
                </div>
            </div>

            <div class="mt-4 grid grid-cols-2 gap-2.5">
                <div class="detail-time">
                    <i class="pi pi-sign-in" />
                    <span>{{ $t('Jam masuk') }}</span>
                    <strong>{{ selected.times.in }}</strong>
                </div>
                <div class="detail-time">
                    <i class="pi pi-pause" />
                    <span>{{ $t('Keluar istirahat') }}</span>
                    <strong>{{ selected.times.break_out }}</strong>
                </div>
                <div class="detail-time">
                    <i class="pi pi-play" />
                    <span>{{ $t('Masuk istirahat') }}</span>
                    <strong>{{ selected.times.break_in }}</strong>
                </div>
                <div class="detail-time">
                    <i class="pi pi-sign-out" />
                    <span>{{ $t('Jam keluar') }}</span>
                    <strong>{{ selected.times.out }}</strong>
                </div>
                <div class="detail-time">
                    <i class="pi pi-clock" />
                    <span>{{ $t('Overtime masuk') }}</span>
                    <strong>{{ selected.times.overtime_in }}</strong>
                </div>
                <div class="detail-time">
                    <i class="pi pi-stop-circle" />
                    <span>{{ $t('Overtime keluar') }}</span>
                    <strong>{{ selected.times.overtime_out }}</strong>
                </div>
            </div>

            <div class="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                <div class="rounded-xl border border-line p-3">
                    <span class="text-muted">{{ $t('Jam kerja') }}</span>
                    <strong class="mt-1 block text-sm">{{ duration(selected.work_minutes) }}</strong>
                </div>
                <div class="rounded-xl border border-line p-3">
                    <span class="text-muted">{{ $t('Lembur') }}</span>
                    <strong class="mt-1 block text-sm">{{ duration(selected.overtime_minutes) }}</strong>
                </div>
                <div class="rounded-xl border border-line p-3">
                    <span class="text-muted">{{ $t('Shift malam') }}</span>
                    <strong class="mt-1 block text-sm">{{ duration(selected.night_shift_minutes) }}</strong>
                </div>
            </div>

            <Button class="mt-5" :label="$t('Tutup')" icon="pi pi-times" severity="secondary" variant="outlined" fluid @click="selected = null" />
        </template>
    </Dialog>
</template>

<style scoped>
.metric-box {
    display: flex;
    min-height: 3.2rem;
    flex-direction: column;
    justify-content: center;
    gap: 0.15rem;
    border: 1px solid var(--color-line);
    border-radius: 0.75rem;
    padding: 0.55rem 0.65rem;
    background: rgba(255, 255, 255, 0.78);
}

.metric-box span {
    color: var(--color-muted);
    font-size: 0.62rem;
    font-weight: 450;
}

.metric-box strong {
    color: var(--color-ink);
    font-size: 0.82rem;
    font-weight: 550;
    font-variant-numeric: tabular-nums;
}

.detail-time {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.15rem 0.6rem;
    border: 1px solid var(--color-line);
    border-radius: 0.85rem;
    padding: 0.75rem;
    background: #fff;
}

.detail-time i {
    grid-row: span 2;
    align-self: center;
    color: var(--color-cinnabar);
    font-size: 0.9rem;
}

.detail-time span {
    color: var(--color-muted);
    font-size: 0.62rem;
}

.detail-time strong {
    color: var(--color-ink);
    font-size: 1rem;
    font-weight: 550;
    font-variant-numeric: tabular-nums;
}

@media (max-width: 479px) {
    .attendance-card {
        border-radius: 1rem;
    }

    .detail-time {
        padding: 0.65rem;
    }
}
</style>
