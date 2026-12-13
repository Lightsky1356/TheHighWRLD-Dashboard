use serde::Serialize;
use std::fs;
use std::path::Path;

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
