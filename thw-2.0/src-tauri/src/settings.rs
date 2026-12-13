use crate::filesystem;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::fs;
use tauri::AppHandle;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub theme: String,
    pub mode: String,
    pub language: String,
    pub moving_colors: bool,
    pub blobs_enabled: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            theme: "default".into(),
            mode: "glass".into(),
            language: "en".into(),
            moving_colors: true,
            blobs_enabled: true,
        }
    }
}

fn file(app: &AppHandle) -> Result<std::path::PathBuf, String> {
    Ok(filesystem::app_data_dir(app)?.join("settings.json"))
}

fn read(app: &AppHandle) -> Result<AppSettings, String> {
    let path = file(app)?;
    if !path.exists() {
        return Ok(AppSettings::default());
    }
    let raw = fs::read_to_string(path).map_err(|e| format!("read settings: {e}"))?;
    serde_json::from_str(&raw).map_err(|e| format!("parse settings: {e}"))
}

fn write(app: &AppHandle, settings: &AppSettings) -> Result<(), String> {
    let path = file(app)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("create settings dir: {e}"))?;
    }
    let raw = serde_json::to_string_pretty(settings).map_err(|e| format!("encode settings: {e}"))?;
    fs::write(path, raw).map_err(|e| format!("write settings: {e}"))
}

#[tauri::command]
pub fn get_settings(app: AppHandle) -> Result<AppSettings, String> {
    read(&app)
}

#[tauri::command]
pub fn set_setting(app: AppHandle, key: String, value: Value) -> Result<AppSettings, String> {
    let mut settings = read(&app)?;
    match key.as_str() {
        "theme" => settings.theme = value.as_str().unwrap_or("default").to_string(),
        "mode" => {
            let mode = value.as_str().unwrap_or("glass");
            settings.mode = if mode == "dark" { "dark" } else { "glass" }.to_string();
        }
        "language" => settings.language = value.as_str().unwrap_or("en").to_string(),
        "movingColors" => settings.moving_colors = value.as_bool().unwrap_or(true),
        "blobsEnabled" => settings.blobs_enabled = value.as_bool().unwrap_or(true),
        other => return Err(format!("unknown setting: {other}")),
    }
    write(&app, &settings)?;
    Ok(settings)
}
