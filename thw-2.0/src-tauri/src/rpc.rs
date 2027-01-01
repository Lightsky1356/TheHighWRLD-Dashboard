use discord_rich_presence::{
    activity::{Activity, ActivityType, Assets, Timestamps},
    DiscordIpc, DiscordIpcClient,
};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::sync::mpsc::{self, Receiver, RecvTimeoutError};
use std::thread;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Listener};

const DISCORD_CLIENT_ID: &str = "1533294159039827988";
const DRP_COMMAND: &str = "drp-command";
const DRP_EVENT: &str = "drp-event";
const RETRY_DELAY: Duration = Duration::from_secs(5);

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
struct PresenceStatus {
    enabled: bool,
    connected: bool,
    logged_in: bool,
    available: bool,
    error: Option<String>,
    client_id: String,
}

#[derive(Debug, Deserialize)]
struct Request {
    id: u64,
    action: String,
    #[serde(default)]
    args: Value,
}

enum Command {
    Status { id: u64 },
    SetEnabled { id: u64, enabled: bool },
    SetActivity { id: u64, activity: Value },
    Clear { id: u64 },
}

struct RpcState {
    enabled: bool,
    client: Option<DiscordIpcClient>,
    activity: Option<Value>,
    error: Option<String>,
    retry_at: Instant,
}

impl RpcState {
    fn new() -> Self {
        Self {
            enabled: false,
            client: None,
            activity: None,
            error: None,
            retry_at: Instant::now(),
        }
    }

    fn status(&self) -> PresenceStatus {
        PresenceStatus {
            enabled: self.enabled,
            connected: self.client.is_some(),
            logged_in: self.client.is_some(),
            available: true,
            error: self.error.clone(),
            client_id: DISCORD_CLIENT_ID.to_string(),
        }
    }
}

pub fn initialize(app: AppHandle) {
    let (sender, receiver) = mpsc::channel();
    let worker_app = app.clone();
    thread::spawn(move || run_worker(worker_app, receiver));

    let response_app = app.clone();
    app.listen(DRP_COMMAND, move |event| {
        let request = match serde_json::from_str::<Request>(event.payload()) {
            Ok(request) => request,
            Err(error) => {
                log::warn!("Ignoring malformed Discord presence command: {error}");
                return;
            }
        };
        let id = request.id;
        let command = match request.action.as_str() {
            "status" => Command::Status { id },
            "setEnabled" => match request.args.get("enabled").and_then(Value::as_bool) {
                Some(enabled) => Command::SetEnabled { id, enabled },
                None => {
                    emit_error(
                        &response_app,
                        id,
                        "Missing boolean enabled value".to_string(),
                    );
                    return;
                }
            },
            "setActivity" => match request.args.get("activity") {
                Some(activity) => Command::SetActivity {
                    id,
                    activity: activity.clone(),
                },
                None => {
                    emit_error(&response_app, id, "Missing activity payload".to_string());
                    return;
                }
            },
            "clear" => Command::Clear { id },
            action => {
                emit_error(
                    &response_app,
                    id,
                    format!("Unknown Discord presence action: {action}"),
                );
                return;
            }
        };
        if let Err(error) = sender.send(command) {
            emit_error(
                &response_app,
                id,
                format!("Discord presence worker stopped: {error}"),
            );
        }
    });
}

fn run_worker(app: AppHandle, receiver: Receiver<Command>) {
    let mut state = RpcState::new();
    loop {
        match receiver.recv_timeout(Duration::from_secs(1)) {
            Ok(command) => handle_command(&app, &mut state, command),
            Err(RecvTimeoutError::Timeout) => {
                if state.enabled && state.client.is_none() && Instant::now() >= state.retry_at {
                    let previous = state.status();
                    connect_if_due(&mut state);
                    publish_status_if_changed(&app, &previous, &state);
                }
            }
            Err(RecvTimeoutError::Disconnected) => break,
        }
    }
}

