use std::path::PathBuf;
use tauri::{AppHandle, Manager};

/// App-owned settings live in the OS app-data directory. No duplicate DB.
pub fn app_data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map_err(|e| format!("app data directory: {e}"))
}
