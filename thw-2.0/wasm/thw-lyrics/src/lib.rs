//! The small piece of the synced-lyrics UI that is pure arithmetic: which
//! real LRC timestamp is active, and how far through that line the audio is.
//!
//! The site keeps its own JavaScript implementation so the page still works
//! when WebAssembly is unavailable. This module is an optional accelerator,
//! not a second source of lyric data - the timestamps still come from the
//! real LRC files in `WRLD Lyrics/`.

use std::ptr::{addr_of, addr_of_mut};

const CAPACITY: usize = 1024;

static mut TIMES: [f64; CAPACITY] = [0.0; CAPACITY];

/// Pointer the host writes the ascending LRC timestamps into, as little-endian
/// f64 values. The JS side writes through a Float64Array view on WASM memory.
#[no_mangle]
pub extern "C" fn thw_times_ptr() -> *mut f64 {
    addr_of_mut!(TIMES) as *mut f64
}

/// Maximum number of timestamps this module will consider.
#[no_mangle]
pub extern "C" fn thw_capacity() -> u32 {
    CAPACITY as u32
}

fn bounded(count: u32) -> usize {
    (count as usize).min(CAPACITY)
}

/// Index of the last line whose timestamp has been reached (with the same
/// 0.12 s lead the page uses), or -1 before the first line.
#[no_mangle]
pub extern "C" fn thw_active_line(count: u32, current: f64) -> i32 {
    let base = addr_of!(TIMES) as *const f64;
    let times = unsafe { std::slice::from_raw_parts(base, bounded(count)) };
    let mut active = -1i32;
    for (index, stamp) in times.iter().enumerate() {
        if *stamp <= current + 0.12 {
            active = index as i32;
        } else {
            break;
        }
    }
    active
}

/// Karaoke fill for the active line, measured against the next real timestamp
/// from the LRC file. Never invented: the end is the next line, or a four
/// second floor when there is no next line. No words or timings are invented.
#[no_mangle]
pub extern "C" fn thw_line_fill(count: u32, current: f64) -> f64 {
    let active = thw_active_line(count, current);
    if active < 0 {
        return 0.0;
    }
    let n = bounded(count);
    let index = active as usize;
    let base = addr_of!(TIMES) as *const f64;
    let start = unsafe { *base.add(index) };
    let end = if index + 1 < n {
        unsafe { *base.add(index + 1) }
    } else {
        start + 4.0
    };
    let span = (end - start).max(0.2);
    ((current - start) / span).clamp(0.0, 1.0)
}
