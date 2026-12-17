use crate::{events, notifications};
use tauri::{AppHandle, Emitter, Window};

/// Real package version, never hard-coded in the frontend.
#[tauri::command]
pub fn app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[tauri::command(rename = "win-minimize")]
pub fn win_minimize(app: AppHandle, window: Window) -> Result<(), String> {
    window.minimize().map_err(|e| e.to_string())?;
    notifications::show_tray_notice(&app);
    Ok(())
}

#[tauri::command(rename = "win-maximize")]
pub fn win_maximize(window: Window) -> Result<(), String> {
    let full = window.is_fullscreen().unwrap_or(false);
    window.set_fullscreen(!full).map_err(|e| e.to_string())
}

/// The title bar uses the webview's real history, not a made-up route stack.
#[tauri::command(rename = "win-back")]
pub fn win_back(window: tauri::WebviewWindow) -> Result<(), String> {
    window.eval("history.back()").map_err(|e| e.to_string())
}

#[tauri::command(rename = "win-forward")]
pub fn win_forward(window: tauri::WebviewWindow) -> Result<(), String> {
    window.eval("history.forward()").map_err(|e| e.to_string())
}

#[tauri::command(rename = "win-reload")]
pub fn win_reload(window: tauri::WebviewWindow) -> Result<(), String> {
    window.reload().map_err(|e| e.to_string())
}

/// Close hides to the tray; the tray icon or a second instance restores it.
#[tauri::command(rename = "win-close")]
pub fn win_close(app: AppHandle, window: Window) -> Result<(), String> {
    window.hide().map_err(|e| e.to_string())?;
    notifications::show_tray_notice(&app);
    app.emit(events::WINDOW_HIDDEN, ())
        .map_err(|e| e.to_string())
}
