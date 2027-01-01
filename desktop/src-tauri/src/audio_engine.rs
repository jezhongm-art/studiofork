use base64::engine::general_purpose::STANDARD as BASE64_STANDARD;
use base64::Engine;
use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use cpal::{
    BufferSize, Device, Sample, SampleFormat, SampleRate, Stream, StreamConfig,
    SupportedBufferSize, SupportedStreamConfig, SupportedStreamConfigRange, I24,
};
use serde::Serialize;
use std::cell::UnsafeCell;
use std::collections::{BTreeSet, HashSet, VecDeque};
use std::panic::{catch_unwind, AssertUnwindSafe};
use std::sync::atomic::{AtomicBool, AtomicU32, AtomicU64, AtomicU8, AtomicUsize, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::thread::{self, JoinHandle};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

pub const MONITOR_RING_CAPACITY: usize = 4096;
pub const MONITOR_MAX_LAG_FRAMES: usize = 1024;
pub const FX_MONITOR_RING_CAPACITY: usize = 8192;
pub const FX_MONITOR_MAX_LAG_FRAMES: usize = 2048;
pub const PLAYBACK_RING_CAPACITY: usize = 16384;
pub const PLAYBACK_MAX_LAG_FRAMES: usize = 2048;
pub const DEFAULT_PLAYBACK_SAMPLE_RATE: u32 = 48000;
pub const RECORD_RING_CAPACITY: usize = 65536;
pub const MAX_METER_CHANNELS: usize = 8;
pub const MAX_RECORDING_DURATION_SEC: usize = 600;
pub const DEFAULT_PREFERRED_BUFFER_SIZE: u32 = 128;
pub const MAX_ERROR_HISTORY: usize = 10;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u8)]
pub enum ChannelMode {
    AutoMono = 0,
    Ch1 = 1,
    Ch2 = 2,
    Ch3 = 3,
    Ch4 = 4,
    Ch34 = 5,
}

impl ChannelMode {
    pub fn parse(raw: Option<&str>) -> Self {
        match raw.map(str::trim) {
            Some("ch1") => Self::Ch1,
            Some("ch2") => Self::Ch2,
            Some("ch3") => Self::Ch3,
            Some("ch4") => Self::Ch4,
            Some("ch3-4") => Self::Ch34,
            _ => Self::AutoMono,
        }
    }

    pub fn from_u8(val: u8) -> Self {
        match val {
            1 => Self::Ch1,
            2 => Self::Ch2,
            3 => Self::Ch3,
            4 => Self::Ch4,
            5 => Self::Ch34,
            _ => Self::AutoMono,
        }
    }

    #[inline]
    pub fn mix_frame(self, channels: &[f32]) -> f32 {
        let len = channels.len().min(MAX_METER_CHANNELS);
        if len == 0 {
            return 0.0;
        }
        match self {
            Self::Ch1 => channels[0],
            Self::Ch2 => {
                if len > 1 {
                    channels[1]
                } else {
                    0.0
                }
            }
            Self::Ch3 => {
                if len > 2 {
                    channels[2]
                } else {
                    0.0
                }
            }
            Self::Ch4 => {
                if len > 3 {
                    channels[3]
                } else {
                    0.0
                }
            }
            Self::Ch34 => {
                let mut acc = 0.0f32;
                if len > 2 {
                    acc += channels[2];
                }
                if len > 3 {
                    acc += channels[3];
                }
                acc
            }
            Self::AutoMono => {
                let mut acc = 0.0f32;
                for &sample in &channels[..len] {
                    acc += sample;
                }
                acc
            }
        }
    }
}

#[inline]
pub fn sanitize_preferred_buffer_size(raw: Option<u32>) -> u32 {
    match raw {
        Some(64) => 64,
        Some(128) => 128,
        Some(256) => 256,
        _ => DEFAULT_PREFERRED_BUFFER_SIZE,
    }
}

#[inline]
pub fn input_gain_db_to_linear(db: f64) -> f32 {
    if !db.is_finite() {
        return 1.0;
    }
    let clamped = db.clamp(-24.0, 36.0);
    10.0_f64.powf(clamped / 20.0) as f32
}

#[inline]
pub fn sanitize_monitor_output_gain(raw: Option<f64>) -> f32 {
    match raw {
        Some(v) if v.is_finite() => (v as f32).clamp(0.0, 2.0),
        _ => 1.0,
    }
}

#[inline]
pub fn apply_input_gain_and_soft_clip(sample: f32, gain_linear: f32) -> f32 {
    let safe = if sample.is_finite() { sample } else { 0.0 };
    let scaled = safe * gain_linear;
    let abs_val = scaled.abs();
    if abs_val <= 0.85 {
        return scaled;
    }
    let shaped = 0.85 + 0.14 * ((abs_val - 0.85) / 0.14).tanh();
    if scaled < 0.0 {
        -shaped
    } else {
        shaped
    }
}

#[inline]
pub fn soft_clip_f32(sample: f32) -> f32 {
    apply_input_gain_and_soft_clip(sample, 1.0)
}

#[inline]
pub fn compute_estimated_round_trip_ms(buffer_size_frames: u32, sample_rate: u32) -> f64 {
    if buffer_size_frames == 0 || sample_rate == 0 {
        return 0.0;
    }
    let raw_ms = (buffer_size_frames as f64 * 2.0 / sample_rate as f64) * 1000.0;
    (raw_ms * 10.0).round() / 10.0
}

#[inline]
fn sanitize_unit_f32(sample: f32) -> f32 {
    if sample.is_finite() {
        sample.clamp(-1.0, 1.0)
    } else {
        0.0
    }
}

// --- Panic-free, allocation-free sample conversions for all cpal 0.16 SampleFormats ---

#[inline]
fn sample_f32_to_f32(s: f32) -> f32 {
    if s.is_finite() {
        s
    } else {
        0.0
    }
}

#[inline]
fn sample_f64_to_f32(s: f64) -> f32 {
    let v = s as f32;
    if v.is_finite() {
        v
    } else {
        0.0
    }
}

#[inline]
fn sample_i8_to_f32(s: i8) -> f32 {
    s as f32 / 128.0
}

#[inline]
fn sample_i16_to_f32(s: i16) -> f32 {
    s as f32 / 32768.0
}

#[inline]
fn sample_i24_to_f32(s: I24) -> f32 {
    s.inner() as f32 / 8_388_608.0
}

#[inline]
fn sample_i32_to_f32(s: i32) -> f32 {
    (s as f64 / 2_147_483_648.0) as f32
}

#[inline]
fn sample_i64_to_f32(s: i64) -> f32 {
    (s as f64 / 9_223_372_036_854_775_808.0) as f32
}

#[inline]
fn sample_u8_to_f32(s: u8) -> f32 {
    (s as f32 - 128.0) / 128.0
}

#[inline]
fn sample_u16_to_f32(s: u16) -> f32 {
    (s as f32 - 32768.0) / 32768.0
}

#[inline]
fn sample_u32_to_f32(s: u32) -> f32 {
    ((s as f64 - 2_147_483_648.0) / 2_147_483_648.0) as f32
}

#[inline]
fn sample_u64_to_f32(s: u64) -> f32 {
    ((s as f64 - 9_223_372_036_854_775_808.0) / 9_223_372_036_854_775_808.0) as f32
}

#[inline]
fn f32_to_pcm_i8(sample: f32) -> i8 {
    let clamped = sanitize_unit_f32(sample);
    let scaled = if clamped < 0.0 {
        clamped * 128.0
    } else {
        clamped * 127.0
    };
    scaled.round().clamp(-128.0, 127.0) as i8
}

#[inline]
fn f32_to_pcm_i16(sample: f32) -> i16 {
    let clamped = sanitize_unit_f32(sample);
    let scaled = if clamped < 0.0 {
        clamped * 32768.0
    } else {
        clamped * 32767.0
    };
    scaled.round().clamp(-32768.0, 32767.0) as i16
}

#[inline]
fn f32_to_pcm_i24(sample: f32) -> I24 {
    let clamped = sanitize_unit_f32(sample) as f64;
    let scaled = if clamped < 0.0 {
        clamped * 8_388_608.0
    } else {
        clamped * 8_388_607.0
    };
    let raw = scaled.round().clamp(-8_388_608.0, 8_388_607.0) as i32;
    I24::new(raw).unwrap_or(I24::EQUILIBRIUM)
}

#[inline]
fn f32_to_pcm_i32(sample: f32) -> i32 {
    let clamped = sanitize_unit_f32(sample) as f64;
    let scaled = if clamped < 0.0 {
        clamped * 2_147_483_648.0
    } else {
        clamped * 2_147_483_647.0
    };
    scaled.round().clamp(i32::MIN as f64, i32::MAX as f64) as i32
}

#[inline]
fn f32_to_pcm_i64(sample: f32) -> i64 {
    let clamped = sanitize_unit_f32(sample) as f64;
    // Scale slightly under 2^63 to avoid f64 -> i64 saturation edge cases at +1.0
    let scaled = clamped * 9_223_372_036_854_774_784.0;
    scaled as i64
}

#[inline]
fn f32_to_pcm_u8(sample: f32) -> u8 {
    let clamped = sanitize_unit_f32(sample);
    ((clamped * 127.0) + 128.0).round().clamp(0.0, 255.0) as u8
}

#[inline]
fn f32_to_pcm_u16(sample: f32) -> u16 {
    let clamped = sanitize_unit_f32(sample);
    ((clamped * 32767.0) + 32768.0)
        .round()
        .clamp(0.0, 65535.0) as u16
}

#[inline]
fn f32_to_pcm_u32(sample: f32) -> u32 {
    let clamped = sanitize_unit_f32(sample) as f64;
    ((clamped * 2_147_483_647.0) + 2_147_483_648.0)
        .round()
        .clamp(0.0, u32::MAX as f64) as u32
}

#[inline]
fn f32_to_pcm_u64(sample: f32) -> u64 {
    let clamped = sanitize_unit_f32(sample) as f64;
    ((clamped * 9_223_372_036_854_774_784.0) + 9_223_372_036_854_775_808.0)
        .clamp(0.0, 18_446_744_073_709_549_568.0) as u64
}

#[inline]
fn f32_to_pcm_f64(sample: f32) -> f64 {
    sanitize_unit_f32(sample) as f64
}

pub fn make_wav_header(data_byte_length: usize, sample_rate: u32) -> [u8; 44] {
    let safe_data_bytes = data_byte_length.min(u32::MAX as usize) as u32;
    let safe_sr = sample_rate.max(1);
    let num_channels: u16 = 1;
    let bits_per_sample: u16 = 16;
    let block_align: u16 = num_channels * (bits_per_sample / 8);
    let byte_rate: u32 = safe_sr.saturating_mul(block_align as u32);
    let riff_chunk_size: u32 = 36_u32.saturating_add(safe_data_bytes);

    let mut header = [0u8; 44];
    header[0..4].copy_from_slice(b"RIFF");
    header[4..8].copy_from_slice(&riff_chunk_size.to_le_bytes());
    header[8..12].copy_from_slice(b"WAVE");
    header[12..16].copy_from_slice(b"fmt ");
    header[16..20].copy_from_slice(&16u32.to_le_bytes());
    header[20..22].copy_from_slice(&1u16.to_le_bytes());
    header[22..24].copy_from_slice(&num_channels.to_le_bytes());
    header[24..28].copy_from_slice(&safe_sr.to_le_bytes());
    header[28..32].copy_from_slice(&byte_rate.to_le_bytes());
    header[32..34].copy_from_slice(&block_align.to_le_bytes());
    header[34..36].copy_from_slice(&bits_per_sample.to_le_bytes());
    header[36..40].copy_from_slice(b"data");
    header[40..44].copy_from_slice(&safe_data_bytes.to_le_bytes());
    header
}

fn now_unix_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis().min(u64::MAX as u128) as u64)
        .unwrap_or(0)
}

/// Lock-free single-producer single-consumer ring buffer for real-time audio callbacks.
/// Producer exclusively writes `write_idx`; consumer exclusively writes `read_idx`.
pub struct SpscRingBuffer {
    buf: UnsafeCell<Box<[f32]>>,
    capacity: usize,
    mask: usize,
    read_idx: AtomicUsize,
    write_idx: AtomicUsize,
    max_lag_frames: Option<usize>,
}

// SAFETY: Single producer thread writes `write_idx` and slots ahead of `read_idx`;
// single consumer thread reads slots behind `write_idx` and updates `read_idx`, synchronized via Acquire/Release.
unsafe impl Send for SpscRingBuffer {}
unsafe impl Sync for SpscRingBuffer {}

impl SpscRingBuffer {
    pub fn new(capacity_power_of_two: usize, max_lag_frames: Option<usize>) -> Self {
        assert!(
            capacity_power_of_two >= 2 && capacity_power_of_two.is_power_of_two(),
            "SpscRingBuffer capacity must be a power of two >= 2"
        );
        Self {
            buf: UnsafeCell::new(vec![0.0f32; capacity_power_of_two].into_boxed_slice()),
            capacity: capacity_power_of_two,
            mask: capacity_power_of_two - 1,
            read_idx: AtomicUsize::new(0),
            write_idx: AtomicUsize::new(0),
            max_lag_frames,
        }
    }

    /// Must only be called while neither producer nor consumer callback is active.
    pub fn reset(&self) {
        self.read_idx.store(0, Ordering::Release);
        self.write_idx.store(0, Ordering::Release);
    }

    /// Consumer-only: discards all queued samples by advancing `read_idx` to `write_idx`.
    /// Safe to call from the consumer callback while the producer is active or idle.
    #[inline]
    pub fn discard_all(&self) {
        let w = self.write_idx.load(Ordering::Acquire);
        let r = self.read_idx.load(Ordering::Relaxed);
        if w != r {
            self.read_idx.store(w, Ordering::Release);
        }
    }

    #[inline]
    pub fn push(&self, sample: f32) -> bool {
        let w = self.write_idx.load(Ordering::Relaxed);
        let r = self.read_idx.load(Ordering::Acquire);
        if w.wrapping_sub(r) >= self.capacity {
            return false;
        }
        // SAFETY: Producer owns slot `w & mask` until `write_idx` is advanced with Release.
        unsafe {
            (*self.buf.get())[w & self.mask] = sample;
        }
        self.write_idx.store(w.wrapping_add(1), Ordering::Release);
        true
    }

    #[inline]
    pub fn trim_to_max_lag(&self) {
        if let Some(max_lag) = self.max_lag_frames {
            let r = self.read_idx.load(Ordering::Relaxed);
            let w = self.write_idx.load(Ordering::Acquire);
            if w.wrapping_sub(r) > max_lag {
                self.read_idx
                    .store(w.wrapping_sub(max_lag), Ordering::Release);
            }
        }
    }

    #[inline]
    pub fn pop_one(&self) -> Option<f32> {
        let r = self.read_idx.load(Ordering::Relaxed);
        let w = self.write_idx.load(Ordering::Acquire);
        if w == r {
            return None;
        }
        // SAFETY: Consumer owns slot `r & mask` synchronized by Acquire load of `write_idx`.
        let sample = unsafe { (*self.buf.get())[r & self.mask] };
        self.read_idx.store(r.wrapping_add(1), Ordering::Release);
        Some(sample)
    }

    #[inline]
    pub fn pop_slice(&self, out: &mut [f32]) -> usize {
        let mut r = self.read_idx.load(Ordering::Relaxed);
        let w = self.write_idx.load(Ordering::Acquire);
        let mut avail = w.wrapping_sub(r);

        if let Some(max_lag) = self.max_lag_frames {
            if avail > max_lag {
                r = w.wrapping_sub(max_lag);
                avail = max_lag;
            }
        }

        let to_read = avail.min(out.len());
        // SAFETY: Consumer owns slots `[r, r + to_read)` synchronized by Acquire load of `write_idx`.
        unsafe {
            let slice = &*self.buf.get();
            for (i, dst) in out.iter_mut().take(to_read).enumerate() {
                *dst = slice[r.wrapping_add(i) & self.mask];
            }
        }
        self.read_idx
            .store(r.wrapping_add(to_read), Ordering::Release);
        to_read
    }

    #[cfg(test)]
    #[inline]
    pub fn pull_interleaved<T, F>(&self, output: &mut [T], channels: usize, mut convert: F)
    where
        F: FnMut(f32) -> T,
        T: Copy,
    {
        let ch = channels.max(1);
        let frames = output.len() / ch;
        let zero = convert(0.0);
        let mut r = self.read_idx.load(Ordering::Relaxed);
        let w = self.write_idx.load(Ordering::Acquire);
        let mut avail = w.wrapping_sub(r);

        if let Some(max_lag) = self.max_lag_frames {
            if avail > max_lag {
                r = w.wrapping_sub(max_lag);
                avail = max_lag;
            }
        }

        let to_read = avail.min(frames);
        // SAFETY: Consumer reads `[r, r + to_read)` synchronized by Acquire load of `write_idx`.
        unsafe {
            let slice = &*self.buf.get();
            for i in 0..to_read {
                let sample = convert(slice[r.wrapping_add(i) & self.mask]);
                let base = i * ch;
                for c in 0..ch {
                    output[base + c] = sample;
                }
            }
        }
        for i in to_read..frames {
            let base = i * ch;
            for c in 0..ch {
                output[base + c] = zero;
            }
        }
        self.read_idx
            .store(r.wrapping_add(to_read), Ordering::Release);
    }

    #[cfg(test)]
    #[inline]
    pub fn available_samples(&self) -> usize {
        let r = self.read_idx.load(Ordering::Acquire);
        let w = self.write_idx.load(Ordering::Acquire);
        w.wrapping_sub(r)
    }

    /// Push interleaved stereo `[L, R, ...]` f32 frames. Returns `(written_frames, dropped_frames)`.
    #[cfg(test)]
    #[inline]
    pub fn push_stereo_f32_slice(&self, interleaved_lr: &[f32]) -> (usize, usize) {
        let total_frames = interleaved_lr.len() / 2;
        if total_frames == 0 {
            return (0, 0);
        }
        let w = self.write_idx.load(Ordering::Relaxed);
        let r = self.read_idx.load(Ordering::Acquire);
        let used = w.wrapping_sub(r);
        let free_frames = self.capacity.saturating_sub(used) / 2;
        let to_write = total_frames.min(free_frames);
        let dropped = total_frames - to_write;

        if to_write > 0 {
            // SAFETY: Producer owns slots `[w, w + to_write * 2)` until `write_idx` is published.
            unsafe {
                let slice = &mut *self.buf.get();
                for frame_idx in 0..to_write {
                    let src = frame_idx * 2;
                    let raw_l = interleaved_lr[src];
                    let raw_r = interleaved_lr[src + 1];
                    let l = if raw_l.is_finite() { raw_l } else { 0.0 };
                    let r_val = if raw_r.is_finite() { raw_r } else { 0.0 };
                    let dst = w.wrapping_add(src);
                    slice[dst & self.mask] = l;
                    slice[dst.wrapping_add(1) & self.mask] = r_val;
                }
            }
            self.write_idx
                .store(w.wrapping_add(to_write * 2), Ordering::Release);
        }

        (to_write, dropped)
    }

    /// Push little-endian interleaved stereo f32 PCM bytes directly without allocation.
    /// Trailing partial-frame bytes (< 8 bytes) are ignored; NaN/Inf are sanitized to 0.0.
    /// Returns `(written_frames, dropped_frames)`.
    #[inline]
    pub fn push_stereo_le_bytes(&self, bytes: &[u8]) -> (usize, usize) {
        let total_frames = bytes.len() / 8;
        if total_frames == 0 {
            return (0, 0);
        }
        let w = self.write_idx.load(Ordering::Relaxed);
        let r = self.read_idx.load(Ordering::Acquire);
        let used = w.wrapping_sub(r);
        let free_frames = self.capacity.saturating_sub(used) / 2;
        let to_write = total_frames.min(free_frames);
        let dropped = total_frames - to_write;

        if to_write > 0 {
            // SAFETY: Producer owns slots `[w, w + to_write * 2)` until `write_idx` is published.
            unsafe {
                let slice = &mut *self.buf.get();
                for (frame_idx, chunk) in bytes.chunks_exact(8).take(to_write).enumerate() {
                    let raw_l = f32::from_le_bytes([chunk[0], chunk[1], chunk[2], chunk[3]]);
                    let raw_r = f32::from_le_bytes([chunk[4], chunk[5], chunk[6], chunk[7]]);
                    let l = if raw_l.is_finite() { raw_l } else { 0.0 };
                    let r_val = if raw_r.is_finite() { raw_r } else { 0.0 };
                    let dst = w.wrapping_add(frame_idx * 2);
                    slice[dst & self.mask] = l;
                    slice[dst.wrapping_add(1) & self.mask] = r_val;
                }
            }
            self.write_idx
                .store(w.wrapping_add(to_write * 2), Ordering::Release);
        }

        (to_write, dropped)
    }

    /// Trim excess buffered stereo frames down to `max_lag_frames` (in samples, rounded to even).
    /// Returns number of dropped stereo frames.
    #[inline]
    pub fn trim_stereo_to_max_lag(&self) -> usize {
        if let Some(max_lag_samples) = self.max_lag_frames {
            let even_max = max_lag_samples & !1;
            let r = self.read_idx.load(Ordering::Relaxed);
            let w = self.write_idx.load(Ordering::Acquire);
            let avail = w.wrapping_sub(r);
            if avail > even_max {
                let drop_samples = (avail - even_max) & !1;
                if drop_samples > 0 {
                    self.read_idx
                        .store(r.wrapping_add(drop_samples), Ordering::Release);
                    return drop_samples / 2;
                }
            }
        }
        0
    }

    #[inline]
    pub fn pop_stereo_frame(&self) -> Option<(f32, f32)> {
        let r = self.read_idx.load(Ordering::Relaxed);
        let w = self.write_idx.load(Ordering::Acquire);
        if w.wrapping_sub(r) < 2 {
            return None;
        }
        // SAFETY: Consumer owns slots `r` and `r + 1` synchronized by Acquire load of `write_idx`.
        let (l, r_val) = unsafe {
            let slice = &*self.buf.get();
            (slice[r & self.mask], slice[r.wrapping_add(1) & self.mask])
        };
        self.read_idx.store(r.wrapping_add(2), Ordering::Release);
        Some((l, r_val))
    }
}

/// Zero-allocation, lock-free linear interpolation resampler for mismatched input/output sample rates.
pub struct MonitorResampler {
    input_sample_rate: u32,
    output_sample_rate: u32,
    ratio: f64,
    phase: f64,
    prev_sample: f32,
    curr_sample: f32,
    primed: bool,
}

impl MonitorResampler {
    pub fn new(input_sample_rate: u32, output_sample_rate: u32) -> Self {
        let in_sr = input_sample_rate.max(1);
        let out_sr = output_sample_rate.max(1);
        Self {
            input_sample_rate: in_sr,
            output_sample_rate: out_sr,
            ratio: in_sr as f64 / out_sr as f64,
            phase: 0.0,
            prev_sample: 0.0,
            curr_sample: 0.0,
            primed: false,
        }
    }

    #[inline]
    pub fn set_input_sample_rate(&mut self, input_sample_rate: u32) {
        let in_sr = input_sample_rate.max(1);
        if in_sr != self.input_sample_rate {
            self.input_sample_rate = in_sr;
            self.ratio = in_sr as f64 / self.output_sample_rate as f64;
        }
    }

    #[inline]
    pub fn is_passthrough(&self) -> bool {
        (self.ratio - 1.0).abs() < 1e-6
    }

