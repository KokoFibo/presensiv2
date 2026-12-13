<script setup>
import { computed, onBeforeUnmount, ref } from 'vue';
import Button from 'primevue/button';
import ProgressSpinner from 'primevue/progressspinner';
import Tag from 'primevue/tag';
import PageHeader from '../components/PageHeader.vue';
import { dateLocale, t } from '../i18n';

const EXPECTED_PAYLOAD = 'YIFANG-DEMO-PRESENSI-2026';
const video = ref(null);
const stream = ref(null);
const status = ref('idle');
const errorMessage = ref('');
const detectedPayload = ref('');
const detectedAt = ref(null);
const torchOn = ref(false);
const torchSupported = ref(false);
let detector = null;
let detectTimer = null;
let fallbackLoaded = false;

const cameraSupported = Boolean(navigator.mediaDevices?.getUserMedia);
const isLocalhost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const secureContext = window.isSecureContext || isLocalhost;
const cameraActive = computed(() => ['requesting', 'scanning'].includes(status.value));
const resultAccepted = computed(() => detectedPayload.value === EXPECTED_PAYLOAD);

async function createDetector() {
    if (!('BarcodeDetector' in window)) {
        await loadFallbackDecoder();
        return;
    }

    const formats = await window.BarcodeDetector.getSupportedFormats();
    if (!formats.includes('qr_code')) {
        throw new Error(t('Format QR Code tidak tersedia pada perangkat ini.'));
    }

    return new window.BarcodeDetector({ formats: ['qr_code'] });
}

async function loadFallbackDecoder() {
    if (fallbackLoaded || window.jsQR) {
        fallbackLoaded = true;
        return;
    }

    await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
        script.crossOrigin = 'anonymous';
        script.onload = () => {
            fallbackLoaded = Boolean(window.jsQR);
            fallbackLoaded ? resolve() : reject(new Error(t('Decoder QR gagal dimuat.')));
        };
        script.onerror = () => reject(new Error(t('Decoder QR fallback memerlukan koneksi internet.')));
        document.head.appendChild(script);
    });
}

async function startCamera() {
    errorMessage.value = '';

    if (!secureContext) {
        status.value = 'error';
        errorMessage.value = t('Kamera memerlukan HTTPS. Akses lewat localhost atau gunakan domain HTTPS.');
        return;
    }

    if (!cameraSupported) {
        status.value = 'error';
        errorMessage.value = t('Kamera tidak tersedia pada browser atau perangkat ini.');
        return;
    }

    status.value = 'requesting';

    try {
        stream.value = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
                facingMode: { ideal: 'environment' },
                width: { ideal: 1280 },
                height: { ideal: 960 },
            },
        });

        video.value.srcObject = stream.value;
        await video.value.play();
        detector ||= await createDetector();
        const track = stream.value.getVideoTracks()[0];
        torchSupported.value = Boolean(track?.getCapabilities?.().torch);
        status.value = 'scanning';
        scheduleDetection();
    } catch (error) {
        stopCamera();
        status.value = 'error';
        errorMessage.value = cameraErrorMessage(error);
    }
}

function cameraErrorMessage(error) {
    if (error?.name === 'NotAllowedError') {
        return t('Izin kamera ditolak. Izinkan akses kamera melalui pengaturan browser lalu coba lagi.');
    }
    if (error?.name === 'NotFoundError') {
        return t('Kamera tidak ditemukan pada perangkat ini.');
    }
    if (error?.name === 'NotReadableError') {
        return t('Kamera sedang digunakan aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.');
    }

    return error?.message || t('Kamera tidak dapat diaktifkan.');
}

function scheduleDetection() {
    window.clearTimeout(detectTimer);
    detectTimer = window.setTimeout(detectFrame, 300);
}

async function detectFrame() {
    if (status.value !== 'scanning' || !video.value) return;

    try {
        const payload = detector
            ? (await detector.detect(video.value))[0]?.rawValue
            : decodeCanvas(video.value);

        if (payload) {
            handleDetected(payload);
            return;
        }
    } catch {
        // A frame can fail while the camera is still warming up.
    }

    scheduleDetection();
}

function handleDetected(payload) {
    detectedPayload.value = payload;
    detectedAt.value = new Date();
    stopCamera();
    status.value = 'result';
}

async function scanDemoImage() {
    errorMessage.value = '';

    try {
        detector ||= await createDetector();
        const image = new Image();
        image.src = '/demo-presensi-qr.svg';
        await image.decode();

        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        canvas.getContext('2d').drawImage(image, 0, 0);

        const payload = detector
            ? (await detector.detect(canvas))[0]?.rawValue
            : decodeCanvas(canvas);

        if (!payload) {
            throw new Error(t('QR demo tidak terbaca. Coba gunakan kamera.'));
        }

        handleDetected(payload);
    } catch (error) {
        status.value = 'error';
        errorMessage.value = error?.message || t('QR demo tidak dapat dipindai.');
    }
}

