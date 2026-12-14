use serde::Serialize;
use std::collections::hash_map::DefaultHasher;
use std::fs;
use std::hash::{Hash, Hasher};
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU16, Ordering};
use std::thread;
use std::time::Duration;

const AUDIO_PREFIX: &str = "https://raw.githubusercontent.com/Lightsky1356/TheHighWRLD/main/Audio/";
static PROXY_PORT: AtomicU16 = AtomicU16::new(0);

#[derive(Debug, Clone, Serialize)]
pub struct LocalTrack {
    pub path: String,
    pub file_name: String,
}

/// Phase 1 filesystem foundation: index local audio files without importing
/// them into any duplicate database. Metadata/playback arrive in Phase 4.
#[tauri::command]
pub fn scan_music_folder(path: String) -> Result<Vec<LocalTrack>, String> {
    let root = Path::new(&path);
    if !root.is_dir() {
        return Err("not a directory".into());
    }
    let mut tracks = Vec::new();
    for entry in fs::read_dir(root).map_err(|e| format!("read folder: {e}"))? {
        let entry = entry.map_err(|e| format!("read entry: {e}"))?;
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let ext = path
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or("")
            .to_ascii_lowercase();
        if !matches!(ext.as_str(), "mp3" | "m4a" | "aac" | "wav") {
            continue;
        }
        tracks.push(LocalTrack {
            file_name: path
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("")
                .to_string(),
            path: path.to_string_lossy().to_string(),
        });
    }
    tracks.sort_by(|a, b| a.file_name.cmp(&b.file_name));
    Ok(tracks)
}

pub fn proxy_port() -> u16 {
    PROXY_PORT.load(Ordering::Relaxed)
}

/// Local HTTP proxy for the site's GitHub-hosted audio. The first play caches
/// the file on disk; later plays and seeks are served locally with Range.
pub fn start_audio_proxy(cache_dir: PathBuf) -> Result<u16, String> {
    let listener = TcpListener::bind("127.0.0.1:0").map_err(|e| format!("bind audio proxy: {e}"))?;
    let port = listener
        .local_addr()
        .map_err(|e| format!("audio proxy address: {e}"))?
        .port();
    PROXY_PORT.store(port, Ordering::Relaxed);
    fs::create_dir_all(&cache_dir).map_err(|e| format!("create audio cache: {e}"))?;

    thread::spawn(move || {
        for stream in listener.incoming().flatten() {
            let dir = cache_dir.clone();
            let _ = thread::spawn(move || handle_stream(stream, dir));
        }
    });
    Ok(port)
}

fn handle_stream(mut stream: TcpStream, cache_dir: PathBuf) {
    let mut request = [0u8; 8192];
    let n = match stream.read(&mut request) {
        Ok(n) => n,
        Err(_) => return,
    };
    let text = String::from_utf8_lossy(&request[..n]);
    let first = text.lines().next().unwrap_or("");
    let mut parts = first.split_whitespace();
    let method = parts.next().unwrap_or("");
    let target = parts.next().unwrap_or("");
    if method != "GET" || !target.starts_with("/audio?url=") {
        let _ = stream.write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n");
        return;
    }
    let encoded = &target["/audio?url=".len()..];
    let url = match url_decode(encoded) {
        Some(url) => url,
        None => {
            let _ = stream.write_all(b"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n");
            return;
        }
    };
    if !url.starts_with(AUDIO_PREFIX) || !url.ends_with(".mp3") {
        let _ = stream.write_all(b"HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\n\r\n");
        return;
    }
    let path = cache_path(&cache_dir, &url);
    if !path.exists() {
        if download(&url, &path).is_err() {
            let _ = stream.write_all(b"HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\n\r\n");
            return;
        }
    }
    let bytes = match fs::read(&path) {
        Ok(bytes) => bytes,
        Err(_) => {
            let _ = stream.write_all(b"HTTP/1.1 500 Internal Server Error\r\nContent-Length: 0\r\n\r\n");
            return;
        }
    };
    let range = text.lines().find_map(|line| {
        let lower = line.to_ascii_lowercase();
        if lower.starts_with("range: bytes=") {
            let value = &line["Range: bytes=".len()..];
            let mut ends = value.splitn(2, '-');
            let start = ends.next()?.parse::<usize>().ok()?;
            let end = ends.next().and_then(|v| v.parse::<usize>().ok()).unwrap_or(bytes.len() - 1);
            Some((start.min(bytes.len() - 1), end.min(bytes.len() - 1)))
        } else {
            None
        }
    });

    if let Some((start, end)) = range {
        let slice = &bytes[start..=end];
        let header = format!(
            "HTTP/1.1 206 Partial Content\r\nContent-Type: audio/mpeg\r\nAccept-Ranges: bytes\r\nContent-Range: bytes {}-{}/{}\r\nContent-Length: {}\r\n\r\n",
            start,
            end,
            bytes.len(),
            slice.len()
        );
        let _ = stream.write_all(header.as_bytes());
        let _ = stream.write_all(slice);
    } else {
        let header = format!(
            "HTTP/1.1 200 OK\r\nContent-Type: audio/mpeg\r\nAccept-Ranges: bytes\r\nContent-Length: {}\r\n\r\n",
            bytes.len()
        );
        let _ = stream.write_all(header.as_bytes());
        let _ = stream.write_all(&bytes);
    }
    let _ = stream.flush();
}

fn url_decode(value: &str) -> Option<String> {
    let bytes = value.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            let hi = (bytes[i + 1] as char).to_digit(16)?;
            let lo = (bytes[i + 2] as char).to_digit(16)?;
            out.push((hi * 16 + lo) as u8);
            i += 3;
        } else {
            out.push(bytes[i]);
            i += 1;
        }
    }
    String::from_utf8(out).ok()
}

fn cache_path(cache_dir: &Path, url: &str) -> PathBuf {
    let mut hasher = DefaultHasher::new();
    url.hash(&mut hasher);
    cache_dir.join(format!("{:016x}.mp3", hasher.finish()))
}

fn download(url: &str, path: &Path) -> Result<(), String> {
    let response = ureq::get(url).call().map_err(|e| format!("download: {e}"))?;
    let partial = path.with_extension("part");
    let mut file = fs::File::create(&partial).map_err(|e| format!("create audio file: {e}"))?;
    let mut reader = response.into_reader();
    std::io::copy(&mut reader, &mut file).map_err(|e| format!("write audio file: {e}"))?;
    drop(file);
    fs::rename(&partial, path).map_err(|e| format!("store audio file: {e}"))
}

/// JS injected into the live site so its existing Audio element uses the local
/// cache. The site itself is not modified.
pub fn audio_patch_script(port: u16) -> String {
    format!(
        r#"(function(){{
  if (window.__thwAudioPatched) return;
  window.__thwAudioPatched = true;
  var desc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "src");
  if (!desc || !desc.set) return;
  var prefix = "{prefix}";
  var local = "http://127.0.0.1:{port}/audio?url=";
  Object.defineProperty(HTMLMediaElement.prototype, "src", {{
    configurable: true,
    enumerable: desc.enumerable,
    get: function(){{ return desc.get.call(this); }},
    set: function(value){{
      try {{
        var s = String(value);
        if (s.indexOf(prefix) === 0) value = local + encodeURIComponent(s);
      }} catch (e) {{}}
      return desc.set.call(this, value);
    }}
  }});
}})();"#,
        prefix = AUDIO_PREFIX,
        port = port
    )
}

pub fn patch_delay() -> Duration {
    Duration::from_millis(800)
}