    #[inline]
    pub fn reset(&mut self) {
        self.phase = 0.0;
        self.prev_sample = 0.0;
        self.curr_sample = 0.0;
        self.primed = false;
    }

    #[inline]
    pub fn next_sample(&mut self, ring: &SpscRingBuffer) -> f32 {
        if self.is_passthrough() {
            return ring.pop_one().unwrap_or(0.0);
        }

        if !self.primed {
            if let Some(first) = ring.pop_one() {
                self.prev_sample = first;
                self.curr_sample = ring.pop_one().unwrap_or(first);
                self.phase = 0.0;
                self.primed = true;
            } else {
                return 0.0;
            }
        }

        while self.phase >= 1.0 {
            self.phase -= 1.0;
            self.prev_sample = self.curr_sample;
            match ring.pop_one() {
                Some(next) => {
                    self.curr_sample = next;
                }
                None => {
                    self.prev_sample *= 0.85;
                    self.curr_sample *= 0.85;
                    self.phase = 0.0;
                    if self.curr_sample.abs() < 1e-5 && self.prev_sample.abs() < 1e-5 {
                        self.prev_sample = 0.0;
                        self.curr_sample = 0.0;
                        self.primed = false;
                    }
                    break;
                }
            }
        }

        if !self.primed {
            return 0.0;
        }

        let frac = self.phase as f32;
        let interp = self.prev_sample + (self.curr_sample - self.prev_sample) * frac;
        self.phase += self.ratio;
        interp
    }

    #[cfg(test)]
    #[inline]
    pub fn pull_interleaved<T, F>(
        &mut self,
        ring: &SpscRingBuffer,
        output: &mut [T],
        channels: usize,
        mut convert: F,
    ) where
        F: FnMut(f32) -> T,
        T: Copy,
    {
        if self.is_passthrough() {
            ring.pull_interleaved(output, channels, convert);
            return;
        }

        let ch = channels.max(1);
        let frames = output.len() / ch;
        ring.trim_to_max_lag();

        for i in 0..frames {
            let sample = convert(self.next_sample(ring));
            let base = i * ch;
            for c in 0..ch {
                output[base + c] = sample;
            }
        }
    }
}

/// Zero-allocation, lock-free linear interpolation stereo resampler for WebView2 DAW playback bridge.
pub struct StereoPlaybackResampler {
    input_sample_rate: u32,
    output_sample_rate: u32,
    ratio: f64,
    phase: f64,
    prev_l: f32,
    prev_r: f32,
    curr_l: f32,
    curr_r: f32,
    primed: bool,
}

impl StereoPlaybackResampler {
    pub fn new(input_sample_rate: u32, output_sample_rate: u32) -> Self {
        let in_sr = input_sample_rate.max(1);
        let out_sr = output_sample_rate.max(1);
        Self {
            input_sample_rate: in_sr,
            output_sample_rate: out_sr,
            ratio: in_sr as f64 / out_sr as f64,
            phase: 0.0,
            prev_l: 0.0,
            prev_r: 0.0,
            curr_l: 0.0,
            curr_r: 0.0,
            primed: false,
        }
    }

    #[inline]
    pub fn set_input_sample_rate(&mut self, input_sample_rate: u32) {
        let in_sr = input_sample_rate.max(1);
        if in_sr != self.input_sample_rate {
            self.input_sample_rate = in_sr;
            self.ratio = in_sr as f64 / self.output_sample_rate as f64;
        }
    }

    #[inline]
    pub fn is_passthrough(&self) -> bool {
        (self.ratio - 1.0).abs() < 1e-6
    }

    #[inline]
    pub fn reset(&mut self) {
        self.phase = 0.0;
        self.prev_l = 0.0;
        self.prev_r = 0.0;
        self.curr_l = 0.0;
        self.curr_r = 0.0;
        self.primed = false;
    }

    #[inline]
    pub fn next_frame(&mut self, ring: &SpscRingBuffer, had_underrun: &mut bool) -> (f32, f32) {
        if self.is_passthrough() {
            match ring.pop_stereo_frame() {
                Some((l, r)) => {
                    self.prev_l = l;
                    self.prev_r = r;
                    self.curr_l = l;
                    self.curr_r = r;
                    self.primed = true;
                    return (l, r);
                }
                None => {
                    if self.primed {
                        *had_underrun = true;
                        self.curr_l *= 0.85;
                        self.curr_r *= 0.85;
                        self.prev_l = self.curr_l;
                        self.prev_r = self.curr_r;
                        if self.curr_l.abs() < 1e-5 && self.curr_r.abs() < 1e-5 {
                            self.prev_l = 0.0;
                            self.prev_r = 0.0;
                            self.curr_l = 0.0;
                            self.curr_r = 0.0;
                            self.primed = false;
                        }
                        return (self.curr_l, self.curr_r);
                    }
                    return (0.0, 0.0);
                }
            }
        }

        if !self.primed {
            if let Some((l0, r0)) = ring.pop_stereo_frame() {
                self.prev_l = l0;
                self.prev_r = r0;
                let (l1, r1) = ring.pop_stereo_frame().unwrap_or((l0, r0));
                self.curr_l = l1;
                self.curr_r = r1;
                self.phase = 0.0;
                self.primed = true;
            } else {
                return (0.0, 0.0);
            }
        }

        while self.phase >= 1.0 {
            self.phase -= 1.0;
            self.prev_l = self.curr_l;
            self.prev_r = self.curr_r;
            match ring.pop_stereo_frame() {
                Some((nl, nr)) => {
                    self.curr_l = nl;
                    self.curr_r = nr;
                }
                None => {
                    *had_underrun = true;
                    self.prev_l *= 0.85;
                    self.prev_r *= 0.85;
                    self.curr_l *= 0.85;
                    self.curr_r *= 0.85;
                    self.phase = 0.0;
                    if self.curr_l.abs() < 1e-5
                        && self.curr_r.abs() < 1e-5
                        && self.prev_l.abs() < 1e-5
                        && self.prev_r.abs() < 1e-5
                    {
                        self.prev_l = 0.0;
                        self.prev_r = 0.0;
                        self.curr_l = 0.0;
                        self.curr_r = 0.0;
                        self.primed = false;
                    }
                    break;
                }
            }
        }

        if !self.primed {
            return (0.0, 0.0);
        }

        let frac = self.phase as f32;
        let out_l = self.prev_l + (self.curr_l - self.prev_l) * frac;
        let out_r = self.prev_r + (self.curr_r - self.prev_r) * frac;
        self.phase += self.ratio;
        (out_l, out_r)
    }
}

/// Unified lock-free, allocation-free stereo DAW playback + mono mic monitor mixer.
/// Channels 3+ are zero-filled; output passes through `soft_clip_f32` before format conversion.
#[inline]
#[allow(clippy::too_many_arguments)]
pub fn mix_output_interleaved<T, F>(
    output: &mut [T],
    channels: usize,
    playback_active: bool,
    monitor_active: bool,
    monitor_gain: f32,
    playback_ring: &SpscRingBuffer,
    monitor_ring: &SpscRingBuffer,
    playback_resampler: &mut StereoPlaybackResampler,
    monitor_resampler: &mut MonitorResampler,
    silence: T,
    mut convert: F,
) -> (bool, usize)
where
    F: FnMut(f32) -> T,
    T: Copy,
{
    if !playback_active && !monitor_active {
        playback_resampler.reset();
        monitor_resampler.reset();
        monitor_ring.discard_all();
        output.fill(silence);
        return (false, 0);
    }

    if !playback_active {
        playback_resampler.reset();
    }
    if !monitor_active {
        monitor_resampler.reset();
        monitor_ring.discard_all();
    }

    let overrun_frames = if playback_active {
        playback_ring.trim_stereo_to_max_lag()
    } else {
        0
    };
    if monitor_active {
        monitor_ring.trim_to_max_lag();
    }

    let safe_mon_gain = if monitor_gain.is_finite() {
        monitor_gain.clamp(0.0, 2.0)
    } else {
        1.0
    };

    let ch = channels.max(1);
    let frames = output.len() / ch;
    let mut had_underrun = false;

    for i in 0..frames {
        let (pb_l, pb_r) = if playback_active {
            playback_resampler.next_frame(playback_ring, &mut had_underrun)
        } else {
            (0.0, 0.0)
        };
        let mon = if monitor_active {
            monitor_resampler.next_sample(monitor_ring) * safe_mon_gain
        } else {
            0.0
        };

        let base = i * ch;
        if ch == 1 {
            let mixed = (pb_l + pb_r) * 0.5 + mon;
            output[base] = convert(soft_clip_f32(mixed));
        } else {
            output[base] = convert(soft_clip_f32(pb_l + mon));
            output[base + 1] = convert(soft_clip_f32(pb_r + mon));
            for c in 2..ch {
                output[base + c] = silence;
            }
        }
    }

    let tail_start = frames * ch;
    for slot in &mut output[tail_start..] {
        *slot = silence;
    }

    (had_underrun, overrun_frames)
}

