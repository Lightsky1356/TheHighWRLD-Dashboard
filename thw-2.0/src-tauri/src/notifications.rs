use crate::events;
use serde::Serialize;
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{AppHandle, Emitter};

/// Injected into the live site by the shell. The site is not modified; this
/// only gives its existing notification UI a way to reach native Windows
/// toasts from inside the WebView.
pub fn native_bridge_script() -> &'static str {
    r#"(function(){
  if (window.thwNotifyNative) return;
  window.thwNotifyNative = function(title, body){
    try {
      return window.__TAURI_INTERNALS__.invoke('plugin:notification|notify', {
        options: {
          title: String(title || 'TheHighWRLD Dashboard'),
          body: String(body || '')
        }
      });
    } catch (e) { return Promise.reject(e); }
  };
})();"#
}

#[derive(Debug, Clone, Serialize)]
pub struct Notice {
    pub title: String,
    pub body: String,
}

/// One tray notice per launch. The Electron app behaved the same way: people
/// only need to be told once where the window went and how to leave it.
static TRAY_NOTICE_SHOWN: AtomicBool = AtomicBool::new(false);

/// A real Windows notification for minimise / close-to-tray. The live site's
/// own notifications stay in the page; this one is pure native shell.
/// Uses frontend invoke instead of Tauri plugin.
pub fn show_tray_notice(app: &AppHandle) {
    if TRAY_NOTICE_SHOWN.swap(true, Ordering::SeqCst) {
        return;
    }
    let _ = app.emit(events::NOTIFICATION, Notice {
        title: "TheHighWRLD Dashboard".to_string(),
        body: "It's in the tray by the clock. Right-click the tray icon to open the app or to quit.".to_string(),
    });
}

/// Events are consumed by the React notification subsystem. Native Windows
/// toasts are delivered through the frontend invoke approach.
#[tauri::command]
pub fn notify(app: AppHandle, title: String, body: String) -> Result<(), String> {
    // Use frontend invoke for notification (no Tauri plugin needed).
    // The frontend will handle showing the notification via the injected script.
    let _ = app.emit(events::NOTIFICATION, Notice { title, body });
    Ok(())
}
