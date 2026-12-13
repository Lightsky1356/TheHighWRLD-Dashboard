use crate::events;
use serde::Serialize;
use tauri::{AppHandle, Emitter};

#[derive(Debug, Clone, Serialize)]
pub struct Notice {
    pub title: String,
    pub body: String,
}

/// Events are consumed by the React notification subsystem. Native Windows
/// toasts are delivered through tauri-plugin-notification from the frontend.
#[tauri::command]
pub fn notify(app: AppHandle, title: String, body: String) -> Result<(), String> {
    app.emit(events::NOTIFICATION, Notice { title, body })
        .map_err(|e| e.to_string())
}