fn handle_command(app: &AppHandle, state: &mut RpcState, command: Command) {
    let previous = state.status();
    let (id, result) = match command {
        Command::Status { id } => {
            connect_if_due(state);
            (id, Ok(json!(state.status())))
        }
        Command::SetEnabled { id, enabled } => {
            state.enabled = enabled;
            if enabled {
                connect_if_due(state);
            } else {
                state.activity = None;
                disconnect(state);
                state.error = None;
            }
            (id, Ok(json!(state.status())))
        }
        Command::SetActivity { id, activity } => {
            if build_activity(&activity).is_some() {
                state.activity = Some(activity);
            } else {
                state.activity = None;
            }
            if state.enabled {
                let connected_now = connect_if_due(state);
                let result = if state.client.is_some() && !connected_now {
                    apply_activity(state)
                } else {
                    Ok(Value::Null)
                };
                if let Err(error) = &result {
                    disconnect_with_error(state, error.clone());
                    emit_event_error(app, error);
                }
                (id, result)
            } else {
                (id, Ok(Value::Null))
            }
        }
        Command::Clear { id } => {
            state.activity = None;
            let result = state
                .client
                .as_mut()
                .map(|client| client.clear_activity().map_err(|error| error.to_string()))
                .transpose()
                .map(|_| Value::Null);
            if let Err(error) = &result {
                disconnect_with_error(state, error.clone());
                emit_event_error(app, error);
            }
            (id, result)
        }
    };

    publish_status_if_changed(app, &previous, state);
    match result {
        Ok(value) => emit_success(app, id, value),
        Err(error) => emit_error(app, id, error),
    }
}

fn connect_if_due(state: &mut RpcState) -> bool {
    if state.enabled && state.client.is_none() && Instant::now() >= state.retry_at {
        if connect(state) {
            if let Err(error) = apply_activity(state) {
                disconnect_with_error(state, error);
            }
            return true;
        }
    }
    false
}

fn connect(state: &mut RpcState) -> bool {
    if !state.enabled || state.client.is_some() || Instant::now() < state.retry_at {
        return false;
    }
    state.retry_at = Instant::now() + RETRY_DELAY;

    let mut client = DiscordIpcClient::new(DISCORD_CLIENT_ID);
    match client.connect() {
        Ok(()) => {
            state.error = None;
            state.client = Some(client);
            true
        }
        Err(error) => {
            state.error = Some(format!(
                "Could not connect to the Discord desktop app: {error}"
            ));
            false
        }
    }
}

fn apply_activity(state: &mut RpcState) -> Result<Value, String> {
    let Some(activity) = state.activity.as_ref().and_then(build_activity) else {
        if let Some(client) = state.client.as_mut() {
            client.clear_activity().map_err(|error| error.to_string())?;
        }
        return Ok(Value::Null);
    };

    if let Some(client) = state.client.as_mut() {
        client
            .set_activity(activity)
            .map_err(|error| error.to_string())?;
    }
    Ok(Value::Null)
}

fn disconnect(state: &mut RpcState) {
    if let Some(mut client) = state.client.take() {
        if let Err(error) = client.clear_activity() {
            log::warn!("Could not clear Discord activity while disabling presence: {error}");
        }
        if let Err(error) = client.close() {
            log::warn!("Could not close Discord IPC while disabling presence: {error}");
        }
    }
}

fn disconnect_with_error(state: &mut RpcState, error: String) {
    disconnect(state);
    state.error = Some(format!("Discord Rich Presence failed: {error}"));
    state.retry_at = Instant::now() + RETRY_DELAY;
}