function decodeCanvas(source) {
    if (!window.jsQR || !source) return '';

    const width = source.videoWidth || source.width;
    const height = source.videoHeight || source.height;
    if (!width || !height) return '';

    const scale = Math.min(1, 960 / width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    const image = context.getImageData(0, 0, canvas.width, canvas.height);

    return window.jsQR(image.data, canvas.width, canvas.height)?.data || '';
}

function stopCamera() {
    window.clearTimeout(detectTimer);
    detectTimer = null;
    stream.value?.getTracks().forEach((track) => track.stop());
    stream.value = null;
    torchSupported.value = false;
    torchOn.value = false;

    if (video.value) {
        video.value.srcObject = null;
    }

    if (status.value === 'scanning' || status.value === 'requesting') {
        status.value = 'idle';
    }
}

async function toggleTorch() {
    const track = stream.value?.getVideoTracks()[0];
    if (!track || !torchSupported.value) return;

    torchOn.value = !torchOn.value;
    await track.applyConstraints({ advanced: [{ torch: torchOn.value }] });
}

function scanAgain() {
    detectedPayload.value = '';
    detectedAt.value = null;
    errorMessage.value = '';
    status.value = 'idle';
}

onBeforeUnmount(stopCamera);
</script>

<template>
    <PageHeader :eyebrow="$t('Presensi demo')" :title="$t('Scan QR')" :description="$t('Aktifkan kamera belakang lalu arahkan ke QR demo. Pada tahap ini hasil scan belum disimpan ke database.')" />

    <div class="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(18rem,0.75fr)]">
        <section class="scanner-panel panel overflow-hidden">
            <div class="scanner-stage">
                <video
                    ref="video"
                    class="scanner-video"
                    :class="{ invisible: !cameraActive }"
                    autoplay
                    muted
                    playsinline
                />

                <div v-if="cameraActive" class="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div class="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/35" />
                    <div class="scan-frame">
                        <span class="scan-line" />
                    </div>
                    <div class="absolute inset-x-0 bottom-5 flex justify-center">
                        <Tag :value="$t('Arahkan kamera ke QR Code')" severity="contrast" rounded />
                    </div>
                </div>

                <div v-else-if="status === 'requesting'" class="absolute inset-0 grid place-items-center p-5 text-center text-white">
                    <div>
                        <ProgressSpinner style="width: 3rem; height: 3rem" stroke-width="5" animation-duration=".8s" />
                        <p class="mt-3 text-sm text-[#d7edf7]">{{ $t('Mengaktifkan kamera...') }}</p>
                    </div>
                </div>

                <div v-else-if="status === 'result'" class="absolute inset-0 grid place-items-center p-5 text-center text-white">
                    <div class="w-full max-w-sm">
                        <div class="mx-auto grid size-16 place-items-center rounded-full" :class="resultAccepted ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'">
                            <i :class="resultAccepted ? 'pi pi-check' : 'pi pi-exclamation-triangle'" class="text-3xl" />
                        </div>
                        <h2 class="mt-4 text-xl text-white">{{ resultAccepted ? $t('QR berhasil dipindai') : $t('QR tidak dikenali') }}</h2>
                        <p class="mt-2 break-all text-xs text-[#bfe8f4]">{{ detectedPayload }}</p>
                        <p class="mt-2 text-[0.68rem] text-[#b7d2e2]">{{ detectedAt?.toLocaleString(dateLocale) }}</p>
                        <Button class="mt-5" :label="$t('Scan lagi')" icon="pi pi-refresh" severity="contrast" @click="scanAgain" />
                    </div>
                </div>

                <div v-else class="absolute inset-0 grid place-items-center p-5 text-white">
                    <div class="w-full max-w-sm rounded-2xl border border-white/12 bg-white/[0.055] px-5 py-6 text-center shadow-2xl shadow-black/20 backdrop-blur-sm sm:px-7">
                        <div class="mx-auto grid size-16 place-items-center rounded-2xl border border-gold/30 bg-white/5">
                            <i class="pi pi-camera text-2xl text-gold-soft" />
                        </div>
                        <h2 class="mt-4 text-lg text-white">{{ $t('Aktifkan kamera untuk memindai') }}</h2>
                        <p class="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-[#bfe8f4]">
                            {{ $t('Browser akan meminta izin kamera. Tidak ada foto yang dikirim atau disimpan.') }}
                        </p>
                        <Button class="mx-auto mt-5 min-w-[12rem] justify-center" :label="$t('Aktifkan kamera')" icon="pi pi-camera" severity="warn" @click="startCamera" />
                    </div>
                </div>
            </div>

            <div v-if="status === 'scanning'" class="flex flex-col items-center justify-center gap-3 border-t border-line p-3 text-center sm:flex-row sm:justify-between sm:text-left">
                <span class="flex items-center gap-2 text-xs text-muted"><span class="size-2 animate-pulse rounded-full bg-emerald-500" />{{ $t('Kamera aktif') }}</span>
                <div class="flex gap-2">
                    <Button v-if="torchSupported" :label="torchOn ? $t('Matikan senter') : $t('Senter')" icon="pi pi-lightbulb" size="small" severity="secondary" variant="outlined" @click="toggleTorch" />
                    <Button :label="$t('Hentikan')" icon="pi pi-stop-circle" size="small" severity="danger" variant="outlined" @click="stopCamera" />
                </div>
            </div>
        </section>

        <aside class="space-y-3">
            <section class="panel p-4">
                <div class="flex items-center justify-between gap-3">
                    <h2 class="panel-title">{{ $t('QR test') }}</h2>
                    <Tag :value="$t('Demo')" severity="warn" rounded />
                </div>
                <img src="/demo-presensi-qr.svg" alt="QR demo presensi" class="mx-auto mt-4 w-full max-w-[13rem] rounded-xl border border-line bg-white p-3" />
                <p class="mt-3 text-center text-xs leading-relaxed text-muted">
                    {{ $t('Buka gambar ini di perangkat lain, lalu pindai dari kamera Presensi.') }}
                </p>
                <div class="mt-4 grid gap-2">
                    <a href="/demo-presensi-qr.svg" target="_blank" rel="noopener" class="no-underline">
                        <Button :label="$t('Buka QR test')" icon="pi pi-external-link" severity="secondary" variant="outlined" fluid />
                    </a>
                    <Button :label="$t('Uji baca QR demo')" icon="pi pi-qrcode" size="small" variant="text" @click="scanDemoImage" />
                </div>
            </section>

            <section v-if="status === 'error' || errorMessage" class="rounded-2xl border border-red-200 bg-red-50 p-4">
                <div class="flex gap-2">
                    <i class="pi pi-exclamation-circle mt-0.5 text-cinnabar" />
                    <div>
                        <p class="text-sm text-red-800">{{ $t('Kamera tidak dapat digunakan') }}</p>
                        <p class="mt-1 text-xs leading-relaxed text-red-700">{{ errorMessage }}</p>
                    </div>
                </div>
                <Button class="mt-3" :label="$t('Coba lagi')" size="small" severity="danger" variant="outlined" @click="startCamera" />
            </section>

            <section class="rounded-2xl border border-line bg-stone-50 p-4 text-xs leading-relaxed text-muted">
                <p class="font-medium text-ink-soft">{{ $t('Catatan demo') }}</p>
                <ul class="mt-2 space-y-1.5 pl-4">
                    <li>{{ $t('Dioptimalkan untuk Chrome/Edge desktop dan Android.') }}</li>
                    <li>{{ $t('Kamera aktif hanya setelah tombol ditekan.') }}</li>
                    <li>{{ $t('Kamera otomatis berhenti setelah QR terbaca atau halaman ditutup.') }}</li>
                    <li>{{ $t('Hasil scan belum mengubah data presensi.') }}</li>
                </ul>
            </section>
        </aside>
    </div>
</template>

<style scoped>
.scanner-panel {
    box-shadow: 0 22px 55px -36px rgba(40, 29, 22, 0.75);
}

.scanner-stage {
    position: relative;
    display: grid;
    width: 100%;
    min-height: 25rem;
    aspect-ratio: 3 / 4;
    place-items: center;
    overflow: hidden;
    background:
        radial-gradient(circle at 50% 35%, rgba(201, 164, 76, 0.1), transparent 18rem),
        #17100c;
}

.scanner-video {
    position: absolute;
    inset: 0;
    height: 100%;
    width: 100%;
    object-fit: cover;
}

.scan-frame {
    position: relative;
    width: min(62%, 18rem);
    aspect-ratio: 1;
    border: 2px solid rgba(235, 217, 172, 0.95);
    border-radius: 1.1rem;
    box-shadow:
        0 0 0 999px rgba(23, 16, 12, 0.24),
        inset 0 0 0 1px rgba(255, 255, 255, 0.22);
}

.scan-line {
    position: absolute;
    inset-inline: 0.7rem;
    top: 18%;
    height: 2px;
    border-radius: 99px;
    background: linear-gradient(90deg, transparent, #f4dfaa, transparent);
    box-shadow: 0 0 14px rgba(244, 223, 170, 0.8);
    animation: scan-line 2.2s ease-in-out infinite alternate;
}

@keyframes scan-line {
    from { top: 18%; opacity: 0.55; }
    to { top: 82%; opacity: 1; }
}

@media (min-width: 640px) {
    .scanner-stage {
        min-height: 23rem;
        aspect-ratio: 4 / 3;
    }
}

@media (prefers-reduced-motion: reduce) {
    .scan-line {
        animation: none;
        top: 50%;
    }
}
</style>
