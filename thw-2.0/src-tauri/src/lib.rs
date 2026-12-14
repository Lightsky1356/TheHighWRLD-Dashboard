pub mod audio;
pub mod commands;
pub mod events;
pub mod filesystem;
pub mod logging;
pub mod notifications;
pub mod rpc;
pub mod settings;

use std::thread;
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{Emitter, Manager, WindowEvent};

const APP_URL: &str = "https://thehighwrlddashboard.pages.dev/";

pub fn run() {
    logging::init();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.set_focus();
                let _ = app.emit(events::WINDOW_SHOWN, ());
            }
        }))
        .setup(|app| {
            // Rust-side audio cache: the first play downloads, all later plays
            // and seeks come from disk through a loopback Range server.
            let cache_dir = app
                .path()
                .app_data_dir()
                .map_err(|e| format!("app data directory: {e}"))?
                .join("audio-cache");
            let audio_port = audio::start_audio_proxy(cache_dir)?;
            log::info!("audio cache proxy on port {audio_port}");

            if let Some(window) = app.get_webview_window("main") {
                // The 2.0 shell shows the exact live THW site, as the Electron app did.
                if let Ok(url) = tauri::Url::parse(APP_URL) {
                    if let Err(error) = window.navigate(url) {
                        log::warn!("could not open live site: {error}");
                    }
                }
                // Patch the site's Audio element to use the Rust cache without
                // changing any deployed website code.
                let patched = window.clone();
                thread::spawn(move || {
                    let script = audio::audio_patch_script(audio_port);
                    for _ in 0..20 {
                        thread::sleep(audio::patch_delay());
                        if patched.eval(script.clone()).is_ok() {
                            log::info!("audio cache patch installed");
                            break;
                        }
                    }
                });
            }

            if let Some(icon) = app.default_window_icon().cloned() {
                let _tray = TrayIconBuilder::with_id("main")
                    .icon(icon)
                    .tooltip("TheHighWRLD 2.0")
                    .on_tray_icon_event(|tray, event| {
                        if let TrayIconEvent::Click {
                            button: MouseButton::Left,
                            button_state: MouseButtonState::Up,
                            ..
                        } = event
                        {
                            let handle = tray.app_handle();
                            if let Some(window) = handle.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                                let _ = handle.emit(events::WINDOW_SHOWN, ());
                            }
                        }
                    })
                    .build(app)?;
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
                let _ = window.emit(events::WINDOW_HIDDEN, ());
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::app_version,
            commands::win_minimize,
            commands::win_maximize,
            commands::win_close,
            settings::get_settings,
            settings::set_setting,
            audio::scan_music_folder,
            notifications::notify,
            rpc::drp_status,
            rpc::drp_set_enabled,
            rpc::drp_set_activity,
            rpc::drp_clear
        ])
        .run(tauri::generate_context!())
        .expect("failed to run TheHighWRLD 2.0");
}