#[inline]
fn atomic_max_unit_f32(slot: &AtomicU32, value: f32) {
    let clamped = if value.is_finite() {
        value.clamp(0.0, 1.0)
    } else {
        0.0
    };
    let bits = clamped.to_bits();
    // Non-negative IEEE-754 floats preserve numerical order as u32 bits.
    slot.fetch_max(bits, Ordering::Relaxed);
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AudioErrorEntry {
    pub timestamp_ms: u64,
    pub source: String,
    pub message: String,
}

#[derive(Clone)]
struct ActiveStreamMeta {
    active: bool,
    label: String,
    device_id: String,
    channel_count: usize,
    sample_rate: u32,
    sample_format: String,
    driver_type: String,
    driver_name: String,
    buffer_size_frames: u32,
    is_asio: bool,
    output_active: bool,
    output_device_id: String,
    output_label: String,
    output_driver_type: String,
    output_driver_name: String,
    output_is_asio: bool,
    output_channels: usize,
    output_sample_rate: Option<u32>,
    output_sample_format: Option<String>,
    output_fell_back_to_default: bool,
    resampling_active: bool,
    fell_back_to_default: bool,
    output_warning: Option<String>,
}

impl Default for ActiveStreamMeta {
    fn default() -> Self {
        Self {
            active: false,
            label: String::new(),
            device_id: String::new(),
            channel_count: 1,
            sample_rate: 48000,
            sample_format: String::new(),
            driver_type: "wasapi".to_string(),
            driver_name: String::new(),
            buffer_size_frames: DEFAULT_PREFERRED_BUFFER_SIZE,
            is_asio: false,
            output_active: false,
            output_device_id: String::new(),
            output_label: String::new(),
            output_driver_type: "wasapi".to_string(),
            output_driver_name: String::new(),
            output_is_asio: false,
            output_channels: 2,
            output_sample_rate: None,
            output_sample_format: None,
            output_fell_back_to_default: false,
            resampling_active: false,
            fell_back_to_default: false,
            output_warning: None,
        }
    }
}

struct RealtimeSharedState {
    output_enabled: AtomicBool,
    fx_monitor_tap_enabled: AtomicBool,
    recording_active: AtomicBool,
    recording_limit_reached: AtomicBool,
    playback_active: AtomicBool,
    playback_sample_rate: AtomicU32,
    playback_underruns: AtomicU64,
    playback_overruns: AtomicU64,
    playback_pushed_frames: AtomicU64,
    fx_monitor_pushed_frames: AtomicU64,
    fx_monitor_pulled_frames: AtomicU64,
    fx_monitor_pull_calls: AtomicU64,
    fx_monitor_last_peak: AtomicU32,
    monitor_drain_gen: AtomicU64,
    monitor_input_sample_rate: AtomicU32,
    channel_mode: AtomicU8,
    input_gain_linear_bits: AtomicU32,
    monitor_output_gain_bits: AtomicU32,
    channel_peaks: [AtomicU32; MAX_METER_CHANNELS],
    mono_peak: AtomicU32,
    monitor_ring: SpscRingBuffer,
    fx_monitor_ring: SpscRingBuffer,
    fx_monitor_pull_lock: Mutex<()>,
    playback_ring: SpscRingBuffer,
    playback_push_lock: Mutex<()>,
    record_ring: SpscRingBuffer,
    meta: Mutex<ActiveStreamMeta>,
    error_history: Mutex<VecDeque<AudioErrorEntry>>,
}

impl RealtimeSharedState {
    fn new() -> Self {
        Self {
            output_enabled: AtomicBool::new(false),
            fx_monitor_tap_enabled: AtomicBool::new(false),
            recording_active: AtomicBool::new(false),
            recording_limit_reached: AtomicBool::new(false),
            playback_active: AtomicBool::new(false),
            playback_sample_rate: AtomicU32::new(DEFAULT_PLAYBACK_SAMPLE_RATE),
            playback_underruns: AtomicU64::new(0),
            playback_overruns: AtomicU64::new(0),
            playback_pushed_frames: AtomicU64::new(0),
            fx_monitor_pushed_frames: AtomicU64::new(0),
            fx_monitor_pulled_frames: AtomicU64::new(0),
            fx_monitor_pull_calls: AtomicU64::new(0),
            fx_monitor_last_peak: AtomicU32::new(0),
            monitor_drain_gen: AtomicU64::new(0),
            monitor_input_sample_rate: AtomicU32::new(DEFAULT_PLAYBACK_SAMPLE_RATE),
            channel_mode: AtomicU8::new(ChannelMode::AutoMono as u8),
            input_gain_linear_bits: AtomicU32::new(1.0f32.to_bits()),
            monitor_output_gain_bits: AtomicU32::new(1.0f32.to_bits()),
            channel_peaks: std::array::from_fn(|_| AtomicU32::new(0)),
            mono_peak: AtomicU32::new(0),
            monitor_ring: SpscRingBuffer::new(MONITOR_RING_CAPACITY, Some(MONITOR_MAX_LAG_FRAMES)),
            fx_monitor_ring: SpscRingBuffer::new(
                FX_MONITOR_RING_CAPACITY,
                Some(FX_MONITOR_MAX_LAG_FRAMES),
            ),
            fx_monitor_pull_lock: Mutex::new(()),
            playback_ring: SpscRingBuffer::new(
                PLAYBACK_RING_CAPACITY,
                Some(PLAYBACK_MAX_LAG_FRAMES * 2),
            ),
            playback_push_lock: Mutex::new(()),
            record_ring: SpscRingBuffer::new(RECORD_RING_CAPACITY, None),
            meta: Mutex::new(ActiveStreamMeta::default()),
            error_history: Mutex::new(VecDeque::with_capacity(MAX_ERROR_HISTORY)),
        }
    }

    fn record_error(&self, source: &str, message: impl Into<String>) {
        if let Ok(mut history) = self.error_history.lock() {
            if history.len() >= MAX_ERROR_HISTORY {
                history.pop_front();
            }
            history.push_back(AudioErrorEntry {
                timestamp_ms: now_unix_ms(),
                source: source.to_string(),
                message: message.into(),
            });
        }
    }

    /// Non-blocking error recorder for stream error callbacks so real-time threads never block.
    fn try_record_error_nonblocking(&self, source: &str, message: String) {
        if let Ok(mut history) = self.error_history.try_lock() {
            if history.len() >= MAX_ERROR_HISTORY {
                history.pop_front();
            }
            history.push_back(AudioErrorEntry {
                timestamp_ms: now_unix_ms(),
                source: source.to_string(),
                message,
            });
        }
    }

    fn snapshot_errors(&self) -> Vec<AudioErrorEntry> {
        self.error_history
            .lock()
            .map(|h| h.iter().cloned().collect())
            .unwrap_or_default()
    }

    fn clear_peaks(&self) {
        for slot in &self.channel_peaks {
            slot.store(0, Ordering::Relaxed);
        }
        self.mono_peak.store(0, Ordering::Relaxed);
    }

    #[inline]
    fn process_input_interleaved<T, F>(&self, data: &[T], channels: usize, to_f32: F)
    where
        T: Copy,
        F: Fn(T) -> f32,
    {
        let ch_count = channels.max(1);
        let meter_ch = ch_count.min(MAX_METER_CHANNELS);
        let mode = ChannelMode::from_u8(self.channel_mode.load(Ordering::Relaxed));
        let gain_linear = f32::from_bits(self.input_gain_linear_bits.load(Ordering::Relaxed));
        let push_monitor = self.output_enabled.load(Ordering::Relaxed);
        let push_fx_monitor = self.fx_monitor_tap_enabled.load(Ordering::Relaxed);
        let push_record = self.recording_active.load(Ordering::Relaxed);

        let mut local_ch_peaks = [0.0f32; MAX_METER_CHANNELS];
        let mut local_mono_peak = 0.0f32;
        let mut local_fx_pushed = 0u64;
        let mut local_fx_peak = 0.0f32;
        let mut frame_buf = [0.0f32; MAX_METER_CHANNELS];

        for frame in data.chunks_exact(ch_count) {
            for c in 0..meter_ch {
                let s = to_f32(frame[c]);
                let safe_s = if s.is_finite() { s } else { 0.0 };
                frame_buf[c] = safe_s;
                let a = safe_s.abs();
                if a > local_ch_peaks[c] {
                    local_ch_peaks[c] = a;
                }
            }
            let raw_mono = mode.mix_frame(&frame_buf[..meter_ch]);
            let processed = apply_input_gain_and_soft_clip(raw_mono, gain_linear);
            let abs_mono = processed.abs();
            if abs_mono > local_mono_peak {
                local_mono_peak = abs_mono;
            }
            if push_monitor {
                let _ = self.monitor_ring.push(processed);
            }
            if push_fx_monitor {
                if self.fx_monitor_ring.push(processed) {
                    local_fx_pushed += 1;
                }
                if abs_mono > local_fx_peak {
                    local_fx_peak = abs_mono;
                }
            }
            if push_record {
                let _ = self.record_ring.push(processed);
            }
        }

        for c in 0..meter_ch {
            atomic_max_unit_f32(&self.channel_peaks[c], local_ch_peaks[c]);
        }
        atomic_max_unit_f32(&self.mono_peak, local_mono_peak);
        if local_fx_pushed > 0 {
            self.fx_monitor_pushed_frames
                .fetch_add(local_fx_pushed, Ordering::Relaxed);
            atomic_max_unit_f32(&self.fx_monitor_last_peak, local_fx_peak);
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NativeAudioInputDevice {
    pub device_id: String,
    pub label: String,
    pub port_type: String,
    pub driver_type: String,
    pub is_asio: bool,
    pub is_usb: bool,
    pub channels: usize,
    pub available: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub unavailable_reason: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ListInputsResponse {
    pub inputs: Vec<NativeAudioInputDevice>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NativeAudioOutputDevice {
    pub device_id: String,
    pub label: String,
    pub driver_type: String,
    pub is_asio: bool,
    pub is_default: bool,
    pub available: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sample_rate: Option<u32>,
    pub channels: usize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub unavailable_reason: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ListOutputsResponse {
    pub outputs: Vec<NativeAudioOutputDevice>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConfigurePlaybackOutputResponse {
    pub active: bool,
    pub output_device_id: String,
    pub output_label: String,
    pub driver_type: String,
    pub is_asio: bool,
    pub sample_rate: u32,
    pub channels: usize,
    pub playback_sample_rate: u32,
    pub resampling_active: bool,
    pub fell_back_to_default: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub output_warning: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MonitorInfoResponse {
    pub label: String,
    pub device_id: String,
    pub channel_count: usize,
    pub sample_rate: u32,
    pub fell_back_to_default: bool,
    pub output_enabled: bool,
    pub fx_monitor_tap: bool,
    pub driver_type: String,
    pub driver_name: String,
    pub buffer_size_frames: u32,
    pub estimated_round_trip_ms: f64,
    pub is_asio: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub output_warning: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StopMonitorResponse {
    pub stopped: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InputLevelsResponse {
    pub channel_peaks: Vec<f64>,
    pub mono_peak: f64,
    pub channel_count: usize,
    pub sample_rate: u32,
    pub label: String,
    pub is_recording: bool,
    pub limit_reached: bool,
    pub driver_type: String,
    pub driver_name: String,
    pub buffer_size_frames: u32,
    pub estimated_round_trip_ms: f64,
    pub is_asio: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RecordingStartResponse {
    pub label: String,
    pub device_id: String,
    pub channel_count: usize,
    pub sample_rate: u32,
    pub fell_back_to_default: bool,
    pub driver_type: String,
    pub driver_name: String,
    pub buffer_size_frames: u32,
    pub estimated_round_trip_ms: f64,
    pub is_asio: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub output_warning: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RecordingStopResponse {
    pub wav_base64: String,
    pub sample_rate: u32,
    pub sample_count: usize,
    pub limit_reached: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AbortRecordingResponse {
    pub aborted: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DiagnosedStreamConfig {
    pub channels: u16,
    pub sample_rate: u32,
    pub sample_format: String,
    pub buffer_size_min: Option<u32>,
    pub buffer_size_max: Option<u32>,
    pub buffer_size_unknown: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DiagnosedAudioDevice {
    pub host: String,
    pub direction: String,
    pub device_id: String,
    pub name: String,
    pub is_default: bool,
    pub available: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub default_config: Option<DiagnosedStreamConfig>,
    pub supported_channels: Vec<u16>,
    pub min_sample_rate: Option<u32>,
    pub max_sample_rate: Option<u32>,
    pub supported_sample_formats: Vec<String>,
    pub buffer_size_min: Option<u32>,
    pub buffer_size_max: Option<u32>,
    pub buffer_size_unknown: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ActiveStreamDiagnostics {
    pub active: bool,
    pub label: String,
    pub device_id: String,
    pub driver_type: String,
    pub driver_name: String,
    pub is_asio: bool,
    pub input_channels: usize,
    pub input_sample_rate: u32,
    pub input_sample_format: String,
    pub input_buffer_size_frames: u32,
    pub output_active: bool,
    pub output_sample_rate: Option<u32>,
    pub output_sample_format: Option<String>,
    pub resampling_active: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub output_warning: Option<String>,
    pub is_recording: bool,
    pub track_monitor_active: bool,
    pub test_monitor_active: bool,
    pub fx_monitor_tap_active: bool,
    pub fx_monitor_pushed_frames: u64,
    pub fx_monitor_pulled_frames: u64,
    pub fx_monitor_pull_calls: u64,
    pub fx_monitor_last_peak: f32,
    pub monitor_output_gain: f32,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlaybackBridgeDiagnostics {
    pub active: bool,
    pub sample_rate: u32,
    pub output_device_id: String,
    pub output_label: String,
    pub output_sample_rate: Option<u32>,
    pub output_channels: usize,
    pub underruns: u64,
    pub overruns: u64,
    pub pushed_frames: u64,
    pub resampling_active: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub output_warning: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AudioDiagnosticsResponse {
    pub generated_at_ms: u64,
    pub asio_compiled: bool,
    pub com_note: String,
    pub active_stream: ActiveStreamDiagnostics,
    pub playback_bridge: PlaybackBridgeDiagnostics,
    pub devices: Vec<DiagnosedAudioDevice>,
    pub recent_errors: Vec<AudioErrorEntry>,
}

pub struct ConfigurePlaybackOutputParams {
    pub output_device_id: Option<String>,
    pub playback_sample_rate: Option<u32>,
    pub preferred_buffer_size: Option<u32>,
    pub enabled: Option<bool>,
}

pub struct StartMonitorParams {
    pub input_device_id: String,
    pub channel_mode: ChannelMode,
    pub output_enabled: bool,
    pub fx_monitor_tap: Option<bool>,
    pub monitor_output_gain: Option<f64>,
    pub scope: String,
    pub input_gain_db: Option<f64>,
    pub preferred_buffer_size: u32,
}

pub struct StartRecordingParams {
    pub input_device_id: String,
    pub channel_mode: ChannelMode,
    pub input_gain_db: Option<f64>,
    pub preferred_buffer_size: u32,
}

enum EngineCommand {
    ListInputs(mpsc::Sender<Result<ListInputsResponse, String>>),
    ListOutputs(mpsc::Sender<Result<ListOutputsResponse, String>>),
    ConfigurePlaybackOutput(
        ConfigurePlaybackOutputParams,
        mpsc::Sender<Result<ConfigurePlaybackOutputResponse, String>>,
    ),
    StartMonitor(
        StartMonitorParams,
        mpsc::Sender<Result<MonitorInfoResponse, String>>,
    ),
    StopMonitor(
        Option<String>,
        mpsc::Sender<Result<StopMonitorResponse, String>>,
    ),
    StartRecording(
        StartRecordingParams,
        mpsc::Sender<Result<RecordingStartResponse, String>>,
    ),
    StopRecording(mpsc::Sender<Result<RecordingStopResponse, String>>),
    AbortRecording(mpsc::Sender<Result<AbortRecordingResponse, String>>),
    Diagnose(mpsc::Sender<Result<AudioDiagnosticsResponse, String>>),
    Shutdown(mpsc::Sender<()>),
}

pub struct AudioEngineHandle {
    tx: mpsc::Sender<EngineCommand>,
    shared: Arc<RealtimeSharedState>,
    worker_join: Mutex<Option<JoinHandle<()>>>,
}

impl AudioEngineHandle {
    pub fn new() -> Self {
        let shared = Arc::new(RealtimeSharedState::new());
        let worker_shared = Arc::clone(&shared);
        let (tx, rx) = mpsc::channel::<EngineCommand>();

        let join = thread::Builder::new()
            .name("studiofork-audio-ctrl".to_string())
            .spawn(move || {
                let mut worker = EngineWorker::new(worker_shared);
                while let Ok(cmd) = rx.recv() {
                    if let EngineCommand::Shutdown(reply) = cmd {
                        worker.shutdown();
                        let _ = reply.send(());
                        return;
                    }
                    worker.handle_command(cmd);
                }
                worker.shutdown();
            })
            .expect("failed to spawn audio control thread");

        Self {
            tx,
            shared,
            worker_join: Mutex::new(Some(join)),
        }
    }

    pub fn list_inputs(&self) -> Result<ListInputsResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::ListInputs(reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }

    pub fn list_outputs(&self) -> Result<ListOutputsResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::ListOutputs(reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }

    pub fn configure_playback_output(
        &self,
        params: ConfigurePlaybackOutputParams,
    ) -> Result<ConfigurePlaybackOutputResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::ConfigurePlaybackOutput(params, reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }

    /// Lock-free producer push for interleaved stereo little-endian f32 PCM bytes.
    /// Bypasses the control thread completely; producer-only mutex serializes concurrent IPC calls
    /// while the real-time audio callback reads strictly lock-free.
    pub fn push_playback_pcm_bytes(&self, bytes: &[u8]) -> (usize, usize) {
        let _guard = self.shared.playback_push_lock.lock().unwrap_or_else(|e| e.into_inner());
        let (written, dropped) = self.shared.playback_ring.push_stereo_le_bytes(bytes);
        if written > 0 {
            self.shared
                .playback_pushed_frames
                .fetch_add(written as u64, Ordering::Relaxed);
        }
        if dropped > 0 {
            self.shared
                .playback_overruns
                .fetch_add(dropped as u64, Ordering::Relaxed);
        }
        (written, dropped)
    }

    /// Lock-free consumer drain of mono little-endian f32 PCM bytes for WebView2 FX monitor bridge.
    /// Bypasses the control thread completely; consumer-only mutex serializes concurrent IPC calls
    /// while the real-time input callback pushes strictly lock-free.
    pub fn pull_fx_monitor_pcm_bytes(&self, max_frames: usize) -> Vec<u8> {
        self.shared
            .fx_monitor_pull_calls
            .fetch_add(1, Ordering::Relaxed);
        let limit = max_frames.min(FX_MONITOR_MAX_LAG_FRAMES);
        if limit == 0 || !self.shared.fx_monitor_tap_enabled.load(Ordering::Acquire) {
            return Vec::new();
        }
        let _guard = self
            .shared
            .fx_monitor_pull_lock
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        if !self.shared.fx_monitor_tap_enabled.load(Ordering::Acquire) {
            return Vec::new();
        }
        let mut scratch = [0.0f32; FX_MONITOR_MAX_LAG_FRAMES];
        let count = self.shared.fx_monitor_ring.pop_slice(&mut scratch[..limit]);
        if count == 0 {
            return Vec::new();
        }
        self.shared
            .fx_monitor_pulled_frames
            .fetch_add(count as u64, Ordering::Relaxed);
        let mut bytes = Vec::with_capacity(count * 4);
        for &sample in &scratch[..count] {
            let safe = if sample.is_finite() { sample } else { 0.0 };
            bytes.extend_from_slice(&safe.to_le_bytes());
        }
        bytes
    }

    pub fn start_monitor(&self, params: StartMonitorParams) -> Result<MonitorInfoResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::StartMonitor(params, reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }

    pub fn stop_monitor(&self, scope: Option<String>) -> Result<StopMonitorResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::StopMonitor(scope, reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }

    pub fn get_input_levels(&self) -> InputLevelsResponse {
        let meta = self
            .shared
            .meta
            .lock()
            .map(|m| m.clone())
            .unwrap_or_default();

        let ch_count = meta.channel_count.clamp(1, MAX_METER_CHANNELS);
        let mut channel_peaks = Vec::with_capacity(ch_count);
        for c in 0..ch_count {
            let bits = self.shared.channel_peaks[c].swap(0, Ordering::AcqRel);
            channel_peaks.push(f32::from_bits(bits) as f64);
        }
        let mono_bits = self.shared.mono_peak.swap(0, Ordering::AcqRel);
        let estimated_rt =
            compute_estimated_round_trip_ms(meta.buffer_size_frames, meta.sample_rate);

        InputLevelsResponse {
            channel_peaks,
            mono_peak: f32::from_bits(mono_bits) as f64,
            channel_count: ch_count,
            sample_rate: meta.sample_rate,
            label: meta.label,
            is_recording: self.shared.recording_active.load(Ordering::Acquire),
            limit_reached: self.shared.recording_limit_reached.load(Ordering::Acquire),
            driver_type: meta.driver_type,
            driver_name: meta.driver_name,
            buffer_size_frames: meta.buffer_size_frames,
            estimated_round_trip_ms: estimated_rt,
            is_asio: meta.is_asio,
        }
    }

    pub fn start_recording(
        &self,
        params: StartRecordingParams,
    ) -> Result<RecordingStartResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::StartRecording(params, reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }

    pub fn stop_recording(&self) -> Result<RecordingStopResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::StopRecording(reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }

    pub fn abort_recording(&self) -> Result<AbortRecordingResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::AbortRecording(reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }

    pub fn diagnose(&self) -> Result<AudioDiagnosticsResponse, String> {
        let (reply_tx, reply_rx) = mpsc::channel();
        self.tx
            .send(EngineCommand::Diagnose(reply_tx))
            .map_err(|_| "Audio engine control thread stopped".to_string())?;
        reply_rx
            .recv()
            .map_err(|_| "Audio engine did not respond".to_string())?
    }

    /// Idempotent synchronous shutdown for Tauri window close / app exit hooks.
    /// Ensures ASIO/WASAPI streams are paused and dropped cleanly before `std::process::exit`.
    pub fn shutdown(&self) {
        let join_opt = self
            .worker_join
            .lock()
            .ok()
            .and_then(|mut slot| slot.take());
        let Some(join) = join_opt else {
            return;
        };
        let (reply_tx, reply_rx) = mpsc::channel();
        if self.tx.send(EngineCommand::Shutdown(reply_tx)).is_ok() {
            match reply_rx.recv_timeout(Duration::from_secs(3)) {
                Ok(()) => {
                    let _ = join.join();
                }
                Err(_) => {
                    eprintln!("[studiofork-audio] shutdown timed out after 3s; detaching audio control thread");
                }
            }
        }
    }
}

impl Drop for AudioEngineHandle {
    fn drop(&mut self) {
        self.shutdown();
    }
}

struct RecordingDrainHandle {
    stop_flag: Arc<AtomicBool>,
    join_handle: JoinHandle<Vec<i16>>,
    sample_rate: u32,
}

struct EngineWorker {
    shared: Arc<RealtimeSharedState>,
    input_stream: Option<Stream>,
    output_stream: Option<Stream>,
    drain_handle: Option<RecordingDrainHandle>,
    track_monitor_active: bool,
    test_monitor_active: bool,
    track_output_enabled: bool,
    track_fx_monitor_tap: bool,
    is_recording: bool,
    playback_enabled: bool,
    preferred_output_device_id: String,
    playback_buffer_size: u32,
    active_request_device_id: String,
    active_buffer_size: u32,
    current_input_gain_linear: f32,
    current_monitor_output_gain: f32,
}

impl EngineWorker {
    fn new(shared: Arc<RealtimeSharedState>) -> Self {
        Self {
            shared,
            input_stream: None,
            output_stream: None,
            drain_handle: None,
            track_monitor_active: false,
            test_monitor_active: false,
            track_output_enabled: true,
            track_fx_monitor_tap: false,
            is_recording: false,
            playback_enabled: false,
            preferred_output_device_id: String::new(),
            playback_buffer_size: DEFAULT_PREFERRED_BUFFER_SIZE,
            active_request_device_id: String::new(),
            active_buffer_size: DEFAULT_PREFERRED_BUFFER_SIZE,
            current_input_gain_linear: 1.0,
            current_monitor_output_gain: 1.0,
        }
    }

    fn is_any_active(&self) -> bool {
        self.track_monitor_active || self.test_monitor_active || self.is_recording
    }

    fn should_output_monitor(&self) -> bool {
        !self.test_monitor_active
            && self.track_monitor_active
            && self.track_output_enabled
            && !self.track_fx_monitor_tap
    }

    fn should_tap_fx_monitor(&self) -> bool {
        !self.test_monitor_active
            && self.track_monitor_active
            && self.track_fx_monitor_tap
            && !self.track_output_enabled
    }

    fn disable_and_reset_fx_monitor_tap(&self) {
        self.shared
            .fx_monitor_tap_enabled
            .store(false, Ordering::Release);
        self.shared
            .fx_monitor_last_peak
            .store(0, Ordering::Relaxed);
        let _guard = self
            .shared
            .fx_monitor_pull_lock
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        let mut discard = [0.0f32; 1024];
        while self.shared.fx_monitor_ring.pop_slice(&mut discard) > 0 {}
    }

    fn active_asio_driver_name(&self) -> Option<String> {
        let meta = self.shared.meta.lock().ok()?;
        if self.input_stream.is_some() && meta.is_asio && !meta.driver_name.is_empty() {
            return Some(meta.driver_name.clone());
        }
        if self.output_stream.is_some()
            && meta.output_is_asio
            && !meta.output_driver_name.is_empty()
        {
            return Some(meta.output_driver_name.clone());
        }
        None
    }

    fn handle_command(&mut self, cmd: EngineCommand) {
        match cmd {
            EngineCommand::ListInputs(tx) => {
                let active_asio = self.active_asio_driver_name();
                let res = if active_asio.is_none() {
                    enumerate_all_inputs()
                } else {
                    let active_meta = self.shared.meta.lock().ok().map(|m| m.clone());
                    enumerate_all_inputs_internal(active_asio.as_deref(), active_meta.as_ref())
                };
                let _ = tx.send(Ok(res));
            }
            EngineCommand::ListOutputs(tx) => {
                let active_asio = self.active_asio_driver_name();
                let res = if active_asio.is_none() {
                    enumerate_all_outputs()
                } else {
                    let active_meta = self.shared.meta.lock().ok().map(|m| m.clone());
                    enumerate_all_outputs_internal(active_asio.as_deref(), active_meta.as_ref())
                };
                let _ = tx.send(Ok(res));
            }
            EngineCommand::ConfigurePlaybackOutput(params, tx) => {
                let res = match catch_unwind(AssertUnwindSafe(|| {
                    self.handle_configure_playback_output(params)
                })) {
                    Ok(inner) => inner,
                    Err(_) => {
                        self.playback_enabled = false;
                        self.shared.playback_active.store(false, Ordering::Release);
                        Err("Audio driver panicked while configuring playback output".to_string())
                    }
                };
                if let Err(ref err) = res {
                    self.shared
                        .record_error("configure_playback_output", err.clone());
                }
                let _ = tx.send(res);
            }
            EngineCommand::StartMonitor(params, tx) => {
                let res = match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                    self.handle_start_monitor(params)
                })) {
                    Ok(inner) => inner,
                    Err(_) => {
                        self.track_monitor_active = false;
                        self.test_monitor_active = false;
                        self.track_fx_monitor_tap = false;
                        self.shared.output_enabled.store(false, Ordering::Release);
                        self.disable_and_reset_fx_monitor_tap();
                        Err("Audio driver panicked while starting monitor".to_string())
                    }
                };
                if let Err(ref err) = res {
                    self.shared.record_error("start_monitor", err.clone());
                }
                let _ = tx.send(res);
            }
            EngineCommand::StopMonitor(scope, tx) => {
                let _ = tx.send(Ok(self.handle_stop_monitor(scope)));
            }
            EngineCommand::StartRecording(params, tx) => {
                let res = match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                    self.handle_start_recording(params)
                })) {
                    Ok(inner) => inner,
                    Err(_) => {
                        self.track_monitor_active = false;
                        self.test_monitor_active = false;
                        self.track_fx_monitor_tap = false;
                        self.shared.output_enabled.store(false, Ordering::Release);
                        self.disable_and_reset_fx_monitor_tap();
                        Err("Audio driver panicked while starting recording".to_string())
                    }
                };
                if let Err(ref err) = res {
                    self.shared.record_error("start_recording", err.clone());
                }
                let _ = tx.send(res);
            }
            EngineCommand::StopRecording(tx) => {
                let _ = tx.send(self.handle_stop_recording());
            }
            EngineCommand::AbortRecording(tx) => {
                let _ = tx.send(Ok(self.handle_abort_recording()));
            }
            EngineCommand::Diagnose(tx) => {
                let _ = tx.send(Ok(self.handle_diagnose()));
            }
            EngineCommand::Shutdown(tx) => {
                self.shutdown();
                let _ = tx.send(());
            }
        }
    }

    fn handle_diagnose(&self) -> AudioDiagnosticsResponse {
        let meta = self
            .shared
            .meta
            .lock()
            .map(|m| m.clone())
            .unwrap_or_default();
        let active_asio = self.active_asio_driver_name();
        let devices = collect_diagnostics_devices(active_asio.as_deref(), Some(&meta));
        let playback_sr = self.shared.playback_sample_rate.load(Ordering::Relaxed);
        let playback_active =
            self.shared.playback_active.load(Ordering::Acquire) && self.output_stream.is_some();
        let playback_resampling = meta
            .output_sample_rate
            .map(|osr| osr != playback_sr)
            .unwrap_or(false);
        AudioDiagnosticsResponse {
            generated_at_ms: now_unix_ms(),
            asio_compiled: cfg!(feature = "asio"),
            com_note: "All cpal ASIO/WASAPI operations run on dedicated studiofork-audio-ctrl thread; cpal WASAPI tolerates RPC_E_CHANGED_MODE via STA/MTA marshaling.".to_string(),
            active_stream: ActiveStreamDiagnostics {
                active: self.input_stream.is_some() && meta.active,
                label: meta.label,
                device_id: meta.device_id,
                driver_type: meta.driver_type,
                driver_name: meta.driver_name,
                is_asio: meta.is_asio,
                input_channels: meta.channel_count,
                input_sample_rate: meta.sample_rate,
                input_sample_format: meta.sample_format,
                input_buffer_size_frames: meta.buffer_size_frames,
                output_active: self.output_stream.is_some() && meta.output_active,
                output_sample_rate: meta.output_sample_rate,
                output_sample_format: meta.output_sample_format,
                resampling_active: meta.resampling_active,
                output_warning: meta.output_warning.clone(),
                is_recording: self.is_recording,
                track_monitor_active: self.track_monitor_active,
                test_monitor_active: self.test_monitor_active,
                fx_monitor_tap_active: self.shared.fx_monitor_tap_enabled.load(Ordering::Acquire),
                fx_monitor_pushed_frames: self
                    .shared
                    .fx_monitor_pushed_frames
                    .load(Ordering::Relaxed),
                fx_monitor_pulled_frames: self
                    .shared
                    .fx_monitor_pulled_frames
                    .load(Ordering::Relaxed),
                fx_monitor_pull_calls: self.shared.fx_monitor_pull_calls.load(Ordering::Relaxed),
                fx_monitor_last_peak: f32::from_bits(
                    self.shared.fx_monitor_last_peak.swap(0, Ordering::AcqRel),
                ),
                monitor_output_gain: f32::from_bits(
                    self.shared.monitor_output_gain_bits.load(Ordering::Relaxed),
                ),
            },
            playback_bridge: PlaybackBridgeDiagnostics {
                active: playback_active,
                sample_rate: playback_sr,
                output_device_id: meta.output_device_id,
                output_label: meta.output_label,
                output_sample_rate: meta.output_sample_rate,
                output_channels: meta.output_channels,
                underruns: self.shared.playback_underruns.load(Ordering::Relaxed),
                overruns: self.shared.playback_overruns.load(Ordering::Relaxed),
                pushed_frames: self.shared.playback_pushed_frames.load(Ordering::Relaxed),
                resampling_active: playback_resampling,
                output_warning: meta.output_warning,
            },
            devices,
            recent_errors: self.shared.snapshot_errors(),
        }
    }

    fn snapshot_playback_output_info(&self) -> ConfigurePlaybackOutputResponse {
        let meta = self
            .shared
            .meta
            .lock()
            .map(|m| m.clone())
            .unwrap_or_default();
        let playback_sr = self.shared.playback_sample_rate.load(Ordering::Relaxed);
        let output_sr = meta.output_sample_rate.unwrap_or(playback_sr);
        let active =
            self.shared.playback_active.load(Ordering::Acquire) && self.output_stream.is_some();
        ConfigurePlaybackOutputResponse {
            active,
            output_device_id: meta.output_device_id,
            output_label: meta.output_label,
            driver_type: meta.output_driver_type,
            is_asio: meta.output_is_asio,
            sample_rate: output_sr,
            channels: meta.output_channels.max(1),
            playback_sample_rate: playback_sr,
            resampling_active: active && output_sr != playback_sr,
            fell_back_to_default: meta.output_fell_back_to_default,
            output_warning: meta.output_warning,
        }
    }

    fn handle_configure_playback_output(
        &mut self,
        params: ConfigurePlaybackOutputParams,
    ) -> Result<ConfigurePlaybackOutputResponse, String> {
        if let Some(sr) = params.playback_sample_rate {
            if sr >= 8000 && sr <= 384000 {
                self.shared.playback_sample_rate.store(sr, Ordering::Release);
            }
        }
        let buffer_changed = if let Some(raw_buf) = params.preferred_buffer_size {
            let sanitized = sanitize_preferred_buffer_size(Some(raw_buf));
            let changed = sanitized != self.playback_buffer_size;
            self.playback_buffer_size = sanitized;
            changed
        } else {
            false
        };
        let explicit_device_passed = params.output_device_id.is_some();
        if let Some(raw_id) = params.output_device_id {
            self.preferred_output_device_id = raw_id.trim().to_string();
        }

        let want_enabled = params.enabled.unwrap_or(true);
        if !want_enabled {
            self.playback_enabled = false;
            self.shared.playback_active.store(false, Ordering::Release);
            if !self.is_any_active() {
                self.teardown_streams();
                self.shared.clear_peaks();
            }
            return Ok(self.snapshot_playback_output_info());
        }

        let prev_playback_enabled = self.playback_enabled;
        let prev_playback_active = self.shared.playback_active.load(Ordering::Acquire);
        self.playback_enabled = true;
        self.shared.playback_active.store(true, Ordering::Release);

        let cur_meta = self
            .shared
            .meta
            .lock()
            .map(|m| m.clone())
            .unwrap_or_default();
        let input_open = self.input_stream.is_some();
        let output_open = self.output_stream.is_some();

        // Check if existing output stream already matches the requested target (zero-glitch hot update)
        if output_open && !buffer_changed {
            let target_matches = if self.preferred_output_device_id.is_empty() {
                if input_open && cur_meta.is_asio {
                    cur_meta.output_is_asio && cur_meta.output_device_id == cur_meta.device_id
                } else {
                    !cur_meta.output_is_asio && !cur_meta.output_device_id.is_empty()
                }
            } else {
                cur_meta.output_device_id == self.preferred_output_device_id
            };
            if target_matches {
                return Ok(self.snapshot_playback_output_info());
            }
            // If caller didn't pass output_device_id explicitly and an output stream is already open
            // (e.g. ASIO full-duplex), keep it running without rebuilding.
            if !explicit_device_passed {
                return Ok(self.snapshot_playback_output_info());
            }
        }

        let open_res: Result<ConfigurePlaybackOutputResponse, String> = (|| {
            // Handle transitions when an ASIO input stream is currently active
            if input_open && cur_meta.is_asio {
                if self.is_recording && cur_meta.output_is_asio && self.output_stream.is_some() {
                    let mut info = self.snapshot_playback_output_info();
                    info.output_warning = Some(
                        "録音中のため出力設定の変更を保留し、現在の ASIO 出力を維持しています"
                            .to_string(),
                    );
                    return Ok(info);
                }
                let wants_same_asio = self.preferred_output_device_id.is_empty()
                    || self.preferred_output_device_id == cur_meta.device_id;
                if wants_same_asio {
                    if !self.is_recording {
                        // Preserve active_request_device_id (e.g. "") instead of overwriting with resolved device_id
                        let req_id = self.active_request_device_id.clone();
                        let buf = self.active_buffer_size;
                        let mon_out = self.should_output_monitor();
                        self.configure_and_start_streams(&req_id, buf, mon_out)?;
                        return Ok(self.snapshot_playback_output_info());
                    }
                    // Never interrupt an active recording: open standalone WASAPI default output with warning
                    let warn =
                        "録音中のため ASIO 出力への切替を保留し、WASAPI 既定出力で再生しています"
                            .to_string();
                    self.open_standalone_output_stream_internal(
                        "",
                        self.playback_buffer_size,
                        Some(warn),
                    )?;
                    return Ok(self.snapshot_playback_output_info());
                }

                if cur_meta.output_is_asio && !self.is_recording {
                    // Switching away from ASIO full-duplex to an independent output (e.g. WASAPI):
                    // rebuild ASIO input-only + target output cleanly while preserving active_request_device_id.
                    let req_id = self.active_request_device_id.clone();
                    let buf = self.active_buffer_size;
                    let mon_out = self.should_output_monitor();
                    self.configure_and_start_streams(&req_id, buf, mon_out)?;
                    return Ok(self.snapshot_playback_output_info());
                }

                // ASIO input is running without ASIO output (or recording): open independent output directly
                if self.preferred_output_device_id.starts_with("asio:") {
                    let warn = format!(
                        "ASIO ドライバは同時に1つしか開けないため（入力で {} が稼働中）、WASAPI 既定出力へ自動フォールバックしました",
                        cur_meta.driver_name
                    );
                    self.open_standalone_output_stream_internal(
                        "",
                        self.playback_buffer_size,
                        Some(warn),
                    )?;
                    return Ok(self.snapshot_playback_output_info());
                }

                let target = self.preferred_output_device_id.clone();
                self.open_standalone_output_stream_internal(
                    &target,
                    self.playback_buffer_size,
                    None,
                )?;
                return Ok(self.snapshot_playback_output_info());
            }

            // Playback-only mode or WASAPI input active: open/switch independent output stream
            let target = self.preferred_output_device_id.clone();
            self.open_standalone_output_stream_internal(&target, self.playback_buffer_size, None)?;
            Ok(self.snapshot_playback_output_info())
        })();

        if open_res.is_err() {
            self.playback_enabled = prev_playback_enabled;
            self.shared.playback_active.store(
                prev_playback_active && self.output_stream.is_some(),
                Ordering::Release,
            );
        }
        open_res
    }

    fn handle_start_monitor(
        &mut self,
        params: StartMonitorParams,
    ) -> Result<MonitorInfoResponse, String> {
        let prev_track = self.track_monitor_active;
        let prev_test = self.test_monitor_active;
        let prev_track_out = self.track_output_enabled;
        let prev_track_fx_tap = self.track_fx_monitor_tap;
        let prev_fx_tap_enabled = self.shared.fx_monitor_tap_enabled.load(Ordering::Acquire);

        if params.scope == "test" {
            self.test_monitor_active = true;
        } else {
            self.track_monitor_active = true;
            if params.fx_monitor_tap == Some(true) {
                // Enforce mutual exclusion: FX monitor mode never mixes direct Rust monitor audio
                self.track_output_enabled = false;
                self.track_fx_monitor_tap = true;
            } else {
                self.track_output_enabled = params.output_enabled;
                self.track_fx_monitor_tap = false;
            }
        }

        if let Some(gain_db) = params.input_gain_db {
            self.current_input_gain_linear = input_gain_db_to_linear(gain_db);
        }
        if let Some(mon_gain) = params.monitor_output_gain {
            self.current_monitor_output_gain = sanitize_monitor_output_gain(Some(mon_gain));
        }

        let effective_output = self.should_output_monitor();
        let effective_fx_tap = self.should_tap_fx_monitor();
        self.shared
            .channel_mode
            .store(params.channel_mode as u8, Ordering::Relaxed);
        self.shared
            .input_gain_linear_bits
            .store(self.current_input_gain_linear.to_bits(), Ordering::Relaxed);
        self.shared
            .monitor_output_gain_bits
            .store(self.current_monitor_output_gain.to_bits(), Ordering::Relaxed);
        self.shared
            .output_enabled
            .store(effective_output, Ordering::Release);
        if !effective_fx_tap {
            self.disable_and_reset_fx_monitor_tap();
        } else if !prev_fx_tap_enabled {
            self.disable_and_reset_fx_monitor_tap();
            self.shared
                .fx_monitor_tap_enabled
                .store(true, Ordering::Release);
        }

        let need_any_output = effective_output || self.playback_enabled;
        let same_stream = self.input_stream.is_some()
            && self.active_request_device_id == params.input_device_id
            && self.active_buffer_size == params.preferred_buffer_size
            && (!need_any_output || self.output_stream.is_some());

        if same_stream {
            let actual_out = effective_output && self.output_stream.is_some();
            self.shared.output_enabled.store(actual_out, Ordering::Release);
            let prev_fell_back = self
                .shared
                .meta
                .lock()
                .map(|m| m.fell_back_to_default)
                .unwrap_or(false);
            return Ok(self.snapshot_monitor_info(prev_fell_back, actual_out));
        }

        match self.configure_and_start_streams(
            &params.input_device_id,
            params.preferred_buffer_size,
            effective_output,
        ) {
            Ok(fell_back) => Ok(self.snapshot_monitor_info(fell_back, effective_output)),
            Err(err) => {
                if self.input_stream.is_none() {
                    self.track_monitor_active = false;
                    self.test_monitor_active = false;
                    self.track_output_enabled = prev_track_out;
                    self.track_fx_monitor_tap = prev_track_fx_tap;
                    self.shared.output_enabled.store(false, Ordering::Release);
                    self.disable_and_reset_fx_monitor_tap();
                } else {
                    self.track_monitor_active = prev_track;
                    self.test_monitor_active = prev_test;
                    self.track_output_enabled = prev_track_out;
                    self.track_fx_monitor_tap = prev_track_fx_tap;
                    let keep_output = self.should_output_monitor() && self.output_stream.is_some();
                    self.shared
                        .output_enabled
                        .store(keep_output, Ordering::Release);
                    self.disable_and_reset_fx_monitor_tap();
                    if self.should_tap_fx_monitor() {
                        self.shared
                            .fx_monitor_tap_enabled
                            .store(true, Ordering::Release);
                    }
                    if !self.is_any_active() {
                        self.teardown_streams();
                    }
                }
                Err(err)
            }
        }
    }

    fn handle_stop_monitor(&mut self, scope: Option<String>) -> StopMonitorResponse {
        let stopped_track = match scope.as_deref() {
            Some("test") => {
                self.test_monitor_active = false;
                false
            }
            Some("track") => {
                self.track_monitor_active = false;
                self.track_fx_monitor_tap = false;
                true
            }
            _ => {
                self.track_monitor_active = false;
                self.test_monitor_active = false;
                self.track_fx_monitor_tap = false;
                true
            }
        };

        let effective_output = self.should_output_monitor();
        let effective_fx_tap = self.should_tap_fx_monitor();
        self.shared
            .output_enabled
            .store(effective_output, Ordering::Release);
        if stopped_track || !effective_fx_tap {
            self.disable_and_reset_fx_monitor_tap();
        } else {
            self.disable_and_reset_fx_monitor_tap();
            self.shared
                .fx_monitor_tap_enabled
                .store(true, Ordering::Release);
        }

        if !self.is_any_active() {
            self.stop_input_and_reconcile_output();
        } else if (effective_output || self.playback_enabled)
            && self.output_stream.is_none()
            && !self.is_recording
        {
            let active_device_id = self
                .shared
                .meta
                .lock()
                .ok()
                .map(|m| m.device_id.clone())
                .filter(|s| !s.is_empty());
            let device_id = active_device_id.unwrap_or_else(|| self.active_request_device_id.clone());
            let buffer_size = self.active_buffer_size;
            if let Err(err) =
                self.configure_and_start_streams(&device_id, buffer_size, effective_output)
            {
                self.shared
                    .record_error("restore_monitor_output", err.clone());
                eprintln!("[studiofork-audio] failed to restore track monitor output stream: {err}");
                self.track_monitor_active = false;
                self.track_fx_monitor_tap = false;
                self.shared.output_enabled.store(false, Ordering::Release);
                self.disable_and_reset_fx_monitor_tap();
            }
        }

        StopMonitorResponse { stopped: true }
    }

    fn handle_start_recording(
        &mut self,
        params: StartRecordingParams,
    ) -> Result<RecordingStartResponse, String> {
        self.stop_drain_thread_discard();

        if let Some(gain_db) = params.input_gain_db {
            self.current_input_gain_linear = input_gain_db_to_linear(gain_db);
        }
        self.shared
            .channel_mode
            .store(params.channel_mode as u8, Ordering::Relaxed);
        self.shared
            .input_gain_linear_bits
            .store(self.current_input_gain_linear.to_bits(), Ordering::Relaxed);

        let effective_output = self.should_output_monitor();
        self.shared
            .output_enabled
            .store(effective_output, Ordering::Release);

        let need_any_output = effective_output || self.playback_enabled;
        let same_stream = self.input_stream.is_some()
            && self.active_request_device_id == params.input_device_id
            && self.active_buffer_size == params.preferred_buffer_size
            && (!need_any_output || self.output_stream.is_some());

        let fell_back = if same_stream {
            let actual_out = effective_output && self.output_stream.is_some();
            self.shared.output_enabled.store(actual_out, Ordering::Release);
            self.shared
                .meta
                .lock()
                .map(|m| m.fell_back_to_default)
                .unwrap_or(false)
        } else {
            match self.configure_and_start_streams(
                &params.input_device_id,
                params.preferred_buffer_size,
                effective_output,
            ) {
                Ok(fb) => fb,
                Err(err) => {
                    if self.input_stream.is_none() {
                        self.track_monitor_active = false;
                        self.test_monitor_active = false;
                        self.track_fx_monitor_tap = false;
                        self.shared.output_enabled.store(false, Ordering::Release);
                        self.disable_and_reset_fx_monitor_tap();
                    }
                    return Err(err);
                }
            }
        };

        let sample_rate = self
            .shared
            .meta
            .lock()
            .map(|m| m.sample_rate)
            .unwrap_or(48000)
            .max(1);

        // Drain any stale samples before activating recording
        let mut discard = [0.0f32; 512];
        while self.shared.record_ring.pop_slice(&mut discard) > 0 {}

        self.shared
            .recording_limit_reached
            .store(false, Ordering::Release);
        self.shared.recording_active.store(true, Ordering::Release);
        self.is_recording = true;

        let stop_flag = Arc::new(AtomicBool::new(false));
        let drain_stop = Arc::clone(&stop_flag);
        let drain_shared = Arc::clone(&self.shared);
        let max_samples = (sample_rate as usize).saturating_mul(MAX_RECORDING_DURATION_SEC);

        let join_handle = thread::Builder::new()
            .name("studiofork-rec-drain".to_string())
            .spawn(move || {
                let mut pcm = Vec::<i16>::with_capacity(sample_rate as usize * 10);
                let mut chunk = [0.0f32; 1024];

                loop {
                    let mut drained_any = false;
                    loop {
                        let n = drain_shared.record_ring.pop_slice(&mut chunk);
                        if n == 0 {
                            break;
                        }
                        drained_any = true;
                        let remaining = max_samples.saturating_sub(pcm.len());
                        let take = n.min(remaining);
                        for &s in &chunk[..take] {
                            pcm.push(f32_to_pcm_i16(s));
                        }
                        if pcm.len() >= max_samples {
                            drain_shared
                                .recording_limit_reached
                                .store(true, Ordering::Release);
                            drain_shared
                                .recording_active
                                .store(false, Ordering::Release);
                            return pcm;
                        }
                    }

                    if drain_stop.load(Ordering::Acquire) {
                        break;
                    }
                    if !drained_any {
                        thread::sleep(Duration::from_millis(2));
                    }
                }
                pcm
            })
            .map_err(|e| format!("Failed to spawn recording drain thread: {e}"))?;

        self.drain_handle = Some(RecordingDrainHandle {
            stop_flag,
            join_handle,
            sample_rate,
        });

        let info = self.snapshot_monitor_info(fell_back, effective_output);
        Ok(RecordingStartResponse {
            label: info.label,
            device_id: info.device_id,
            channel_count: info.channel_count,
            sample_rate: info.sample_rate,
            fell_back_to_default: info.fell_back_to_default,
            driver_type: info.driver_type,
            driver_name: info.driver_name,
            buffer_size_frames: info.buffer_size_frames,
            estimated_round_trip_ms: info.estimated_round_trip_ms,
            is_asio: info.is_asio,
            output_warning: info.output_warning,
        })
    }

    fn handle_stop_recording(&mut self) -> Result<RecordingStopResponse, String> {
        self.shared.recording_active.store(false, Ordering::Release);
        self.is_recording = false;

        let (pcm_samples, sample_rate) = if let Some(handle) = self.drain_handle.take() {
            handle.stop_flag.store(true, Ordering::Release);
            let samples = handle.join_handle.join().unwrap_or_default();
            (samples, handle.sample_rate)
        } else {
            (Vec::new(), 48000)
        };

        let limit_reached = self
            .shared
            .recording_limit_reached
            .swap(false, Ordering::AcqRel);

        if !self.is_any_active() {
            self.stop_input_and_reconcile_output();
        }

        let sample_count = pcm_samples.len();
        let data_byte_length = sample_count * 2;
        let header = make_wav_header(data_byte_length, sample_rate);
        let mut wav_bytes = Vec::with_capacity(44 + data_byte_length);
        wav_bytes.extend_from_slice(&header);
        for sample in pcm_samples {
            wav_bytes.extend_from_slice(&sample.to_le_bytes());
        }

        Ok(RecordingStopResponse {
            wav_base64: BASE64_STANDARD.encode(&wav_bytes),
            sample_rate,
            sample_count,
            limit_reached,
        })
    }

    fn handle_abort_recording(&mut self) -> AbortRecordingResponse {
        self.stop_drain_thread_discard();
        self.shared
            .recording_limit_reached
            .store(false, Ordering::Release);
        if !self.is_any_active() {
            self.stop_input_and_reconcile_output();
        }
        AbortRecordingResponse { aborted: true }
    }

    fn stop_input_and_reconcile_output(&mut self) {
        self.shared.output_enabled.store(false, Ordering::Release);
        self.shared.recording_active.store(false, Ordering::Release);
        self.shared.clear_peaks();

        if !self.playback_enabled {
            self.teardown_streams();
            return;
        }

        let was_asio_duplex = self
            .shared
            .meta
            .lock()
            .map(|m| m.is_asio && m.output_is_asio)
            .unwrap_or(false);

        if was_asio_duplex {
            // Release full-duplex ASIO streams cleanly, then immediately reopen standalone output
            // so DAW playback stays live without holding the mic/ASIO input open.
            self.teardown_streams();
            self.shared.playback_active.store(true, Ordering::Release);
            let target = self.preferred_output_device_id.clone();
            if let Err(err) =
                self.open_standalone_output_stream_internal(&target, self.playback_buffer_size, None)
            {
                self.shared
                    .record_error("reopen_playback_after_asio_input_stop", err);
            }
            return;
        }

        // Independent output stream (e.g. WASAPI): tear down input only so DAW playback has 0ms glitch.
        self.teardown_input_only();
        if self.output_stream.is_none() {
            let target = self.preferred_output_device_id.clone();
            if let Err(err) =
                self.open_standalone_output_stream_internal(&target, self.playback_buffer_size, None)
            {
                self.shared
                    .record_error("open_playback_after_input_stop", err);
            }
        }
    }

    fn teardown_input_only(&mut self) {
        self.shared.output_enabled.store(false, Ordering::Release);
        self.shared
            .fx_monitor_tap_enabled
            .store(false, Ordering::Release);
        self.shared.recording_active.store(false, Ordering::Release);
        if let Some(inp) = self.input_stream.take() {
            let _ = inp.pause();
            drop(inp);
        }
        // Never call monitor_ring.reset() here because output_stream may still be consuming it;
        // signal the output callback to discard any queued stale frames on the consumer side.
        self.shared.monitor_drain_gen.fetch_add(1, Ordering::Release);
        self.disable_and_reset_fx_monitor_tap();
        self.active_request_device_id.clear();
        if let Ok(mut meta) = self.shared.meta.lock() {
            meta.active = false;
            meta.label.clear();
            meta.device_id.clear();
            meta.channel_count = 1;
            meta.sample_format.clear();
            meta.driver_type = "wasapi".to_string();
            meta.driver_name.clear();
            meta.is_asio = false;
            meta.fell_back_to_default = false;
        }
    }

    fn teardown_output_only(&mut self) {
        self.shared.output_enabled.store(false, Ordering::Release);
        if let Some(out) = self.output_stream.take() {
            let _ = out.pause();
            drop(out);
        }
        if !self.playback_enabled {
            let _guard = self
                .shared
                .playback_push_lock
                .lock()
                .unwrap_or_else(|e| e.into_inner());
            self.shared.playback_ring.reset();
        }
        if let Ok(mut meta) = self.shared.meta.lock() {
            meta.output_active = false;
            meta.output_device_id.clear();
            meta.output_label.clear();
            meta.output_driver_type = "wasapi".to_string();
            meta.output_driver_name.clear();
            meta.output_is_asio = false;
            meta.output_channels = 2;
            meta.output_sample_rate = None;
            meta.output_sample_format = None;
            meta.output_fell_back_to_default = false;
            meta.resampling_active = false;
        }
    }

    fn stop_drain_thread_discard(&mut self) {
        self.shared.recording_active.store(false, Ordering::Release);
        self.is_recording = false;
        if let Some(handle) = self.drain_handle.take() {
            handle.stop_flag.store(true, Ordering::Release);
            let _ = handle.join_handle.join();
        }
    }

    fn teardown_streams(&mut self) {
        self.shared.output_enabled.store(false, Ordering::Release);
        self.shared
            .fx_monitor_tap_enabled
            .store(false, Ordering::Release);
        self.shared.recording_active.store(false, Ordering::Release);
        // Pause and drop output before input so ASIO callbacks detach in a clean deterministic order.
        if let Some(out) = self.output_stream.take() {
            let _ = out.pause();
            drop(out);
        }
        if let Some(inp) = self.input_stream.take() {
            let _ = inp.pause();
            drop(inp);
        }
        self.shared.monitor_ring.reset();
        self.disable_and_reset_fx_monitor_tap();
        if !self.playback_enabled {
            let _guard = self
                .shared
                .playback_push_lock
                .lock()
                .unwrap_or_else(|e| e.into_inner());
            self.shared.playback_ring.reset();
        }
        self.active_request_device_id.clear();
        if let Ok(mut meta) = self.shared.meta.lock() {
            *meta = ActiveStreamMeta::default();
        }
    }

    fn shutdown(&mut self) {
        self.stop_drain_thread_discard();
        self.track_monitor_active = false;
        self.test_monitor_active = false;
        self.track_fx_monitor_tap = false;
        self.playback_enabled = false;
        self.shared.playback_active.store(false, Ordering::Release);
        self.teardown_streams();
    }

    fn snapshot_monitor_info(
        &self,
        fell_back_to_default: bool,
        output_enabled: bool,
    ) -> MonitorInfoResponse {
        let meta = self
            .shared
            .meta
            .lock()
            .map(|m| m.clone())
            .unwrap_or_default();

        let estimated_rt =
            compute_estimated_round_trip_ms(meta.buffer_size_frames, meta.sample_rate);
        MonitorInfoResponse {
            label: meta.label,
            device_id: meta.device_id,
            channel_count: meta.channel_count,
            sample_rate: meta.sample_rate,
            fell_back_to_default,
            output_enabled: output_enabled && meta.output_active,
            fx_monitor_tap: self.shared.fx_monitor_tap_enabled.load(Ordering::Acquire),
            driver_type: meta.driver_type,
            driver_name: meta.driver_name,
            buffer_size_frames: meta.buffer_size_frames,
            estimated_round_trip_ms: estimated_rt,
            is_asio: meta.is_asio,
            output_warning: meta.output_warning,
        }
    }

    fn open_standalone_output_stream_internal(
        &mut self,
        requested_output_id: &str,
        preferred_buffer_size: u32,
        initial_warning: Option<String>,
    ) -> Result<(), String> {
        self.teardown_output_only();

        let playback_sr = self
            .shared
            .playback_sample_rate
            .load(Ordering::Relaxed)
            .max(8000);
        let mon_sr = self
            .shared
            .monitor_input_sample_rate
            .load(Ordering::Relaxed)
            .max(8000);
        let preferred_sr = if self.input_stream.is_some() {
            mon_sr
        } else {
            playback_sr
        };

        let resolved = resolve_output_device(requested_output_id)?;
        let resolved_is_asio = resolved.is_asio;
        let resolved_label = resolved.label.clone();
        let resolved_was_default_fallback = resolved.fell_back_to_default;
        let mut warning = initial_warning;
        if resolved_was_default_fallback && warning.is_none() && !requested_output_id.trim().is_empty()
        {
            warning = Some(format!(
                "指定された出力デバイス（{}）が見つからないため WASAPI 既定出力にフォールバックしました",
                requested_output_id.trim()
            ));
        }

        let buf_pref = if resolved_is_asio {
            Some(preferred_buffer_size)
        } else {
            None
        };

        let open_attempt = build_output_stream_staged(
            &resolved.device,
            preferred_sr,
            buf_pref,
            resolved_is_asio,
            Arc::clone(&self.shared),
        )
        .and_then(|built| match built.stream.play() {
            Ok(()) => Ok(built),
            Err(e) => Err(format!("出力ストリームの開始に失敗しました: {e}")),
        });

        let (final_dev, built_out, fell_back) = match open_attempt {
            Ok(built) => (resolved, built, resolved_was_default_fallback),
            Err(err) => {
                self.shared
                    .record_error("playback_output_open", format!("{resolved_label}: {err}"));
                let is_already_wasapi_default =
                    !resolved_is_asio && requested_output_id.trim().is_empty();
                if is_already_wasapi_default {
                    return Err(err);
                }
                let fb_dev = resolve_wasapi_default_output(true)?;
                let fb_built = build_output_stream_staged(
                    &fb_dev.device,
                    preferred_sr,
                    None,
                    false,
                    Arc::clone(&self.shared),
                )?;
                fb_built
                    .stream
                    .play()
                    .map_err(|e| format!("WASAPI 既定出力の開始にも失敗しました: {e}"))?;
                let fb_warn = format!(
                    "出力デバイス（{resolved_label}）を開始できなかったため WASAPI 既定出力にフォールバックしました: {err}"
                );
                warning = Some(fb_warn);
                (fb_dev, fb_built, true)
            }
        };

        let actual_out_sr = built_out.sample_rate;
        let resampling = actual_out_sr != playback_sr
            || (self.input_stream.is_some() && actual_out_sr != mon_sr);

        if let Ok(mut meta) = self.shared.meta.lock() {
            meta.output_active = true;
            meta.output_device_id = final_dev.device_id;
            meta.output_label = final_dev.label;
            meta.output_driver_type = final_dev.driver_type;
            meta.output_driver_name = final_dev.driver_name;
            meta.output_is_asio = final_dev.is_asio;
            meta.output_channels = built_out.channels;
            meta.output_sample_rate = Some(actual_out_sr);
            meta.output_sample_format = Some(built_out.sample_format.to_string());
            meta.output_fell_back_to_default = fell_back;
            meta.resampling_active = resampling;
            meta.output_warning = warning;
        }

        self.output_stream = Some(built_out.stream);
        self.shared
            .output_enabled
            .store(self.should_output_monitor(), Ordering::Release);
        Ok(())
    }

    fn configure_and_start_streams(
        &mut self,
        requested_device_id: &str,
        preferred_buffer_size: u32,
        need_output: bool,
    ) -> Result<bool, String> {
        let need_any_output = need_output || self.playback_enabled;
        let can_keep_existing_wasapi_output = if self.output_stream.is_some() && need_any_output {
            let meta = self
                .shared
                .meta
                .lock()
                .map(|m| m.clone())
                .unwrap_or_default();
            if meta.output_is_asio || meta.output_device_id.is_empty() {
                false
            } else if self.preferred_output_device_id.starts_with("wasapi:") {
                meta.output_device_id == self.preferred_output_device_id
            } else if self.preferred_output_device_id.is_empty() {
                // Only keep WASAPI output if the upcoming input is explicitly WASAPI
                requested_device_id.trim().starts_with("wasapi:")
            } else {
                false
            }
        } else {
            false
        };

        if can_keep_existing_wasapi_output {
            self.teardown_input_only();
        } else {
            self.teardown_streams();
        }
        self.shared.clear_peaks();

        let result: Result<bool, String> = (|| {
            let resolved = resolve_input_device(requested_device_id)?;
            let resolved_is_asio = resolved.is_asio;
            let resolved_label = resolved.label.clone();
            match self.open_resolved_streams(
                resolved,
                requested_device_id,
                preferred_buffer_size,
                need_output,
                None,
            ) {
                Ok(fell_back) => Ok(fell_back),
                Err(err) if resolved_is_asio => {
                    self.shared.record_error(
                        "asio_fallback",
                        format!("{resolved_label}: {err}"),
                    );
                    eprintln!("[studiofork-audio] ASIO open failed ({resolved_label}): {err}; falling back to WASAPI default");
                    let fallback = resolve_wasapi_default_input(true)?;
                    let warn = format!(
                        "ASIO デバイス（{resolved_label}）を開始できなかったため WASAPI 既定入力に切り替えました: {err}"
                    );
                    self.open_resolved_streams(
                        fallback,
                        requested_device_id,
                        preferred_buffer_size,
                        need_output,
                        Some(warn),
                    )
                }
                Err(err) => Err(err),
            }
        })();
        if result.is_err() && self.playback_enabled && self.output_stream.is_none() {
            let target = self.preferred_output_device_id.clone();
            let _ = self.open_standalone_output_stream_internal(&target, self.playback_buffer_size, None);
        }
        result
    }

    fn open_resolved_streams(
        &mut self,
        resolved: ResolvedInputDevice,
        requested_device_id: &str,
        preferred_buffer_size: u32,
        need_monitor_output: bool,
        initial_warning: Option<String>,
    ) -> Result<bool, String> {
        let mut built_in = build_input_stream_staged(
            &resolved.device,
            preferred_buffer_size,
            Arc::clone(&self.shared),
        )?;
        self.shared
            .monitor_input_sample_rate
            .store(built_in.sample_rate, Ordering::Release);

        let need_any_output = need_monitor_output || self.playback_enabled;
        let mut output_stream: Option<Stream> = self.output_stream.take();
        let prev_meta = self
            .shared
            .meta
            .lock()
            .map(|m| m.clone())
            .unwrap_or_default();
        let mut output_device_id = if output_stream.is_some() {
            prev_meta.output_device_id.clone()
        } else {
            String::new()
        };
        let mut output_label = if output_stream.is_some() {
            prev_meta.output_label.clone()
        } else {
            String::new()
        };
        let mut output_driver_type = if output_stream.is_some() {
            prev_meta.output_driver_type.clone()
        } else {
            "wasapi".to_string()
        };
        let mut output_driver_name = if output_stream.is_some() {
            prev_meta.output_driver_name.clone()
        } else {
            String::new()
        };
        let mut output_is_asio = output_stream.is_some() && prev_meta.output_is_asio;
        let mut output_channels = if output_stream.is_some() {
            prev_meta.output_channels
        } else {
            2
        };
        let mut output_sample_rate: Option<u32> = if output_stream.is_some() {
            prev_meta.output_sample_rate
        } else {
            None
        };
        let mut output_sample_format: Option<String> = if output_stream.is_some() {
            prev_meta.output_sample_format.clone()
        } else {
            None
        };
        let mut output_fell_back = output_stream.is_some() && prev_meta.output_fell_back_to_default;
        let mut resampling_active = output_sample_rate
            .map(|sr| sr != built_in.sample_rate)
            .unwrap_or(false);
        let mut output_warning: Option<String> = initial_warning;

        if need_any_output && output_stream.is_none() {
            let pref_out = self.preferred_output_device_id.trim().to_string();
            let wants_same_asio_duplex = resolved.is_asio
                && (pref_out.is_empty() || pref_out == resolved.device_id);

            if wants_same_asio_duplex {
                let out_buffer_pref = if built_in.applied_buffer_frames > 0 {
                    Some(built_in.applied_buffer_frames)
                } else {
                    None
                };
                match build_output_stream_staged(
                    &resolved.device,
                    built_in.sample_rate,
                    out_buffer_pref,
                    true,
                    Arc::clone(&self.shared),
                ) {
                    Ok(built_out) => match built_out.stream.play() {
                        Ok(()) => {
                            let actual_out_sr = built_out.sample_rate;
                            output_device_id = resolved.device_id.clone();
                            output_label = resolved.label.clone();
                            output_driver_type = "asio".to_string();
                            output_driver_name = resolved.driver_name.clone();
                            output_is_asio = true;
                            output_channels = built_out.channels;
                            output_sample_rate = Some(actual_out_sr);
                            output_sample_format = Some(built_out.sample_format.to_string());
                            resampling_active = actual_out_sr != built_in.sample_rate;
                            output_stream = Some(built_out.stream);
                        }
                        Err(err) => {
                            let msg = format!("ASIO 出力ストリームの開始に失敗しました: {err}");
                            self.shared.record_error("output_stream_play", msg.clone());
                            eprintln!("[studiofork-audio] {msg}");
                            output_warning = Some(msg);
                        }
                    },
                    Err(err) => {
                        let msg = format!("ASIO 出力ストリームの構築に失敗しました: {err}");
                        self.shared.record_error("output_stream_build", msg.clone());
                        eprintln!("[studiofork-audio] {msg}");
                        output_warning = Some(msg);

                        // cpal 0.16 ASIO `get_or_create_output_stream` takes `streams.input` before
                        // `prepare_output_stream`; if it fails, `streams.input` becomes `None`.
                        // Rebuild the standalone input stream so metering and recording keep working.
                        let _ = built_in.stream.pause();
                        drop(built_in.stream);
                        built_in = build_input_stream_staged(
                            &resolved.device,
                            preferred_buffer_size,
                            Arc::clone(&self.shared),
                        )?;
                    }
                }

                // If ASIO output failed, fall back output to WASAPI default so user still hears DAW & monitor
                if output_stream.is_none() {
                    if let Ok(fb_dev) = resolve_wasapi_default_output(true) {
                        if let Ok(fb_out) = build_output_stream_staged(
                            &fb_dev.device,
                            built_in.sample_rate,
                            None,
                            false,
                            Arc::clone(&self.shared),
                        ) {
                            if fb_out.stream.play().is_ok() {
                                let actual_out_sr = fb_out.sample_rate;
                                output_device_id = fb_dev.device_id;
                                output_label = fb_dev.label;
                                output_driver_type = fb_dev.driver_type;
                                output_driver_name = fb_dev.driver_name;
                                output_is_asio = false;
                                output_channels = fb_out.channels;
                                output_sample_rate = Some(actual_out_sr);
                                output_sample_format = Some(fb_out.sample_format.to_string());
                                output_fell_back = true;
                                resampling_active = actual_out_sr != built_in.sample_rate;
                                output_stream = Some(fb_out.stream);
                            }
                        }
                    }
                }
            } else {
                // Independent output routing: supports ASIO input + WASAPI output, WASAPI input + WASAPI/ASIO output
                let effective_req = if resolved.is_asio && pref_out.starts_with("asio:") {
                    output_warning = Some(format!(
                        "ASIO ドライバは同時に1つしか開けないため（入力で {} が稼働中）、WASAPI 既定出力へ自動フォールバックしました",
                        resolved.driver_name
                    ));
                    ""
                } else {
                    pref_out.as_str()
                };

                let out_res = resolve_output_device(effective_req);
                match out_res {
                    Ok(target_out) => {
                        let out_buf_pref = if target_out.is_asio {
                            Some(preferred_buffer_size)
                        } else if built_in.applied_buffer_frames > 0 {
                            Some(built_in.applied_buffer_frames)
                        } else {
                            Some(preferred_buffer_size)
                        };
                        let try_open = build_output_stream_staged(
                            &target_out.device,
                            built_in.sample_rate,
                            out_buf_pref,
                            target_out.is_asio,
                            Arc::clone(&self.shared),
                        )
                        .and_then(|b| match b.stream.play() {
                            Ok(()) => Ok(b),
                            Err(e) => Err(format!("出力ストリームの開始に失敗しました: {e}")),
                        });

                        match try_open {
                            Ok(built_out) => {
                                let actual_out_sr = built_out.sample_rate;
                                output_device_id = target_out.device_id;
                                output_label = target_out.label;
                                output_driver_type = target_out.driver_type;
                                output_driver_name = target_out.driver_name;
                                output_is_asio = target_out.is_asio;
                                output_channels = built_out.channels;
                                output_sample_rate = Some(actual_out_sr);
                                output_sample_format = Some(built_out.sample_format.to_string());
                                output_fell_back = target_out.fell_back_to_default;
                                resampling_active = actual_out_sr != built_in.sample_rate;
                                output_stream = Some(built_out.stream);
                                if resampling_active && output_warning.is_none() {
                                    let msg = format!(
                                        "入出力のサンプルレートが異なるためリサンプリングしてモニター再生しています (入力 {}Hz → 出力 {}Hz)",
                                        built_in.sample_rate, actual_out_sr
                                    );
                                    eprintln!("[studiofork-audio] {msg}");
                                    output_warning = Some(msg);
                                }
                            }
                            Err(err) => {
                                self.shared.record_error("output_stream_build", err.clone());
                                eprintln!("[studiofork-audio] {err}");
                                if !effective_req.is_empty() {
                                    if let Ok(fb_dev) = resolve_wasapi_default_output(true) {
                                        if let Ok(fb_out) = build_output_stream_staged(
                                            &fb_dev.device,
                                            built_in.sample_rate,
                                            None,
                                            false,
                                            Arc::clone(&self.shared),
                                        ) {
                                            if fb_out.stream.play().is_ok() {
                                                let actual_out_sr = fb_out.sample_rate;
                                                output_device_id = fb_dev.device_id;
                                                output_label = fb_dev.label;
                                                output_driver_type = fb_dev.driver_type;
                                                output_driver_name = fb_dev.driver_name;
                                                output_is_asio = false;
                                                output_channels = fb_out.channels;
                                                output_sample_rate = Some(actual_out_sr);
                                                output_sample_format =
                                                    Some(fb_out.sample_format.to_string());
                                                output_fell_back = true;
                                                resampling_active =
                                                    actual_out_sr != built_in.sample_rate;
                                                output_stream = Some(fb_out.stream);
                                                output_warning = Some(format!(
                                                    "出力デバイス（{}）を開けなかったため WASAPI 既定出力にフォールバックしました: {err}",
                                                    target_out.label
                                                ));
                                            }
                                        }
                                    }
                                }
                                if output_stream.is_none() && output_warning.is_none() {
                                    output_warning = Some(err);
                                }
                            }
                        }
                    }
                    Err(err) => {
                        self.shared
                            .record_error("output_device_missing", err.clone());
                        eprintln!("[studiofork-audio] {err}");
                        if output_warning.is_none() {
                            output_warning = Some(err);
                        }
                    }
                }
            }
        }

        if let Err(err) = built_in.stream.play() {
            if !self.playback_enabled {
                if let Some(out) = output_stream.take() {
                    let _ = out.pause();
                    drop(out);
                }
            } else {
                // Keep standalone WASAPI output alive if playback bridge is active
                if output_is_asio {
                    if let Some(out) = output_stream.take() {
                        let _ = out.pause();
                        drop(out);
                    }
                } else {
                    self.output_stream = output_stream.take();
                }
            }
            return Err(format!("Failed to start audio input stream: {err}"));
        }

        if let Ok(mut meta) = self.shared.meta.lock() {
            meta.active = true;
            meta.label = resolved.label;
            meta.device_id = resolved.device_id;
            meta.channel_count = built_in.channels;
            meta.sample_rate = built_in.sample_rate;
            meta.sample_format = built_in.sample_format.to_string();
            meta.driver_type = resolved.driver_type;
            meta.driver_name = resolved.driver_name;
            meta.buffer_size_frames = built_in.applied_buffer_frames;
            meta.is_asio = resolved.is_asio;
            meta.output_active = output_stream.is_some();
            meta.output_device_id = output_device_id;
            meta.output_label = output_label;
            meta.output_driver_type = output_driver_type;
            meta.output_driver_name = output_driver_name;
            meta.output_is_asio = output_is_asio;
            meta.output_channels = output_channels;
            meta.output_sample_rate = output_sample_rate;
            meta.output_sample_format = output_sample_format;
            meta.output_fell_back_to_default = output_fell_back;
            meta.resampling_active = resampling_active;
            meta.fell_back_to_default = resolved.fell_back_to_default;
            meta.output_warning = output_warning;
        }

        self.shared
            .output_enabled
            .store(need_monitor_output && output_stream.is_some(), Ordering::Release);
        self.shared
            .fx_monitor_tap_enabled
            .store(self.should_tap_fx_monitor(), Ordering::Release);
        self.input_stream = Some(built_in.stream);
        self.output_stream = output_stream;
        self.active_request_device_id = requested_device_id.to_string();
        self.active_buffer_size = preferred_buffer_size;

        Ok(resolved.fell_back_to_default)
    }
}

struct ResolvedInputDevice {
    device: Device,
    device_id: String,
    label: String,
    driver_type: String,
    driver_name: String,
    is_asio: bool,
    fell_back_to_default: bool,
}

struct ResolvedOutputDevice {
    device: Device,
    device_id: String,
    label: String,
    driver_type: String,
    driver_name: String,
    is_asio: bool,
    fell_back_to_default: bool,
}

struct BuiltInputStream {
    stream: Stream,
    sample_rate: u32,
    channels: usize,
    sample_format: SampleFormat,
    applied_buffer_frames: u32,
}

struct BuiltOutputStream {
    stream: Stream,
    sample_rate: u32,
    channels: usize,
    sample_format: SampleFormat,
}

fn looks_like_usb_interface(name: &str) -> bool {
    let lower = name.to_ascii_lowercase();
    [
        "usb",
        "steinberg",
        "yamaha",
        "focusrite",
        "scarlett",
        "irig",
        "roland",
        "audient",
        "motu",
        "presonus",
        "behringer",
        "universal audio",
        "solid state logic",
        "ssl",
        "tascam",
        "zoom",
        "interface",
    ]
    .iter()
    .any(|kw| lower.contains(kw))
}

struct InputProbeResult {
    available: bool,
    channels: usize,
    reason: Option<String>,
}

fn probe_input_device_availability(device: &Device) -> InputProbeResult {
    let default_res = catch_unwind(AssertUnwindSafe(|| device.default_input_config()));
    match default_res {
        Ok(Ok(cfg)) => {
            if cfg.channels() > 0 {
                return InputProbeResult {
                    available: true,
                    channels: (cfg.channels() as usize).clamp(1, MAX_METER_CHANNELS),
                    reason: None,
                };
            }
            return InputProbeResult {
                available: false,
                channels: 0,
                reason: Some("入力チャンネル数が 0 です（ハードウェア未接続または出力専用）".to_string()),
            };
        }
        Ok(Err(def_err)) => {
            let supp_res = catch_unwind(AssertUnwindSafe(|| device.supported_input_configs()));
            if let Ok(Ok(configs)) = supp_res {
                if let Some(max_ch) = configs.map(|c| c.channels() as usize).filter(|&c| c > 0).max()
                {
                    return InputProbeResult {
                        available: true,
                        channels: max_ch.clamp(1, MAX_METER_CHANNELS),
                        reason: None,
                    };
                }
            }
            InputProbeResult {
                available: false,
                channels: 0,
                reason: Some(def_err.to_string()),
            }
        }
        Err(_) => InputProbeResult {
            available: false,
            channels: 0,
            reason: Some("ドライバ照会中に予期しない例外が発生しました".to_string()),
        },
    }
}

pub fn enumerate_all_inputs() -> ListInputsResponse {
    enumerate_all_inputs_internal(None, None)
}

fn enumerate_all_inputs_internal(
    active_asio_driver: Option<&str>,
    active_meta: Option<&ActiveStreamMeta>,
) -> ListInputsResponse {
    let mut inputs = Vec::new();
    let mut seen = HashSet::new();

    #[cfg(feature = "asio")]
    {
        if let Some(active_name) = active_asio_driver {
            // Avoid reloading an already-active ASIO driver (Windows ASIO drivers are single-instance).
            let device_id = format!("asio:{active_name}");
            seen.insert(device_id.clone());
            let ch = active_meta
                .map(|m| m.channel_count.clamp(1, MAX_METER_CHANNELS))
                .unwrap_or(2);
            inputs.push(NativeAudioInputDevice {
                device_id,
                label: format!("[ASIO] {active_name}"),
                port_type: "asio".to_string(),
                driver_type: "asio".to_string(),
                is_asio: true,
                is_usb: true,
                channels: ch,
                available: true,
                unavailable_reason: None,
            });
        } else {
            let asio_entries = catch_unwind(AssertUnwindSafe(|| {
                let mut found = Vec::new();
                if let Ok(host) = cpal::host_from_id(cpal::HostId::Asio) {
                    if let Ok(devices) = host.input_devices() {
                        for device in devices {
                            let name = catch_unwind(AssertUnwindSafe(|| device.name()))
                                .ok()
                                .and_then(Result::ok)
                                .unwrap_or_else(|| "ASIO Audio Device".to_string());
                            let probe = probe_input_device_availability(&device);
                            found.push((name, probe));
                        }
                    }
                }
                found
            }))
            .unwrap_or_default();

            for (name, probe) in asio_entries {
                let device_id = format!("asio:{name}");
                if !seen.insert(device_id.clone()) {
                    continue;
                }
                let label = if probe.available {
                    format!("[ASIO] {name}")
                } else {
                    format!("[ASIO] {name} (未接続)")
                };
                inputs.push(NativeAudioInputDevice {
                    device_id,
                    label,
                    port_type: "asio".to_string(),
                    driver_type: "asio".to_string(),
                    is_asio: true,
                    is_usb: true,
                    channels: if probe.available { probe.channels } else { 0 },
                    available: probe.available,
                    unavailable_reason: probe.reason,
                });
            }
        }
    }

    let _ = (active_asio_driver, active_meta);

    let default_host = cpal::default_host();
    if let Ok(devices) = default_host.input_devices() {
        for device in devices {
            let name = catch_unwind(AssertUnwindSafe(|| device.name()))
                .ok()
                .and_then(Result::ok)
                .unwrap_or_else(|| "WASAPI Audio Input".to_string());
            let device_id = format!("wasapi:{name}");
            if !seen.insert(device_id.clone()) {
                continue;
            }
            let probe = probe_input_device_availability(&device);
            let is_usb = looks_like_usb_interface(&name);
            let label = if probe.available {
                format!("[WASAPI] {name}")
            } else {
                format!("[WASAPI] {name} (利用不可)")
            };
            inputs.push(NativeAudioInputDevice {
                device_id,
                label,
                port_type: "wasapi".to_string(),
                driver_type: "wasapi".to_string(),
                is_asio: false,
                is_usb,
                channels: if probe.available { probe.channels } else { 0 },
                available: probe.available,
                unavailable_reason: probe.reason,
            });
        }
    }

    ListInputsResponse { inputs }
}

struct OutputProbeResult {
    available: bool,
    channels: usize,
    sample_rate: Option<u32>,
    reason: Option<String>,
}

fn probe_output_device_availability(device: &Device) -> OutputProbeResult {
    let default_res = catch_unwind(AssertUnwindSafe(|| device.default_output_config()));
    match default_res {
        Ok(Ok(cfg)) => {
            if cfg.channels() > 0 {
                return OutputProbeResult {
                    available: true,
                    channels: (cfg.channels() as usize).clamp(1, MAX_METER_CHANNELS),
                    sample_rate: Some(cfg.sample_rate().0),
                    reason: None,
                };
            }
            OutputProbeResult {
                available: false,
                channels: 0,
                sample_rate: None,
                reason: Some("出力チャンネル数が 0 です（ハードウェア未接続または入力専用）".to_string()),
            }
        }
        Ok(Err(def_err)) => {
            let supp_res = catch_unwind(AssertUnwindSafe(|| device.supported_output_configs()));
            if let Ok(Ok(configs)) = supp_res {
                let mut best_ch = 0usize;
                let mut best_sr: Option<u32> = None;
                for c in configs {
                    let ch = c.channels() as usize;
                    if ch > 0 {
                        if ch > best_ch {
                            best_ch = ch;
                        }
                        if best_sr.is_none() {
                            best_sr = Some(c.max_sample_rate().0);
                        }
                    }
                }
                if best_ch > 0 {
                    return OutputProbeResult {
                        available: true,
                        channels: best_ch.clamp(1, MAX_METER_CHANNELS),
                        sample_rate: best_sr,
                        reason: None,
                    };
                }
            }
            OutputProbeResult {
                available: false,
                channels: 0,
                sample_rate: None,
                reason: Some(def_err.to_string()),
            }
        }
        Err(_) => OutputProbeResult {
            available: false,
            channels: 0,
            sample_rate: None,
            reason: Some("出力ドライバ照会中に予期しない例外が発生しました".to_string()),
        },
    }
}

pub fn enumerate_all_outputs() -> ListOutputsResponse {
    enumerate_all_outputs_internal(None, None)
}

fn enumerate_all_outputs_internal(
    active_asio_driver: Option<&str>,
    active_meta: Option<&ActiveStreamMeta>,
) -> ListOutputsResponse {
    let mut outputs = Vec::new();
    let mut seen = HashSet::new();

    #[cfg(feature = "asio")]
    {
        if let Some(active_name) = active_asio_driver {
            // Avoid reloading an already-active ASIO driver (Windows ASIO drivers are single-instance).
            let device_id = format!("asio:{active_name}");
            seen.insert(device_id.clone());
            let sr = active_meta
                .and_then(|m| m.output_sample_rate.or(Some(m.sample_rate)))
                .filter(|&r| r > 0);
            let ch = active_meta
                .map(|m| m.output_channels.clamp(1, MAX_METER_CHANNELS))
                .unwrap_or(2);
            outputs.push(NativeAudioOutputDevice {
                device_id,
                label: format!("[ASIO] {active_name}"),
                driver_type: "asio".to_string(),
                is_asio: true,
                is_default: false,
                available: true,
                sample_rate: sr,
                channels: ch,
                unavailable_reason: None,
            });
        } else {
            let asio_entries = catch_unwind(AssertUnwindSafe(|| {
                let mut found = Vec::new();
                if let Ok(host) = cpal::host_from_id(cpal::HostId::Asio) {
                    if let Ok(devices) = host.output_devices() {
                        for device in devices {
                            let name = catch_unwind(AssertUnwindSafe(|| device.name()))
                                .ok()
                                .and_then(Result::ok)
                                .unwrap_or_else(|| "ASIO Audio Device".to_string());
                            let probe = probe_output_device_availability(&device);
                            found.push((name, probe));
                        }
                    }
                }
                found
            }))
            .unwrap_or_default();

            for (name, probe) in asio_entries {
                if !probe.available {
                    continue;
                }
                let device_id = format!("asio:{name}");
                if !seen.insert(device_id.clone()) {
                    continue;
                }
                outputs.push(NativeAudioOutputDevice {
                    device_id,
                    label: format!("[ASIO] {name}"),
                    driver_type: "asio".to_string(),
                    is_asio: true,
                    is_default: false,
                    available: true,
                    sample_rate: probe.sample_rate,
                    channels: probe.channels,
                    unavailable_reason: None,
                });
            }
        }
    }

    let _ = (active_asio_driver, active_meta);

    let default_host = cpal::default_host();
    let default_out_name = default_host
        .default_output_device()
        .and_then(|d| d.name().ok());
    if let Ok(devices) = default_host.output_devices() {
        for device in devices {
            let name = catch_unwind(AssertUnwindSafe(|| device.name()))
                .ok()
                .and_then(Result::ok)
                .unwrap_or_else(|| "WASAPI Audio Output".to_string());
            let device_id = format!("wasapi:{name}");
            if !seen.insert(device_id.clone()) {
                continue;
            }
            let is_default = default_out_name.as_deref() == Some(name.as_str());
            let probe = probe_output_device_availability(&device);
            let label = if probe.available {
                format!("[WASAPI] {name}")
            } else {
                format!("[WASAPI] {name} (利用不可)")
            };
            outputs.push(NativeAudioOutputDevice {
                device_id,
                label,
                driver_type: "wasapi".to_string(),
                is_asio: false,
                is_default,
                available: probe.available,
                sample_rate: probe.sample_rate,
                channels: if probe.available { probe.channels } else { 0 },
                unavailable_reason: probe.reason,
            });
        }
    }

    ListOutputsResponse { outputs }
}

fn buffer_bounds(buf: &SupportedBufferSize) -> (Option<u32>, Option<u32>, bool) {
    match buf {
        SupportedBufferSize::Range { min, max } => (Some(*min), Some(*max), false),
        SupportedBufferSize::Unknown => (None, None, true),
    }
}

fn diagnose_single_device(
    host: &str,
    direction: &str,
    device: &Device,
    default_name: Option<&str>,
) -> DiagnosedAudioDevice {
    let name = catch_unwind(AssertUnwindSafe(|| device.name()))
        .ok()
        .and_then(Result::ok)
        .unwrap_or_else(|| format!("{host} {direction} device"));
    let device_id = format!("{host}:{name}");
    let is_default = default_name.map(|d| d == name).unwrap_or(false);

    let default_cfg_res = catch_unwind(AssertUnwindSafe(|| {
        if direction == "input" {
            device.default_input_config()
        } else {
            device.default_output_config()
        }
    }));

    let mut error: Option<String> = None;
    let default_config = match default_cfg_res {
        Ok(Ok(cfg)) => {
            let (bmin, bmax, bunk) = buffer_bounds(cfg.buffer_size());
            Some(DiagnosedStreamConfig {
                channels: cfg.channels(),
                sample_rate: cfg.sample_rate().0,
                sample_format: cfg.sample_format().to_string(),
                buffer_size_min: bmin,
                buffer_size_max: bmax,
                buffer_size_unknown: bunk,
            })
        }
        Ok(Err(e)) => {
            error = Some(e.to_string());
            None
        }
        Err(_) => {
            error = Some("panic while querying default config".to_string());
            None
        }
    };

    let mut channels_set = BTreeSet::<u16>::new();
    let mut formats_set = BTreeSet::<String>::new();
    let mut min_sr: Option<u32> = None;
    let mut max_sr: Option<u32> = None;
    let mut buf_min: Option<u32> = None;
    let mut buf_max: Option<u32> = None;
    let mut buf_unknown = false;

    if let Some(ref dc) = default_config {
        if dc.channels > 0 {
            channels_set.insert(dc.channels);
        }
        formats_set.insert(dc.sample_format.clone());
        min_sr = Some(dc.sample_rate);
        max_sr = Some(dc.sample_rate);
        buf_min = dc.buffer_size_min;
        buf_max = dc.buffer_size_max;
        buf_unknown = dc.buffer_size_unknown;
    }

    let ranges: Vec<SupportedStreamConfigRange> = catch_unwind(AssertUnwindSafe(|| {
        if direction == "input" {
            device
                .supported_input_configs()
                .map(|iter| iter.collect())
                .unwrap_or_default()
        } else {
            device
                .supported_output_configs()
                .map(|iter| iter.collect())
                .unwrap_or_default()
        }
    }))
    .unwrap_or_default();

    for r in &ranges {
        if r.channels() > 0 {
            channels_set.insert(r.channels());
        }
        formats_set.insert(r.sample_format().to_string());
        let rmin = r.min_sample_rate().0;
        let rmax = r.max_sample_rate().0;
        min_sr = Some(min_sr.map_or(rmin, |cur| cur.min(rmin)));
        max_sr = Some(max_sr.map_or(rmax, |cur| cur.max(rmax)));
        let (bmin, bmax, bunk) = buffer_bounds(r.buffer_size());
        if let Some(v) = bmin {
            buf_min = Some(buf_min.map_or(v, |cur| cur.min(v)));
        }
        if let Some(v) = bmax {
            buf_max = Some(buf_max.map_or(v, |cur| cur.max(v)));
        }
        if bunk {
            buf_unknown = true;
        }
    }

    let available = default_config
        .as_ref()
        .map(|dc| dc.channels > 0)
        .unwrap_or(false)
        || !channels_set.is_empty();

    if !available && error.is_none() {
        error = Some("0 channels reported".to_string());
    }

    DiagnosedAudioDevice {
        host: host.to_string(),
        direction: direction.to_string(),
        device_id,
        name,
        is_default,
        available,
        error,
        default_config,
        supported_channels: channels_set.into_iter().collect(),
        min_sample_rate: min_sr,
        max_sample_rate: max_sr,
        supported_sample_formats: formats_set.into_iter().collect(),
        buffer_size_min: buf_min,
        buffer_size_max: buf_max,
        buffer_size_unknown: buf_unknown,
    }
}

fn collect_diagnostics_devices(
    active_asio_driver: Option<&str>,
    active_meta: Option<&ActiveStreamMeta>,
) -> Vec<DiagnosedAudioDevice> {
    let mut results = Vec::new();

    #[cfg(feature = "asio")]
    {
        if let Some(active_name) = active_asio_driver {
            // Report active ASIO driver without re-instantiating ASIO host mid-stream.
            let sr = active_meta.map(|m| m.sample_rate).unwrap_or(48000);
            let ch = active_meta.map(|m| m.channel_count as u16).unwrap_or(2);
            let fmt = active_meta
                .map(|m| m.sample_format.clone())
                .filter(|s| !s.is_empty())
                .unwrap_or_else(|| "unknown".to_string());
            let buf = active_meta
                .map(|m| m.buffer_size_frames)
                .filter(|&b| b > 0);
            results.push(DiagnosedAudioDevice {
                host: "asio".to_string(),
                direction: "input".to_string(),
                device_id: format!("asio:{active_name}"),
                name: active_name.to_string(),
                is_default: true,
                available: true,
                error: Some("active ASIO stream running; skipped re-probing other ASIO drivers to avoid single-instance conflict".to_string()),
                default_config: Some(DiagnosedStreamConfig {
                    channels: ch,
                    sample_rate: sr,
                    sample_format: fmt.clone(),
                    buffer_size_min: buf,
                    buffer_size_max: buf,
                    buffer_size_unknown: buf.is_none(),
                }),
                supported_channels: vec![ch],
                min_sample_rate: Some(sr),
                max_sample_rate: Some(sr),
                supported_sample_formats: vec![fmt],
                buffer_size_min: buf,
                buffer_size_max: buf,
                buffer_size_unknown: buf.is_none(),
            });
        } else {
            let asio_diag = catch_unwind(AssertUnwindSafe(|| {
                let mut list = Vec::new();
                if let Ok(host) = cpal::host_from_id(cpal::HostId::Asio) {
                    if let Ok(devices) = host.devices() {
                        let mut first = true;
                        for device in devices {
                            let def_name = if first {
                                first = false;
                                device.name().ok()
                            } else {
                                None
                            };
                            list.push(diagnose_single_device(
                                "asio",
                                "input",
                                &device,
                                def_name.as_deref(),
                            ));
                            list.push(diagnose_single_device(
                                "asio",
                                "output",
                                &device,
                                def_name.as_deref(),
                            ));
                        }
                    }
                }
                list
            }))
            .unwrap_or_default();
            results.extend(asio_diag);
        }
    }

    let _ = (active_asio_driver, active_meta);

    let wasapi_host = cpal::default_host();
    let default_in_name = wasapi_host
        .default_input_device()
        .and_then(|d| d.name().ok());
    let default_out_name = wasapi_host
        .default_output_device()
        .and_then(|d| d.name().ok());

    if let Ok(devices) = wasapi_host.input_devices() {
        for device in devices {
            results.push(diagnose_single_device(
                "wasapi",
                "input",
                &device,
                default_in_name.as_deref(),
            ));
        }
    }
    if let Ok(devices) = wasapi_host.output_devices() {
        for device in devices {
            results.push(diagnose_single_device(
                "wasapi",
                "output",
                &device,
                default_out_name.as_deref(),
            ));
        }
    }

    results
}

fn resolve_input_device(requested_device_id: &str) -> Result<ResolvedInputDevice, String> {
    let trimmed = requested_device_id.trim();

    #[cfg(feature = "asio")]
    if let Some(target_name) = trimmed.strip_prefix("asio:") {
        let found = catch_unwind(AssertUnwindSafe(|| {
            if let Ok(host) = cpal::host_from_id(cpal::HostId::Asio) {
                if let Ok(devices) = host.input_devices() {
                    for device in devices {
                        if let Ok(name) = device.name() {
                            if name == target_name {
                                return Some(ResolvedInputDevice {
                                    device,
                                    device_id: format!("asio:{name}"),
                                    label: format!("[ASIO] {name}"),
                                    driver_type: "asio".to_string(),
                                    driver_name: name,
                                    is_asio: true,
                                    fell_back_to_default: false,
                                });
                            }
                        }
                    }
                }
            }
            None
        }))
        .ok()
        .flatten();
        if let Some(dev) = found {
            return Ok(dev);
        }
    }

    if let Some(target_name) = trimmed.strip_prefix("wasapi:") {
        let host = cpal::default_host();
        if let Ok(devices) = host.input_devices() {
            for device in devices {
                if let Ok(name) = device.name() {
                    if name == target_name {
                        return Ok(ResolvedInputDevice {
                            device,
                            device_id: format!("wasapi:{name}"),
                            label: format!("[WASAPI] {name}"),
                            driver_type: "wasapi".to_string(),
                            driver_name: name,
                            is_asio: false,
                            fell_back_to_default: false,
                        });
                    }
                }
            }
        }
    }

    // Auto-select the first genuinely available ASIO device (channels > 0) when default input is requested.
    #[cfg(feature = "asio")]
    if trimmed.is_empty() {
        let found = catch_unwind(AssertUnwindSafe(|| {
            if let Ok(host) = cpal::host_from_id(cpal::HostId::Asio) {
                if let Ok(devices) = host.input_devices() {
                    for device in devices {
                        let probe = probe_input_device_availability(&device);
                        if probe.available && probe.channels > 0 {
                            let name = device
                                .name()
                                .unwrap_or_else(|_| "ASIO Audio Device".to_string());
                            return Some(ResolvedInputDevice {
                                device,
                                device_id: format!("asio:{name}"),
                                label: format!("[ASIO] {name}"),
                                driver_type: "asio".to_string(),
                                driver_name: name,
                                is_asio: true,
                                fell_back_to_default: false,
                            });
                        }
                    }
                }
            }
            None
        }))
        .ok()
        .flatten();
        if let Some(dev) = found {
            return Ok(dev);
        }
    }

    resolve_wasapi_default_input(!trimmed.is_empty())
}

fn resolve_wasapi_default_input(fell_back_to_default: bool) -> Result<ResolvedInputDevice, String> {
    let host = cpal::default_host();
    let device = host
        .default_input_device()
        .ok_or_else(|| "No audio input device found".to_string())?;
    let name = device
        .name()
        .unwrap_or_else(|_| "WASAPI Default Input".to_string());

    Ok(ResolvedInputDevice {
        device,
        device_id: format!("wasapi:{name}"),
        label: format!("[WASAPI] {name}"),
        driver_type: "wasapi".to_string(),
        driver_name: name,
        is_asio: false,
        fell_back_to_default,
    })
}

fn resolve_output_device(requested_device_id: &str) -> Result<ResolvedOutputDevice, String> {
    let trimmed = requested_device_id.trim();

    #[cfg(feature = "asio")]
    if let Some(target_name) = trimmed.strip_prefix("asio:") {
        let found = catch_unwind(AssertUnwindSafe(|| {
            if let Ok(host) = cpal::host_from_id(cpal::HostId::Asio) {
                if let Ok(devices) = host.output_devices() {
                    for device in devices {
                        if let Ok(name) = device.name() {
                            if name == target_name {
                                return Some(ResolvedOutputDevice {
                                    device,
                                    device_id: format!("asio:{name}"),
                                    label: format!("[ASIO] {name}"),
                                    driver_type: "asio".to_string(),
                                    driver_name: name,
                                    is_asio: true,
                                    fell_back_to_default: false,
                                });
                            }
                        }
                    }
                }
            }
            None
        }))
        .ok()
        .flatten();
        if let Some(dev) = found {
            return Ok(dev);
        }
    }

    if let Some(target_name) = trimmed.strip_prefix("wasapi:") {
        let host = cpal::default_host();
        if let Ok(devices) = host.output_devices() {
            for device in devices {
                if let Ok(name) = device.name() {
                    if name == target_name {
                        return Ok(ResolvedOutputDevice {
                            device,
                            device_id: format!("wasapi:{name}"),
                            label: format!("[WASAPI] {name}"),
                            driver_type: "wasapi".to_string(),
                            driver_name: name,
                            is_asio: false,
                            fell_back_to_default: false,
                        });
                    }
                }
            }
        }
    }

    resolve_wasapi_default_output(!trimmed.is_empty())
}

fn resolve_wasapi_default_output(
    fell_back_to_default: bool,
) -> Result<ResolvedOutputDevice, String> {
    let host = cpal::default_host();
    let device = host
        .default_output_device()
        .ok_or_else(|| "No audio output device found".to_string())?;
    let name = device
        .name()
        .unwrap_or_else(|_| "WASAPI Default Output".to_string());

    Ok(ResolvedOutputDevice {
        device,
        device_id: format!("wasapi:{name}"),
        label: format!("[WASAPI] {name}"),
        driver_type: "wasapi".to_string(),
        driver_name: name,
        is_asio: false,
        fell_back_to_default,
    })
}

fn select_buffer_size(supported: &SupportedBufferSize, preferred: u32) -> (BufferSize, u32) {
    match supported {
        SupportedBufferSize::Range { min, max } => {
            let safe_min = (*min).max(1);
            let safe_max = (*max).max(safe_min);
            let clamped = preferred.clamp(safe_min, safe_max);
            (BufferSize::Fixed(clamped), clamped)
        }
        SupportedBufferSize::Unknown => (BufferSize::Fixed(preferred), preferred),
    }
}

fn sample_format_priority(fmt: SampleFormat) -> u8 {
    match fmt {
        SampleFormat::F32 => 0,
        SampleFormat::I32 => 1,
        SampleFormat::I24 => 2,
        SampleFormat::I16 => 3,
        SampleFormat::F64 => 4,
        SampleFormat::I64 => 5,
        SampleFormat::U16 => 6,
        SampleFormat::U32 => 7,
        SampleFormat::I8 => 8,
        SampleFormat::U8 => 9,
        SampleFormat::U64 => 10,
        _ => 20,
    }
}

fn pick_preferred_rate_in_range(
    range: &SupportedStreamConfigRange,
    preferred_rates: &[u32],
) -> u32 {
    let min_sr = range.min_sample_rate().0;
    let max_sr = range.max_sample_rate().0;
    for &rate in preferred_rates {
        if rate >= min_sr && rate <= max_sr {
            return rate;
        }
    }
    max_sr.max(min_sr).max(1)
}

fn rate_priority(sr: u32, preferred_first: Option<u32>) -> u8 {
    if preferred_first == Some(sr) {
        return 0;
    }
    match sr {
        48000 => 1,
        44100 => 2,
        96000 => 3,
        88200 => 4,
        32000 => 5,
        _ => 10,
    }
}

fn collect_safe_fallback_configs(
    ranges: Vec<SupportedStreamConfigRange>,
    preferred_sample_rate: Option<u32>,
    preferred_channels: Option<u16>,
) -> Vec<(StreamConfig, SampleFormat, SupportedBufferSize)> {
    let mut rate_order = Vec::with_capacity(5);
    if let Some(sr) = preferred_sample_rate {
        rate_order.push(sr);
    }
    for sr in [48000, 44100, 96000, 88200] {
        if !rate_order.contains(&sr) {
            rate_order.push(sr);
        }
    }

    let mut scored: Vec<(u8, u8, u8, StreamConfig, SampleFormat, SupportedBufferSize)> = Vec::new();
    let mut seen = HashSet::<(u16, u32, SampleFormat)>::new();

    for range in ranges {
        let ch = range.channels();
        if ch == 0 {
            continue;
        }
        let sr = pick_preferred_rate_in_range(&range, &rate_order);
        let fmt = range.sample_format();
        if !seen.insert((ch, sr, fmt)) {
            continue;
        }
        let r_prio = rate_priority(sr, preferred_sample_rate);
        let f_prio = sample_format_priority(fmt);
        let ch_prio = if preferred_channels == Some(ch) {
            0
        } else if ch == 2 {
            1
        } else if ch == 1 {
            2
        } else {
            3
        };
        let cfg = StreamConfig {
            channels: ch,
            sample_rate: SampleRate(sr),
            buffer_size: BufferSize::Default,
        };
        scored.push((r_prio, f_prio, ch_prio, cfg, fmt, *range.buffer_size()));
    }

    scored.sort_by_key(|(r, f, c, _, _, _)| (*r, *f, *c));
    scored
        .into_iter()
        .take(8)
        .map(|(_, _, _, cfg, fmt, buf)| (cfg, fmt, buf))
        .collect()
}

fn build_typed_input_stream(
    device: &Device,
    config: &StreamConfig,
    sample_format: SampleFormat,
    shared: Arc<RealtimeSharedState>,
) -> Result<Stream, String> {
    let channels = config.channels as usize;
    let err_shared = Arc::clone(&shared);
    let err_fn = move |err: cpal::StreamError| {
        err_shared.try_record_error_nonblocking("input_stream_callback", err.to_string());
    };

    match sample_format {
        SampleFormat::F32 => device
            .build_input_stream(
                config,
                move |data: &[f32], _| {
                    shared.process_input_interleaved(data, channels, sample_f32_to_f32);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::F64 => device
            .build_input_stream(
                config,
                move |data: &[f64], _| {
                    shared.process_input_interleaved(data, channels, sample_f64_to_f32);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::I8 => device
            .build_input_stream(
                config,
                move |data: &[i8], _| {
                    shared.process_input_interleaved(data, channels, sample_i8_to_f32);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::I16 => device
            .build_input_stream(
                config,
                move |data: &[i16], _| {
                    shared.process_input_interleaved(data, channels, sample_i16_to_f32);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::I24 => device
            .build_input_stream(
                config,
                move |data: &[I24], _| {
                    shared.process_input_interleaved(data, channels, sample_i24_to_f32);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::I32 => device
            .build_input_stream(
                config,
                move |data: &[i32], _| {
                    shared.process_input_interleaved(data, channels, sample_i32_to_f32);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::I64 => device
            .build_input_stream(
                config,
                move |data: &[i64], _| {
                    shared.process_input_interleaved(data, channels, sample_i64_to_f32);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::U8 => device
            .build_input_stream(
                config,
                move |data: &[u8], _| {
                    shared.process_input_interleaved(data, channels, sample_u8_to_f32);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::U16 => device
            .build_input_stream(
                config,
                move |data: &[u16], _| {
                    shared.process_input_interleaved(data, channels, sample_u16_to_f32);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::U32 => device
            .build_input_stream(
                config,
                move |data: &[u32], _| {
                    shared.process_input_interleaved(data, channels, sample_u32_to_f32);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        SampleFormat::U64 => device
            .build_input_stream(
                config,
                move |data: &[u64], _| {
                    shared.process_input_interleaved(data, channels, sample_u64_to_f32);
                },
                err_fn,
                None,
            )
            .map_err(|e| e.to_string()),
        other => Err(format!("Unsupported input sample format: {other:?}")),
    }
}

fn build_input_stream_staged(
    device: &Device,
    preferred_buffer_size: u32,
    shared: Arc<RealtimeSharedState>,
) -> Result<BuiltInputStream, String> {
    let mut errors = Vec::<String>::new();
    let default_cfg_opt: Option<SupportedStreamConfig> = match device.default_input_config() {
        Ok(cfg) if cfg.channels() > 0 => Some(cfg),
        Ok(_) => {
            errors.push("default_input_config reported 0 channels".to_string());
            None
        }
        Err(e) => {
            errors.push(format!("default_input_config failed: {e}"));
            None
        }
    };

    if let Some(ref default_cfg) = default_cfg_opt {
        let fmt = default_cfg.sample_format();
        let sr = default_cfg.sample_rate().0;
        let ch = (default_cfg.channels() as usize).clamp(1, MAX_METER_CHANNELS);

        // Stage (a): default_input_config + preferred fixed buffer size
        let (buf_size, frames) =
            select_buffer_size(default_cfg.buffer_size(), preferred_buffer_size);
        let mut fixed_cfg = default_cfg.config();
        fixed_cfg.buffer_size = buf_size;
        match build_typed_input_stream(device, &fixed_cfg, fmt, Arc::clone(&shared)) {
            Ok(stream) => {
                return Ok(BuiltInputStream {
                    stream,
                    sample_rate: sr,
                    channels: ch,
                    sample_format: fmt,
                    applied_buffer_frames: frames,
                });
            }
            Err(e) => errors.push(format!("stage(a) fixed({frames}) failed: {e}")),
        }

        // Stage (b): default_input_config + BufferSize::Default
        let mut def_buf_cfg = default_cfg.config();
        def_buf_cfg.buffer_size = BufferSize::Default;
        match build_typed_input_stream(device, &def_buf_cfg, fmt, Arc::clone(&shared)) {
            Ok(stream) => {
                return Ok(BuiltInputStream {
                    stream,
                    sample_rate: sr,
                    channels: ch,
                    sample_format: fmt,
                    applied_buffer_frames: 0,
                });
            }
            Err(e) => errors.push(format!("stage(b) default buffer failed: {e}")),
        }
    }

    // Stage (c): safest supported_input_configs() prioritizing 48000Hz / 44100Hz
    let preferred_ch = default_cfg_opt.as_ref().map(|c| c.channels());
    if let Ok(ranges) = device.supported_input_configs() {
        let candidates = collect_safe_fallback_configs(ranges.collect(), None, preferred_ch);
        for (cfg, fmt, _) in candidates {
            match build_typed_input_stream(device, &cfg, fmt, Arc::clone(&shared)) {
                Ok(stream) => {
                    return Ok(BuiltInputStream {
                        stream,
                        sample_rate: cfg.sample_rate.0,
                        channels: (cfg.channels as usize).clamp(1, MAX_METER_CHANNELS),
                        sample_format: fmt,
                        applied_buffer_frames: 0,
                    });
                }
                Err(e) => errors.push(format!(
                    "stage(c) {}Hz/{}ch/{} failed: {e}",
                    cfg.sample_rate.0, cfg.channels, fmt
                )),
            }
        }
    } else {
        errors.push("supported_input_configs query failed".to_string());
    }

    Err(format!(
        "入力ストリームの構築にすべて失敗しました: {}",
        errors.join(" | ")
    ))
}

fn build_typed_output_stream(
    device: &Device,
    config: &StreamConfig,
    sample_format: SampleFormat,
    input_sample_rate: u32,
    shared: Arc<RealtimeSharedState>,
) -> Result<Stream, String> {
    let channels = config.channels as usize;
    let output_sample_rate = config.sample_rate.0;
    let err_shared = Arc::clone(&shared);
    let err_fn = move |err: cpal::StreamError| {
        err_shared.try_record_error_nonblocking("output_stream_callback", err.to_string());
    };

    macro_rules! build_out {
        ($ty:ty, $silence:expr, $conv:expr) => {{
            let mut monitor_resampler = MonitorResampler::new(input_sample_rate, output_sample_rate);
            let mut playback_resampler = StereoPlaybackResampler::new(
                shared.playback_sample_rate.load(Ordering::Relaxed),
                output_sample_rate,
            );
            let mut last_mon_drain_gen = shared.monitor_drain_gen.load(Ordering::Acquire);
            device
                .build_output_stream(
                    config,
                    move |data: &mut [$ty], _| {
                        let mon_drain_gen = shared.monitor_drain_gen.load(Ordering::Acquire);
                        if mon_drain_gen != last_mon_drain_gen {
                            last_mon_drain_gen = mon_drain_gen;
                            monitor_resampler.reset();
                            shared.monitor_ring.discard_all();
                        }
                        let pb_active = shared.playback_active.load(Ordering::Relaxed);
                        let mon_active = shared.output_enabled.load(Ordering::Relaxed);
                        let mon_gain = f32::from_bits(
                            shared.monitor_output_gain_bits.load(Ordering::Relaxed),
                        );
                        if pb_active {
                            let pb_sr = shared.playback_sample_rate.load(Ordering::Relaxed);
                            playback_resampler.set_input_sample_rate(pb_sr);
                        }
                        if mon_active {
                            let mon_sr = shared.monitor_input_sample_rate.load(Ordering::Relaxed);
                            monitor_resampler.set_input_sample_rate(mon_sr);
                        }
                        let (had_underrun, overrun_frames) = mix_output_interleaved(
                            data,
                            channels,
                            pb_active,
                            mon_active,
                            mon_gain,
                            &shared.playback_ring,
                            &shared.monitor_ring,
                            &mut playback_resampler,
                            &mut monitor_resampler,
                            $silence,
                            $conv,
                        );
                        if had_underrun {
                            shared.playback_underruns.fetch_add(1, Ordering::Relaxed);
                        }
                        if overrun_frames > 0 {
                            shared
                                .playback_overruns
                                .fetch_add(overrun_frames as u64, Ordering::Relaxed);
                        }
                    },
                    err_fn,
                    None,
                )
                .map_err(|e| e.to_string())
        }};
    }

    match sample_format {
        SampleFormat::F32 => build_out!(f32, 0.0f32, sanitize_unit_f32),
        SampleFormat::F64 => build_out!(f64, 0.0f64, f32_to_pcm_f64),
        SampleFormat::I8 => build_out!(i8, 0i8, f32_to_pcm_i8),
        SampleFormat::I16 => build_out!(i16, 0i16, f32_to_pcm_i16),
        SampleFormat::I24 => build_out!(I24, I24::EQUILIBRIUM, f32_to_pcm_i24),
        SampleFormat::I32 => build_out!(i32, 0i32, f32_to_pcm_i32),
        SampleFormat::I64 => build_out!(i64, 0i64, f32_to_pcm_i64),
        SampleFormat::U8 => build_out!(u8, 128u8, f32_to_pcm_u8),
        SampleFormat::U16 => build_out!(u16, 32768u16, f32_to_pcm_u16),
        SampleFormat::U32 => build_out!(u32, 2_147_483_648u32, f32_to_pcm_u32),
        SampleFormat::U64 => build_out!(u64, 9_223_372_036_854_775_808u64, f32_to_pcm_u64),
        other => Err(format!("Unsupported output sample format: {other:?}")),
    }
}

fn build_output_stream_staged(
    device: &Device,
    input_sample_rate: u32,
    preferred_buffer_size: Option<u32>,
    is_asio: bool,
    shared: Arc<RealtimeSharedState>,
) -> Result<BuiltOutputStream, String> {
    let mut errors = Vec::<String>::new();
    let default_cfg_opt: Option<SupportedStreamConfig> = match device.default_output_config() {
        Ok(cfg) if cfg.channels() > 0 => Some(cfg),
        Ok(_) => {
            errors.push("default_output_config reported 0 channels".to_string());
            None
        }
        Err(e) => {
            errors.push(format!("default_output_config failed: {e}"));
            None
        }
    };

    if let Some(ref default_cfg) = default_cfg_opt {
        let fmt = default_cfg.sample_format();

        // Stage (a): default_output_config matching input sample rate + requested buffer size
        if let Some(pref_buf) = preferred_buffer_size {
            let (buf_size, _) = select_buffer_size(default_cfg.buffer_size(), pref_buf);
            let mut cfg = default_cfg.config();
            cfg.sample_rate = SampleRate(input_sample_rate);
            cfg.buffer_size = buf_size;
            match build_typed_output_stream(
                device,
                &cfg,
                fmt,
                input_sample_rate,
                Arc::clone(&shared),
            ) {
                Ok(stream) => {
                    return Ok(BuiltOutputStream {
                        stream,
                        sample_rate: cfg.sample_rate.0,
                        channels: (cfg.channels as usize).max(1),
                        sample_format: fmt,
                    });
                }
                Err(e) => errors.push(format!("stage(a) {}Hz/fixed failed: {e}", input_sample_rate)),
            }
        }

        // Stage (b1): default_output_config matching input sample rate + BufferSize::Default
        if !is_asio || preferred_buffer_size.is_none() {
            let mut cfg_match = default_cfg.config();
            cfg_match.sample_rate = SampleRate(input_sample_rate);
            cfg_match.buffer_size = BufferSize::Default;
            match build_typed_output_stream(
                device,
                &cfg_match,
                fmt,
                input_sample_rate,
                Arc::clone(&shared),
            ) {
                Ok(stream) => {
                    return Ok(BuiltOutputStream {
                        stream,
                        sample_rate: cfg_match.sample_rate.0,
                        channels: (cfg_match.channels as usize).max(1),
                        sample_format: fmt,
                    });
                }
                Err(e) => errors.push(format!(
                    "stage(b1) {}Hz/default failed: {e}",
                    input_sample_rate
                )),
            }
        }

        // Stage (b2): default_output_config native sample rate + BufferSize::Default (resampler handles rate mismatch)
        let mut cfg_native = default_cfg.config();
        cfg_native.buffer_size = if is_asio {
            match preferred_buffer_size {
                Some(frames) => select_buffer_size(default_cfg.buffer_size(), frames).0,
                None => BufferSize::Default,
            }
        } else {
            BufferSize::Default
        };
        match build_typed_output_stream(
            device,
            &cfg_native,
            fmt,
            input_sample_rate,
            Arc::clone(&shared),
        ) {
            Ok(stream) => {
                return Ok(BuiltOutputStream {
                    stream,
                    sample_rate: cfg_native.sample_rate.0,
                    channels: (cfg_native.channels as usize).max(1),
                    sample_format: fmt,
                });
            }
            Err(e) => errors.push(format!(
                "stage(b2) {}Hz/default failed: {e}",
                cfg_native.sample_rate.0
            )),
        }
    }

    // Stage (c): safest supported_output_configs() prioritizing input_sample_rate -> 48000 -> 44100
    let preferred_ch = default_cfg_opt.as_ref().map(|c| c.channels());
    if let Ok(ranges) = device.supported_output_configs() {
        let candidates =
            collect_safe_fallback_configs(ranges.collect(), Some(input_sample_rate), preferred_ch);
        for (mut cfg, fmt, supported_buf) in candidates {
            if is_asio {
                if let Some(frames) = preferred_buffer_size {
                    cfg.buffer_size = select_buffer_size(&supported_buf, frames).0;
                }
            }
            match build_typed_output_stream(
                device,
                &cfg,
                fmt,
                input_sample_rate,
                Arc::clone(&shared),
            ) {
                Ok(stream) => {
                    return Ok(BuiltOutputStream {
                        stream,
                        sample_rate: cfg.sample_rate.0,
                        channels: (cfg.channels as usize).max(1),
                        sample_format: fmt,
                    });
                }
                Err(e) => errors.push(format!(
                    "stage(c) {}Hz/{}ch/{} failed: {e}",
                    cfg.sample_rate.0, cfg.channels, fmt
                )),
            }
        }
    } else {
        errors.push("supported_output_configs query failed".to_string());
    }

    Err(format!(
        "出力ストリームの構築にすべて失敗しました: {}",
        errors.join(" | ")
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn spsc_ring_buffer_push_pop_and_max_lag_drop() {
        let ring = SpscRingBuffer::new(MONITOR_RING_CAPACITY, Some(MONITOR_MAX_LAG_FRAMES));

        for i in 0..10 {
            assert!(ring.push(i as f32));
        }
        let mut out = [0.0f32; 16];
        let n = ring.pop_slice(&mut out);
        assert_eq!(n, 10);
        assert_eq!(out[0], 0.0);
        assert_eq!(out[9], 9.0);

        // Push 1500 samples without popping: consumer must drop oldest frames and retain <= 1024 freshest
        assert_eq!(MONITOR_MAX_LAG_FRAMES, 1024);
        for i in 0..1500 {
            assert!(ring.push(i as f32));
        }
        let mut latest = [0.0f32; 1200];
        let read_count = ring.pop_slice(&mut latest);
        assert_eq!(read_count, MONITOR_MAX_LAG_FRAMES);
        assert_eq!(latest[0], (1500 - MONITOR_MAX_LAG_FRAMES) as f32);
        assert_eq!(latest[MONITOR_MAX_LAG_FRAMES - 1], 1499.0);

        // Buffer is now empty
        assert_eq!(ring.pop_slice(&mut out), 0);
    }

    #[test]
    fn spsc_ring_buffer_pull_interleaved_centers_mono_and_zero_pads() {
        let ring = SpscRingBuffer::new(64, Some(32));
        assert!(ring.push(0.5));
        assert!(ring.push(-0.25));

        let mut stereo = [9.0f32; 8]; // 4 frames x 2 ch
        ring.pull_interleaved(&mut stereo, 2, |s| s);
        assert_eq!(stereo, [0.5, 0.5, -0.25, -0.25, 0.0, 0.0, 0.0, 0.0]);
    }

    #[test]
    fn all_cpal_sample_format_conversions_roundtrip_and_handle_extremes() {
        for sample in [-1.0f32, -0.5, 0.0, 0.5, 1.0] {
            assert!((sample_f32_to_f32(sanitize_unit_f32(sample)) - sample).abs() < 1e-6);
            assert!((sample_f64_to_f32(f32_to_pcm_f64(sample)) - sample).abs() < 1e-6);
            assert!((sample_i8_to_f32(f32_to_pcm_i8(sample)) - sample).abs() < 0.02);
            assert!((sample_i16_to_f32(f32_to_pcm_i16(sample)) - sample).abs() < 1e-3);
            assert!((sample_i24_to_f32(f32_to_pcm_i24(sample)) - sample).abs() < 1e-5);
            assert!((sample_i32_to_f32(f32_to_pcm_i32(sample)) - sample).abs() < 1e-5);
            assert!((sample_i64_to_f32(f32_to_pcm_i64(sample)) - sample).abs() < 1e-5);
            assert!((sample_u8_to_f32(f32_to_pcm_u8(sample)) - sample).abs() < 0.02);
            assert!((sample_u16_to_f32(f32_to_pcm_u16(sample)) - sample).abs() < 1e-3);
            assert!((sample_u32_to_f32(f32_to_pcm_u32(sample)) - sample).abs() < 1e-5);
            assert!((sample_u64_to_f32(f32_to_pcm_u64(sample)) - sample).abs() < 1e-5);
        }

        // NaN / Inf / out-of-range must never panic and must stay finite/bounded
        for bad in [f32::NAN, f32::INFINITY, f32::NEG_INFINITY, 10.0, -10.0] {
            let _ = f32_to_pcm_i8(bad);
            let _ = f32_to_pcm_i16(bad);
            let _ = f32_to_pcm_i24(bad);
            let _ = f32_to_pcm_i32(bad);
            let _ = f32_to_pcm_i64(bad);
            let _ = f32_to_pcm_u8(bad);
            let _ = f32_to_pcm_u16(bad);
            let _ = f32_to_pcm_u32(bad);
            let _ = f32_to_pcm_u64(bad);
            let _ = f32_to_pcm_f64(bad);
        }
        assert_eq!(f32_to_pcm_u8(0.0), 128);
        assert_eq!(f32_to_pcm_u16(0.0), 32768);
        assert_eq!(f32_to_pcm_i24(0.0), I24::EQUILIBRIUM);
    }

    #[test]
    fn monitor_resampler_interpolates_44100_to_48000_and_48000_to_44100() {
        // Upsample 44.1kHz -> 48kHz on a smooth 440Hz sine wave
        let ring_up = SpscRingBuffer::new(4096, Some(1024));
        let freq = 440.0f64;
        for i in 0..441 {
            let s = (2.0 * std::f64::consts::PI * freq * (i as f64) / 44100.0).sin() as f32;
            assert!(ring_up.push(s));
        }
        let mut resampler_up = MonitorResampler::new(44100, 48000);
        assert!(!resampler_up.is_passthrough());
        let mut out_stereo = vec![0.0f32; 240 * 2];
        resampler_up.pull_interleaved(&ring_up, &mut out_stereo, 2, |s| s);
        // Stereo channels identical and bounded, with clear non-zero energy
        let mut peak = 0.0f32;
        for frame in out_stereo.chunks_exact(2) {
            assert_eq!(frame[0], frame[1]);
            assert!(frame[0].is_finite() && frame[0].abs() <= 1.01);
            peak = peak.max(frame[0].abs());
        }
        assert!(peak > 0.9, "expected resampled sine peak > 0.9, got {peak}");

        // Downsample 48kHz -> 44.1kHz
        let ring_dn = SpscRingBuffer::new(4096, Some(1024));
        for i in 0..480 {
            let s = (2.0 * std::f64::consts::PI * freq * (i as f64) / 48000.0).sin() as f32;
            assert!(ring_dn.push(s));
        }
        let mut resampler_dn = MonitorResampler::new(48000, 44100);
        let mut out_mono = vec![0.0f32; 220];
        resampler_dn.pull_interleaved(&ring_dn, &mut out_mono, 1, |s| s);
        let peak_dn = out_mono.iter().fold(0.0f32, |acc, &v| acc.max(v.abs()));
        assert!(peak_dn > 0.9, "expected downsampled sine peak > 0.9, got {peak_dn}");
    }

    #[test]
    fn channel_mixing_all_six_modes() {
        let frame4 = [0.1f32, 0.2, 0.3, 0.4];
        assert!((ChannelMode::AutoMono.mix_frame(&frame4) - 1.0).abs() < 1e-6);
        assert!((ChannelMode::Ch1.mix_frame(&frame4) - 0.1).abs() < 1e-6);
        assert!((ChannelMode::Ch2.mix_frame(&frame4) - 0.2).abs() < 1e-6);
        assert!((ChannelMode::Ch3.mix_frame(&frame4) - 0.3).abs() < 1e-6);
        assert!((ChannelMode::Ch4.mix_frame(&frame4) - 0.4).abs() < 1e-6);
        assert!((ChannelMode::Ch34.mix_frame(&frame4) - 0.7).abs() < 1e-6);

        // Out-of-range channel selections on 2ch frame return 0.0
        let frame2 = [0.25f32, -0.5];
        assert_eq!(ChannelMode::Ch3.mix_frame(&frame2), 0.0);
        assert_eq!(ChannelMode::Ch4.mix_frame(&frame2), 0.0);
        assert_eq!(ChannelMode::Ch34.mix_frame(&frame2), 0.0);
        assert!((ChannelMode::AutoMono.mix_frame(&frame2) - (-0.25)).abs() < 1e-6);
    }

    #[test]
    fn soft_clip_linear_below_085_and_bounded_by_099() {
        // Linear region below 0.85
        assert!((apply_input_gain_and_soft_clip(0.5, 1.0) - 0.5).abs() < 1e-6);
        assert!((apply_input_gain_and_soft_clip(-0.85, 1.0) - (-0.85)).abs() < 1e-6);

        // Above 0.85: smooth tanh approaching +/-0.99
        let clipped_mid = apply_input_gain_and_soft_clip(0.5, 2.0);
        assert!(clipped_mid > 0.85 && clipped_mid < 0.99);
        let expected = 0.85 + 0.14 * ((1.0_f32 - 0.85) / 0.14).tanh();
        assert!((clipped_mid - expected).abs() < 1e-6);

        let clipped_hot = apply_input_gain_and_soft_clip(1.0, 2.0);
        assert!(clipped_hot > 0.98 && clipped_hot <= 0.99);

        let extreme_neg = apply_input_gain_and_soft_clip(-10.0, 4.0);
        assert!(extreme_neg >= -0.99 && extreme_neg < -0.989);

        // Input gain clamping (-24..+36 dB)
        assert!((input_gain_db_to_linear(0.0) - 1.0).abs() < 1e-6);
        assert!((input_gain_db_to_linear(20.0) - 10.0).abs() < 1e-4);
        assert!((input_gain_db_to_linear(100.0) - input_gain_db_to_linear(36.0)).abs() < 1e-5);
        assert!((input_gain_db_to_linear(-100.0) - input_gain_db_to_linear(-24.0)).abs() < 1e-5);
        assert_eq!(input_gain_db_to_linear(f64::NAN), 1.0);
    }

    #[test]
    fn wav_header_matches_pcm16_mono_riff_spec() {
        let header = make_wav_header(96000, 48000);
        assert_eq!(&header[0..4], b"RIFF");
        assert_eq!(
            u32::from_le_bytes(header[4..8].try_into().unwrap()),
            36 + 96000
        );
        assert_eq!(&header[8..12], b"WAVE");
        assert_eq!(&header[12..16], b"fmt ");
        assert_eq!(u32::from_le_bytes(header[16..20].try_into().unwrap()), 16);
        assert_eq!(u16::from_le_bytes(header[20..22].try_into().unwrap()), 1); // PCM
        assert_eq!(u16::from_le_bytes(header[22..24].try_into().unwrap()), 1); // mono
        assert_eq!(
            u32::from_le_bytes(header[24..28].try_into().unwrap()),
            48000
        );
        assert_eq!(
            u32::from_le_bytes(header[28..32].try_into().unwrap()),
            96000
        ); // byte rate
        assert_eq!(u16::from_le_bytes(header[32..34].try_into().unwrap()), 2); // block align
        assert_eq!(u16::from_le_bytes(header[34..36].try_into().unwrap()), 16); // bits/sample
        assert_eq!(&header[36..40], b"data");
        assert_eq!(
            u32::from_le_bytes(header[40..44].try_into().unwrap()),
            96000
        );
    }

    #[test]
    fn estimated_round_trip_ms_calculation() {
        // 128 * 2 / 48000 * 1000 = 5.333... -> 5.3
        assert_eq!(compute_estimated_round_trip_ms(128, 48000), 5.3);
        // 64 * 2 / 48000 * 1000 = 2.666... -> 2.7
        assert_eq!(compute_estimated_round_trip_ms(64, 48000), 2.7);
        // 256 * 2 / 48000 * 1000 = 10.666... -> 10.7
        assert_eq!(compute_estimated_round_trip_ms(256, 48000), 10.7);
        // BufferSize::Default fallback sentinel (0 frames) reports 0.0 ms
        assert_eq!(compute_estimated_round_trip_ms(0, 48000), 0.0);
    }

    #[test]
    fn error_history_caps_at_max_entries() {
        let state = RealtimeSharedState::new();
        for i in 0..15 {
            state.record_error("test", format!("err-{i}"));
        }
        let history = state.snapshot_errors();
        assert_eq!(history.len(), MAX_ERROR_HISTORY);
        assert_eq!(history.first().unwrap().message, "err-5");
        assert_eq!(history.last().unwrap().message, "err-14");
    }

    #[test]
    fn playback_ring_push_le_bytes_sanitizes_nan_inf_and_ignores_trailing_bytes() {
        let ring = SpscRingBuffer::new(PLAYBACK_RING_CAPACITY, Some(PLAYBACK_MAX_LAG_FRAMES * 2));
        let mut raw = Vec::<u8>::new();
        // Frame 0: normal stereo
        raw.extend_from_slice(&0.25f32.to_le_bytes());
        raw.extend_from_slice(&(-0.75f32).to_le_bytes());
        // Frame 1: NaN & +Inf
        raw.extend_from_slice(&f32::NAN.to_le_bytes());
        raw.extend_from_slice(&f32::INFINITY.to_le_bytes());
        // Frame 2: -Inf & valid
        raw.extend_from_slice(&f32::NEG_INFINITY.to_le_bytes());
        raw.extend_from_slice(&0.5f32.to_le_bytes());
        // Trailing 5 partial bytes (< 8 byte stereo frame) must be ignored
        raw.extend_from_slice(&[0xDE, 0xAD, 0xBE, 0xEF, 0x42]);

        let (written, dropped) = ring.push_stereo_le_bytes(&raw);
        assert_eq!(written, 3);
        assert_eq!(dropped, 0);
        assert_eq!(ring.pop_stereo_frame(), Some((0.25, -0.75)));
        assert_eq!(ring.pop_stereo_frame(), Some((0.0, 0.0)));
        assert_eq!(ring.pop_stereo_frame(), Some((0.0, 0.5)));
        assert_eq!(ring.pop_stereo_frame(), None);
    }

    #[test]
    fn playback_ring_max_lag_trim_and_capacity_overrun() {
        let ring = SpscRingBuffer::new(PLAYBACK_RING_CAPACITY, Some(PLAYBACK_MAX_LAG_FRAMES * 2));
        // Push 3,000 stereo frames: L = i, R = -i
        let mut interleaved = Vec::with_capacity(3000 * 2);
        for i in 0..3000 {
            interleaved.push(i as f32);
            interleaved.push(-(i as f32));
        }
        let (written, dropped) = ring.push_stereo_f32_slice(&interleaved);
        assert_eq!(written, 3000);
        assert_eq!(dropped, 0);

        let trimmed = ring.trim_stereo_to_max_lag();
        assert_eq!(trimmed, 3000 - PLAYBACK_MAX_LAG_FRAMES);
        assert_eq!(ring.available_samples(), PLAYBACK_MAX_LAG_FRAMES * 2);

        // First remaining frame must preserve exact L/R alignment
        let expected_first = (3000 - PLAYBACK_MAX_LAG_FRAMES) as f32;
        assert_eq!(ring.pop_stereo_frame(), Some((expected_first, -expected_first)));

        // Drain and test full-ring overrun accounting (> 8,192 frames)
        ring.reset();
        let max_frames = PLAYBACK_RING_CAPACITY / 2;
        let big = vec![0.1f32; (max_frames + 100) * 2];
        let (w2, d2) = ring.push_stereo_f32_slice(&big);
        assert_eq!(w2, max_frames);
        assert_eq!(d2, 100);
    }

    #[test]
    fn stereo_playback_resampler_preserves_lr_channels_and_tracks_underruns() {
        let ring = SpscRingBuffer::new(PLAYBACK_RING_CAPACITY, Some(PLAYBACK_MAX_LAG_FRAMES * 2));
        // Idle empty ring must not trigger false underrun
        let mut resampler = StereoPlaybackResampler::new(48000, 44100);
        assert!(!resampler.is_passthrough());
        let mut underrun = false;
        assert_eq!(resampler.next_frame(&ring, &mut underrun), (0.0, 0.0));
        assert!(!underrun);

        // Feed 48kHz stereo: L = 440Hz * 0.8, R = 880Hz * 0.4
        let mut src = Vec::with_capacity(480 * 2);
        for i in 0..480 {
            let t = i as f64 / 48000.0;
            src.push((2.0 * std::f64::consts::PI * 440.0 * t).sin() as f32 * 0.8);
            src.push((2.0 * std::f64::consts::PI * 880.0 * t).sin() as f32 * 0.4);
        }
        ring.push_stereo_f32_slice(&src);

        let mut peak_l = 0.0f32;
        let mut peak_r = 0.0f32;
        let mut diff_count = 0usize;
        for _ in 0..420 {
            let (l, r) = resampler.next_frame(&ring, &mut underrun);
            assert!(l.is_finite() && r.is_finite());
            peak_l = peak_l.max(l.abs());
            peak_r = peak_r.max(r.abs());
            if (l - r).abs() > 0.05 {
                diff_count += 1;
            }
        }
        assert!(!underrun);
        assert!(peak_l > 0.75 && peak_l <= 0.81, "peak_l={peak_l}");
        assert!(peak_r > 0.35 && peak_r <= 0.41, "peak_r={peak_r}");
        assert!(diff_count > 100, "L/R must remain independent");

        // Dynamic sample rate change to 44100 -> passthrough without rebuilding
        resampler.set_input_sample_rate(44100);
        assert!(resampler.is_passthrough());

        // Drain past end to confirm underrun detection triggers cleanly
        let mut drained_underrun = false;
        for _ in 0..100 {
            let (l, r) = resampler.next_frame(&ring, &mut drained_underrun);
            assert!(l.is_finite() && r.is_finite());
        }
        assert!(drained_underrun);
    }

    #[test]
    fn unified_mixer_combines_playback_and_monitor_soft_clips_and_zero_pads_multichannel() {
        let pb_ring = SpscRingBuffer::new(PLAYBACK_RING_CAPACITY, Some(PLAYBACK_MAX_LAG_FRAMES * 2));
        let mon_ring = SpscRingBuffer::new(MONITOR_RING_CAPACITY, Some(MONITOR_MAX_LAG_FRAMES));
        let mut pb_resampler = StereoPlaybackResampler::new(48000, 48000);
        let mut mon_resampler = MonitorResampler::new(48000, 48000);

        // Frame 0: linear mix (L=0.4+0.2=0.6, R=-0.3+0.2=-0.1)
        // Frame 1: hot mix (L=0.8+0.8=1.6 -> soft clipped <= 0.99, R=-0.9-0.8=-1.7 -> >= -0.99)
        pb_ring.push_stereo_f32_slice(&[0.4, -0.3, 0.8, -0.9]);
        assert!(mon_ring.push(0.2));
        assert!(mon_ring.push(0.8));

        let mut out_4ch = [9.0f32; 8]; // 2 frames x 4 channels
        let (underrun, overrun) = mix_output_interleaved(
            &mut out_4ch,
            4,
            true,
            true,
            1.0,
            &pb_ring,
            &mon_ring,
            &mut pb_resampler,
            &mut mon_resampler,
            0.0f32,
            sanitize_unit_f32,
        );
        assert!(!underrun);
        assert_eq!(overrun, 0);

        // Frame 0: exact sum + ch3/ch4 zero-padded
        assert!((out_4ch[0] - 0.6).abs() < 1e-6);
        assert!((out_4ch[1] - (-0.1)).abs() < 1e-6);
        assert_eq!(out_4ch[2], 0.0);
        assert_eq!(out_4ch[3], 0.0);

        // Frame 1: soft-clipped smoothly within [-0.99, 0.99], ch3/ch4 zero-padded
        assert!(out_4ch[4] > 0.85 && out_4ch[4] <= 0.99, "L hot={}", out_4ch[4]);
        assert!((out_4ch[5] - (-0.1)).abs() < 1e-6, "R={}", out_4ch[5]);
        assert_eq!(out_4ch[6], 0.0);
        assert_eq!(out_4ch[7], 0.0);

        // Mono output device mixdown: (L + R) * 0.5 + mon
        pb_ring.push_stereo_f32_slice(&[0.6, -0.2]);
        assert!(mon_ring.push(0.1));
        let mut out_mono = [0.0f32; 1];
        mix_output_interleaved(
            &mut out_mono,
            1,
            true,
            true,
            1.0,
            &pb_ring,
            &mon_ring,
            &mut pb_resampler,
            &mut mon_resampler,
            0.0f32,
            sanitize_unit_f32,
        );
        assert!((out_mono[0] - 0.3).abs() < 1e-6);

        // Both inactive -> silence fill
        let mut silent = [0.5f32; 4];
        mix_output_interleaved(
            &mut silent,
            2,
            false,
            false,
            1.0,
            &pb_ring,
            &mon_ring,
            &mut pb_resampler,
            &mut mon_resampler,
            0.0f32,
            sanitize_unit_f32,
        );
        assert_eq!(silent, [0.0, 0.0, 0.0, 0.0]);
    }

    #[test]
    fn fx_monitor_ring_drain_le_bytes_respects_max_frames_and_lag() {
        assert_eq!(MONITOR_MAX_LAG_FRAMES, 1024);
        assert_eq!(FX_MONITOR_RING_CAPACITY, 8192);
        assert_eq!(FX_MONITOR_MAX_LAG_FRAMES, 2048);

        let engine = AudioEngineHandle::new();

        // While tap is disabled, process_input_interleaved does not push and pull returns empty
        engine
            .shared
            .process_input_interleaved(&[0.25f32, -0.25f32, 0.5f32, -0.5f32], 1, sample_f32_to_f32);
        assert!(engine.pull_fx_monitor_pcm_bytes(2048).is_empty());
        assert_eq!(
            engine.shared.fx_monitor_pull_calls.load(Ordering::Relaxed),
            1
        );
        assert_eq!(
            engine.shared.fx_monitor_pushed_frames.load(Ordering::Relaxed),
            0
        );

        // Enable FX tap and push 4 samples via process_input_interleaved
        engine
            .shared
            .fx_monitor_tap_enabled
            .store(true, Ordering::Release);
        let samples = [0.25f32, -0.5f32, 0.75f32, -0.125f32];
        engine
            .shared
            .process_input_interleaved(&samples, 1, sample_f32_to_f32);

        // Partial drain (max_frames = 2) yields exact little-endian f32 bytes
        let first_bytes = engine.pull_fx_monitor_pcm_bytes(2);
        assert_eq!(first_bytes.len(), 8);
        let first_vals: Vec<f32> = first_bytes
            .chunks_exact(4)
            .map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]]))
            .collect();
        assert_eq!(first_vals, vec![0.25f32, -0.5f32]);

        // Remaining 2 samples drain cleanly
        let rest_bytes = engine.pull_fx_monitor_pcm_bytes(2048);
        assert_eq!(rest_bytes.len(), 8);
        let rest_vals: Vec<f32> = rest_bytes
            .chunks_exact(4)
            .map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]]))
            .collect();
        assert_eq!(rest_vals, vec![0.75f32, -0.125f32]);
        assert!(engine.pull_fx_monitor_pcm_bytes(2048).is_empty());

        // Overfill beyond FX_MONITOR_MAX_LAG_FRAMES (2048): keeps freshest 2048 samples
        // (handles 1024-frame ASIO bursts cleanly without dropping on single callback)
        let burst: Vec<f32> = (0..2500).map(|i| (i as f32) * 0.0002).collect();
        engine
            .shared
            .process_input_interleaved(&burst, 1, sample_f32_to_f32);
        let drained = engine.pull_fx_monitor_pcm_bytes(4096);
        assert_eq!(drained.len(), FX_MONITOR_MAX_LAG_FRAMES * 4);
        let first_kept = f32::from_le_bytes(drained[0..4].try_into().unwrap());
        let last_kept = f32::from_le_bytes(
            drained[(FX_MONITOR_MAX_LAG_FRAMES - 1) * 4..FX_MONITOR_MAX_LAG_FRAMES * 4]
                .try_into()
                .unwrap(),
        );
        assert!((first_kept - (2500 - FX_MONITOR_MAX_LAG_FRAMES) as f32 * 0.0002).abs() < 1e-6);
        assert!((last_kept - 2499.0 * 0.0002).abs() < 1e-6);

        // Diagnostic counters reflect pushed, pulled, pull calls, and last peak
        assert_eq!(
            engine.shared.fx_monitor_pushed_frames.load(Ordering::Relaxed),
            4 + 2500
        );
        assert_eq!(
            engine.shared.fx_monitor_pulled_frames.load(Ordering::Relaxed),
            4 + FX_MONITOR_MAX_LAG_FRAMES as u64
        );
        assert_eq!(
            engine.shared.fx_monitor_pull_calls.load(Ordering::Relaxed),
            5
        );
        let last_peak = f32::from_bits(engine.shared.fx_monitor_last_peak.load(Ordering::Relaxed));
        assert!((last_peak - 0.75).abs() < 1e-5, "last_peak={last_peak}");

        engine.shutdown();
    }

    #[test]
    fn fx_monitor_ch2_hiz_input_and_test_scope_transition_preserve_fx_tap() {
        let shared = Arc::new(RealtimeSharedState::new());
        let mut worker = EngineWorker::new(Arc::clone(&shared));

        // Simulate UR22mkII 2ch ASIO i32 input with guitar on Ch2 (Hi-Z) and silence on Ch1
        shared.fx_monitor_tap_enabled.store(true, Ordering::Release);
        for mode in [ChannelMode::AutoMono, ChannelMode::Ch2] {
            shared.channel_mode.store(mode as u8, Ordering::Relaxed);
            let half_scale_i32 = (0.5_f64 * 2_147_483_648.0) as i32;
            let interleaved = [0i32, half_scale_i32, 0i32, -half_scale_i32];
            shared.process_input_interleaved(&interleaved, 2, sample_i32_to_f32);
            let mut out = [0.0f32; 4];
            let n = shared.fx_monitor_ring.pop_slice(&mut out);
            assert_eq!(n, 2);
            assert!((out[0] - 0.5).abs() < 1e-5, "mode={mode:?} out[0]={}", out[0]);
            assert!((out[1] - (-0.5)).abs() < 1e-5, "mode={mode:?} out[1]={}", out[1]);
        }

        // Transition: track FX monitor active -> test monitor starts (pauses FX tap) -> test monitor stops
        worker.track_monitor_active = true;
        worker.track_fx_monitor_tap = true;
        worker.track_output_enabled = false;
        worker.test_monitor_active = true;
        shared.fx_monitor_tap_enabled.store(false, Ordering::Release);
        assert!(shared.fx_monitor_ring.push(0.99)); // stale sample queued before test stop

        worker.handle_stop_monitor(Some("test".to_string()));
        assert!(!worker.test_monitor_active);
        assert!(worker.track_monitor_active);
        assert!(worker.should_tap_fx_monitor());
        assert!(!worker.should_output_monitor());
        assert!(shared.fx_monitor_tap_enabled.load(Ordering::Acquire));
        assert!(!shared.output_enabled.load(Ordering::Acquire));
        // Stale sample flushed when re-enabling FX tap
        assert_eq!(shared.fx_monitor_ring.available_samples(), 0);
    }

    #[test]
    fn double_monitor_exclusion_and_direct_monitor_gain() {
        let shared = Arc::new(RealtimeSharedState::new());
        let mut worker = EngineWorker::new(Arc::clone(&shared));

        // 1. FX monitor mode: track_fx_monitor_tap = true forces direct output_enabled = false
        worker.track_monitor_active = true;
        worker.track_output_enabled = false;
        worker.track_fx_monitor_tap = true;
        assert!(!worker.should_output_monitor());
        assert!(worker.should_tap_fx_monitor());

        // Even if both booleans were set accidentally, both helpers enforce mutual exclusion
        worker.track_output_enabled = true;
        assert!(!worker.should_output_monitor());
        assert!(!worker.should_tap_fx_monitor());

        // 2. Direct monitor mode: output_enabled = true, fx_monitor_tap = false
        worker.track_fx_monitor_tap = false;
        worker.track_output_enabled = true;
        assert!(worker.should_output_monitor());
        assert!(!worker.should_tap_fx_monitor());

        // 3. Test scope temporarily suppresses both direct output and FX tap
        worker.test_monitor_active = true;
        assert!(!worker.should_output_monitor());
        assert!(!worker.should_tap_fx_monitor());
        worker.test_monitor_active = false;

        // 4. Mixer in FX monitor mode (playback_active=true, monitor_active=false) ignores monitor_ring
        let pb_ring = SpscRingBuffer::new(PLAYBACK_RING_CAPACITY, Some(PLAYBACK_MAX_LAG_FRAMES * 2));
        let mon_ring = SpscRingBuffer::new(MONITOR_RING_CAPACITY, Some(MONITOR_MAX_LAG_FRAMES));
        let mut pb_resampler = StereoPlaybackResampler::new(48000, 48000);
        let mut mon_resampler = MonitorResampler::new(48000, 48000);

        pb_ring.push_stereo_f32_slice(&[0.3, -0.4]);
        assert!(mon_ring.push(0.5)); // must NOT leak into output in FX mode

        let mut out_fx = [0.0f32; 2];
        mix_output_interleaved(
            &mut out_fx,
            2,
            true,
            false,
            1.0,
            &pb_ring,
            &mon_ring,
            &mut pb_resampler,
            &mut mon_resampler,
            0.0f32,
            sanitize_unit_f32,
        );
        assert!((out_fx[0] - 0.3).abs() < 1e-6);
        assert!((out_fx[1] - (-0.4)).abs() < 1e-6);
        // Consumer-side drain clears stale monitor frames while monitor is inactive
        assert_eq!(mon_ring.available_samples(), 0);

        // 5. Mixer in direct monitor mode applies monitor_output_gain
        assert_eq!(sanitize_monitor_output_gain(Some(0.5)), 0.5);
        assert_eq!(sanitize_monitor_output_gain(Some(-1.0)), 0.0);
        assert_eq!(sanitize_monitor_output_gain(Some(5.0)), 2.0);
        assert_eq!(sanitize_monitor_output_gain(Some(f64::NAN)), 1.0);
        assert_eq!(sanitize_monitor_output_gain(None), 1.0);

        assert!(mon_ring.push(0.5));
        let mut out_direct = [0.0f32; 2];
        mix_output_interleaved(
            &mut out_direct,
            2,
            false,
            true,
            0.5,
            &pb_ring,
            &mon_ring,
            &mut pb_resampler,
            &mut mon_resampler,
            0.0f32,
            sanitize_unit_f32,
        );
        // Sample 0.5 * gain 0.5 = 0.25 on both L and R
        assert!((out_direct[0] - 0.25).abs() < 1e-6);
        assert!((out_direct[1] - 0.25).abs() < 1e-6);

        // 6. disable_and_reset_fx_monitor_tap clears flag and empties fx_monitor_ring
        shared.fx_monitor_tap_enabled.store(true, Ordering::Release);
        assert!(shared.fx_monitor_ring.push(0.42));
        worker.disable_and_reset_fx_monitor_tap();
        assert!(!shared.fx_monitor_tap_enabled.load(Ordering::Acquire));
        assert_eq!(shared.fx_monitor_ring.available_samples(), 0);
    }

    #[test]
    fn resamplers_decay_smoothly_to_zero_without_dc_step_on_underrun() {
        // MonitorResampler: both upsampling (44.1->48) and downsampling (48->44.1)
        for (in_sr, out_sr) in [(44100, 48000), (48000, 44100)] {
            let ring = SpscRingBuffer::new(256, Some(128));
            assert!(ring.push(0.8));
            assert!(ring.push(0.8));
            let mut mon = MonitorResampler::new(in_sr, out_sr);
            // First sample consumes primed window
            let first = mon.next_sample(&ring);
            assert!((first - 0.8).abs() < 1e-5);
            // Subsequent samples must monotonically decay without sticking at 0.8 and reach 0.0
            let mut prev_val = first;
            let mut reached_zero = false;
            let mut decayed = false;
            for _ in 0..200 {
                let s = mon.next_sample(&ring);
                assert!(s.is_finite() && s >= -1e-6 && s <= prev_val + 1e-6);
                if s < 0.75 {
                    decayed = true;
                }
                if s == 0.0 {
                    reached_zero = true;
                    break;
                }
                prev_val = s;
            }
            assert!(decayed, "MonitorResampler ({in_sr}->{out_sr}) stuck at DC");
            assert!(reached_zero, "MonitorResampler ({in_sr}->{out_sr}) did not converge to 0");
        }

        // StereoPlaybackResampler: both upsampling and downsampling
        for (in_sr, out_sr) in [(44100, 48000), (48000, 44100)] {
            let ring = SpscRingBuffer::new(256, Some(128));
            ring.push_stereo_f32_slice(&[0.8, -0.6, 0.8, -0.6]);
            let mut pb = StereoPlaybackResampler::new(in_sr, out_sr);
            let mut underrun = false;
            let (l0, r0) = pb.next_frame(&ring, &mut underrun);
            assert!((l0 - 0.8).abs() < 1e-5);
            assert!((r0 - (-0.6)).abs() < 1e-5);
            let mut prev_l = l0;
            let mut prev_r = r0;
            let mut reached_zero = false;
            for _ in 0..200 {
                let (l, r) = pb.next_frame(&ring, &mut underrun);
                assert!(l.is_finite() && r.is_finite());
                assert!(l >= -1e-6 && l <= prev_l + 1e-6);
                assert!(r <= 1e-6 && r >= prev_r - 1e-6);
                if l == 0.0 && r == 0.0 {
                    reached_zero = true;
                    break;
                }
                prev_l = l;
                prev_r = r;
            }
            assert!(underrun);
            assert!(reached_zero, "StereoPlaybackResampler ({in_sr}->{out_sr}) did not converge to 0");
        }
    }

    #[test]
    fn teardown_input_only_signals_consumer_drain_without_resetting_ring_and_select_buffer_clamps() {
        let shared = Arc::new(RealtimeSharedState::new());
        let mut worker = EngineWorker::new(Arc::clone(&shared));
        assert!(shared.monitor_ring.push(0.25));
        assert!(shared.monitor_ring.push(0.5));
        let gen_before = shared.monitor_drain_gen.load(Ordering::Acquire);
        worker.teardown_input_only();
        // SPSC safety: teardown_input_only must NOT reset monitor_ring indices directly
        assert_eq!(shared.monitor_ring.available_samples(), 2);
        assert_eq!(shared.monitor_drain_gen.load(Ordering::Acquire), gen_before + 1);
        // Consumer discards queued samples safely
        shared.monitor_ring.discard_all();
        assert_eq!(shared.monitor_ring.available_samples(), 0);

        // Buffer size clamping for Stage (c) ASIO fallback
        let range = SupportedBufferSize::Range { min: 64, max: 512 };
        assert_eq!(select_buffer_size(&range, 32), (BufferSize::Fixed(64), 64));
        assert_eq!(select_buffer_size(&range, 128), (BufferSize::Fixed(128), 128));
        assert_eq!(select_buffer_size(&range, 2048), (BufferSize::Fixed(512), 512));
    }

    #[test]
    #[ignore = "Requires local audio hardware; run with -- --ignored --nocapture"]
    fn live_hardware_audio_smoke_test() {
        println!("=== [StudioFork Live Audio Smoke Test] ===");

        // 1. Enumerate all input and output devices
        let listed = enumerate_all_inputs();
        println!("Detected input devices ({}):", listed.inputs.len());
        for dev in &listed.inputs {
            println!(
                "  - {} | id={} | ch={} | available={} | reason={:?}",
                dev.label, dev.device_id, dev.channels, dev.available, dev.unavailable_reason
            );
        }
        let listed_out = enumerate_all_outputs();
        println!("Detected output devices ({}):", listed_out.outputs.len());
        for dev in &listed_out.outputs {
            println!(
                "  - {} | id={} | default={} | sr={:?} | ch={} | available={}",
                dev.label, dev.device_id, dev.is_default, dev.sample_rate, dev.channels, dev.available
            );
        }

        // 2. Inspect default_input_config on default host (WASAPI)
        let host = cpal::default_host();
        if let Some(def_in) = host.default_input_device() {
            let name = def_in.name().unwrap_or_else(|_| "<unknown>".to_string());
            match def_in.default_input_config() {
                Ok(cfg) => println!(
                    "Default WASAPI input: {name} -> {}Hz, {}ch, fmt={}, buf={:?}",
                    cfg.sample_rate().0,
                    cfg.channels(),
                    cfg.sample_format(),
                    cfg.buffer_size()
                ),
                Err(e) => println!("Default WASAPI input {name} default_input_config err: {e}"),
            }
        } else {
            println!("No default WASAPI input device present on this host.");
        }

        // 3. Open default input stream briefly, read peak levels, then close cleanly
        let engine = AudioEngineHandle::new();
        if listed.inputs.iter().any(|d| d.available) {
            let started = engine
                .start_monitor(StartMonitorParams {
                    input_device_id: String::new(),
                    channel_mode: ChannelMode::AutoMono,
                    output_enabled: false,
                    fx_monitor_tap: None,
                    monitor_output_gain: None,
                    scope: "test".to_string(),
                    input_gain_db: Some(0.0),
                    preferred_buffer_size: 128,
                })
                .expect("start_monitor on default input should succeed when an available device exists");
            println!(
                "Opened monitor stream: {} ({}Hz, {}ch, driver={}, buf={} frames, warning={:?})",
                started.label,
                started.sample_rate,
                started.channel_count,
                started.driver_type,
                started.buffer_size_frames,
                started.output_warning
            );
            assert!(started.sample_rate > 0);
            assert!(started.channel_count >= 1);

            thread::sleep(Duration::from_millis(250));
            let levels = engine.get_input_levels();
            println!(
                "Polled levels: mono_peak={:.6}, channel_peaks={:?}, sample_rate={}",
                levels.mono_peak, levels.channel_peaks, levels.sample_rate
            );
            assert!(levels.mono_peak.is_finite() && levels.mono_peak >= 0.0);

            let stopped = engine
                .stop_monitor(Some("test".to_string()))
                .expect("stop_monitor should succeed");
            assert!(stopped.stopped);
        } else {
            println!("Skipping live stream open check: no available input devices on host.");
        }

        // 3b. Exercise playback-only bridge output + binary PCM push if an output device exists
        if listed_out.outputs.iter().any(|d| d.available) {
            let pb = engine
                .configure_playback_output(ConfigurePlaybackOutputParams {
                    output_device_id: Some(String::new()),
                    playback_sample_rate: Some(48000),
                    preferred_buffer_size: Some(128),
                    enabled: Some(true),
                })
                .expect("configure_playback_output should succeed when an output device exists");
            println!(
                "Playback bridge active: {} ({}Hz, {}ch, resampling={}, warn={:?})",
                pb.output_label, pb.sample_rate, pb.channels, pb.resampling_active, pb.output_warning
            );
            assert!(pb.active);
            let mut tone = Vec::with_capacity(256 * 8);
            for i in 0..256 {
                let s = (2.0 * std::f64::consts::PI * 440.0 * (i as f64) / 48000.0).sin() as f32 * 0.05;
                tone.extend_from_slice(&s.to_le_bytes());
                tone.extend_from_slice(&s.to_le_bytes());
            }
            let (written, dropped) = engine.push_playback_pcm_bytes(&tone);
            assert_eq!(written, 256);
            assert_eq!(dropped, 0);
            thread::sleep(Duration::from_millis(50));
            let _ = engine.configure_playback_output(ConfigurePlaybackOutputParams {
                output_device_id: None,
                playback_sample_rate: None,
                preferred_buffer_size: None,
                enabled: Some(false),
            });
        }

        // 4. Run diagnostics and print formatted JSON
        let diag = engine.diagnose().expect("diagnose should succeed");
        let json = serde_json::to_string_pretty(&diag).expect("diagnostics must serialize to JSON");
        println!(
            "Diagnostics JSON ({} devices, playback_bridge.sample_rate={}, {} bytes):\n{}",
            diag.devices.len(),
            diag.playback_bridge.sample_rate,
            json.len(),
            json
        );

        engine.shutdown();
    }
}
