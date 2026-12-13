use serde::Serialize;
use serde_json::Value;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;

const DISCORD_CLIENT_ID: &str = "1533294159039827988";

static ENABLED: AtomicBool = AtomicBool::new(false);
static ACTIVITY: Mutex<Option<Value>> = Mutex::new(None);

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PresenceStatus {
    pub enabled: bool,
    pub connected: bool,
    pub logged_in: bool,
    pub available: bool,
    pub error: Option<String>,
    pub client_id: String,
}

#[tauri::command]
pub fn drp_status() -> PresenceStatus {
    PresenceStatus {
        enabled: ENABLED.load(Ordering::Relaxed),
        connected: false,
        logged_in: false,
        available: false,
        error: Some("Discord presence is wired but not connected in Phase 1".into()),
        client_id: DISCORD_CLIENT_ID.to_string(),
    }
}

#[tauri::command]
pub fn drp_set_enabled(enabled: bool) -> PresenceStatus {
    ENABLED.store(enabled, Ordering::Relaxed);
    drp_status()
}

#[tauri::command]
pub fn drp_set_activity(activity: Value) -> Result<(), String> {
    let mut current = ACTIVITY.lock().map_err(|e| e.to_string())?;
    *current = Some(activity);
    Ok(())
}

#[tauri::command]
pub fn drp_clear() -> Result<(), String> {
    let mut current = ACTIVITY.lock().map_err(|e| e.to_string())?;
    *current = None;
    Ok(())
}