fn build_activity(payload: &Value) -> Option<Activity<'static>> {
    let title = payload.get("title")?.as_str()?.trim();
    if title.is_empty() {
        return None;
    }

    let artist = payload
        .get("artist")
        .and_then(Value::as_str)
        .filter(|value| !value.trim().is_empty())
        .unwrap_or("Juice WRLD");
    let album = payload
        .get("album")
        .and_then(Value::as_str)
        .filter(|value| !value.trim().is_empty());
    let paused = payload
        .get("paused")
        .and_then(Value::as_bool)
        .unwrap_or(false);

    let mut assets = Assets::new().large_image(
        payload
            .get("cover")
            .and_then(Value::as_str)
            .filter(|cover| cover.starts_with("https://"))
            .unwrap_or("fenty")
            .to_string(),
    );
    if let Some(album) = album {
        assets = assets.large_text(album.to_string());
    }
    if paused {
        assets = assets.small_image("pause").small_text("Paused");
    }

    let mut activity = Activity::new()
        .name("TheHighWRLD Dashboard")
        .activity_type(ActivityType::Listening)
        .details(title.to_string())
        .state(artist.to_string())
        .assets(assets);

    if let Some(started_at) = payload
        .get("startedAt")
        .and_then(Value::as_i64)
        .filter(|timestamp| *timestamp > 0)
    {
        let mut timestamps = Timestamps::new().start(started_at.saturating_mul(1000));
        if !paused {
            if let Some(duration) = payload
                .get("duration")
                .and_then(Value::as_i64)
                .filter(|duration| *duration > 0)
            {
                timestamps =
                    timestamps.end(started_at.saturating_add(duration).saturating_mul(1000));
            }
        }
        activity = activity.timestamps(timestamps);
    }

    Some(activity)
}

fn publish_status_if_changed(app: &AppHandle, previous: &PresenceStatus, state: &RpcState) {
    let status = state.status();
    if status != *previous {
        if let Err(error) = app.emit_to(
            "main",
            DRP_EVENT,
            json!({ "type": "status", "status": status }),
        ) {
            log::warn!("Could not publish Discord presence status: {error}");
        }
        if let Some(message) = state.error.as_deref() {
            emit_event_error(app, message);
        }
    }
}

fn emit_success(app: &AppHandle, id: u64, result: Value) {
    emit_response(app, json!({ "id": id, "ok": true, "result": result }));
}

fn emit_error(app: &AppHandle, id: u64, error: String) {
    emit_event_error(app, &error);
    emit_response(app, json!({ "id": id, "ok": false, "error": error }));
}

fn emit_event_error(app: &AppHandle, message: &str) {
    if let Err(error) = app.emit_to(
        "main",
        DRP_EVENT,
        json!({ "type": "error", "message": message }),
    ) {
        log::warn!("Could not publish Discord presence error: {error}");
    }
}

fn emit_response(app: &AppHandle, payload: Value) {
    if let Err(error) = app.emit_to("main", DRP_EVENT, payload) {
        log::warn!("Could not send Discord presence response: {error}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn activity_maps_track_metadata_and_playback_timestamps() {
        let activity = build_activity(&json!({
            "title": "Lucid Dreams",
            "artist": "Juice WRLD",
            "album": "Goodbye & Good Riddance",
            "cover": "https://example.com/cover.jpg",
            "duration": 240,
            "startedAt": 1_700_000_000,
            "paused": false
        }))
        .expect("valid track should produce an activity");
        let value = serde_json::to_value(activity).expect("activity should serialize");

        assert_eq!(value["details"], "Lucid Dreams");
        assert_eq!(value["state"], "Juice WRLD");
        assert_eq!(value["assets"]["large_text"], "Goodbye & Good Riddance");
        assert_eq!(value["timestamps"]["start"], 1_700_000_000_000i64);
        assert_eq!(value["timestamps"]["end"], 1_700_000_240_000i64);
        assert_eq!(
            value["assets"]["large_image"],
            "https://example.com/cover.jpg"
        );
    }

    #[test]
    fn paused_activity_has_no_end_time_and_empty_titles_are_ignored() {
        let activity = build_activity(&json!({
            "title": "Lucid Dreams",
            "duration": 240,
            "startedAt": 1_700_000_000,
            "paused": true
        }))
        .expect("valid paused track should produce an activity");
        let value = serde_json::to_value(activity).expect("activity should serialize");

        assert_eq!(value["details"], "Lucid Dreams");
        assert_eq!(value["state"], "Juice WRLD");
        assert!(value["assets"].get("large_text").is_none());
        assert_eq!(value["assets"]["small_image"], "pause");
        assert!(value["timestamps"].get("end").is_none());
        assert!(build_activity(&json!({ "title": " " })).is_none());
    }
}
