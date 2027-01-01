pub mod audio;
pub mod commands;
pub mod deeplink;
pub mod events;
pub mod filesystem;
pub mod logging;
pub mod notifications;
pub mod rpc;
pub mod settings;
pub mod titlebar;

use std::thread;
use std::time::Duration;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{Emitter, Manager, WindowEvent};

const APP_URL: &str = "https://thehighwrlddashboard.pages.dev/";

#[cfg(target_os = "windows")]
fn set_taskbar_app_id() {
    use windows::core::w;

    if let Err(error) = unsafe {
        windows::Win32::UI::Shell::SetCurrentProcessExplicitAppUserModelID(w!(
            "com.thehighwrld.dashboard.v2"
        ))
    } {
        log::warn!("could not set Windows taskbar identity: {error}");
    }
}

/// Bring the single window back from a minimise or a tray hide.
fn open_window<R: tauri::Runtime>(app: &tauri::AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
        let _ = app.emit(events::WINDOW_SHOWN, ());
    }
}

pub fn run() {
    logging::init();
    #[cfg(target_os = "windows")]
    set_taskbar_app_id();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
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
            rpc::initialize(app.handle().clone());

            if let Some(window) = app.get_webview_window("main") {
                if let Some(icon) = app.default_window_icon() {
                    if let Err(error) = window.set_icon(icon.clone()) {
                        log::warn!("could not apply the configured window icon: {error}");
                    }
                }
                // The shell shows the exact live THW site, as the Electron app did.
                if let Ok(url) = tauri::Url::parse(APP_URL) {
                    if let Err(error) = window.navigate(url) {
                        log::warn!("could not open live site: {error}");
                    }
                }
                // Patch the site's Audio element to use the Rust cache without
                // changing any deployed website code.
                let inject_script = format!(
                    "{}\n{}\n{}",
                    audio::audio_patch_script(audio_port),
                    notifications::native_bridge_script(),
                    titlebar::script()
                );
                let patched = window.clone();
                let first_script = inject_script.clone();
                thread::spawn(move || {
                    let mut reported = false;
                    let mut attempt = 0u32;
                    loop {
                        // Fast at startup, then periodic: a reload or an auth
                        // callback replaces the document, and the script is
                        // idempotent so re-running it simply restores the bar.
                        let wait = if attempt < 4 {
                            audio::patch_delay()
                        } else {
                            Duration::from_secs(3)
                        };
                        thread::sleep(wait);
                        if patched.eval(first_script.clone()).is_ok() && !reported {
                            log::info!("audio cache, notification bridge and title bar installed");
                            reported = true;
                        }
                        attempt = attempt.saturating_add(1);
                    }
                });
            }

            if let Some(icon) = app.default_window_icon().cloned() {
                let open_item =
                    MenuItem::with_id(app, "open", "Open TheHighWRLD Dashboard", true, None::<&str>)?;
                let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
                let tray_menu = Menu::with_items(
                    app,
                    &[&open_item, &PredefinedMenuItem::separator(app)?, &quit_item],
                )?;

                let _tray = TrayIconBuilder::with_id("main")
                    .icon(icon)
                    .tooltip("TheHighWRLD Dashboard")
                    .menu(&tray_menu)
                    // Left click restores the window; right click opens this menu.
                    .show_menu_on_left_click(false)
                    .on_menu_event(|app, event| match event.id().as_ref() {
                        "open" => open_window(app),
                        "quit" => app.exit(0),
                        _ => {}
                    })
                    .on_tray_icon_event(|tray, event| {
                        let opens = matches!(
                            event,
                            TrayIconEvent::Click {
                                button: MouseButton::Left,
                                button_state: MouseButtonState::Up,
                                ..
                            } | TrayIconEvent::DoubleClick {
                                button: MouseButton::Left,
                                ..
                            }
                        );
                        if opens {
                            open_window(tray.app_handle());
                        }
                    })
                    .build(app)?;
            }

            // Tauri has no Minimize WindowEvent. Watch the real window state so
            // the native Windows button produces the same notice as hiding.
            let watcher = app.handle().clone();
            thread::spawn(move || {
                let mut was_minimized = false;
                loop {
                    thread::sleep(Duration::from_millis(500));
                    let Some(window) = watcher.get_webview_window("main") else {
                        continue;
                    };
                    let minimized = window.is_minimized().unwrap_or(false);
                    if minimized && !was_minimized {
                        notifications::show_tray_notice(&watcher);
                    }
                    was_minimized = minimized;
                }
            });

            // Windows protocol registration (current user only, no admin).
            if let Ok(exe) = std::env::current_exe() {
                if let Err(error) = deeplink::register(&exe) {
                    log::warn!("could not register thehighwrld protocol: {error}");
                }
            }
            let launch_args: Vec<String> = std::env::args().collect();
            deeplink::open_from_args(app.handle(), &launch_args);

            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "discord-auth" {
                    return;
                }
                api.prevent_close();
                let _ = window.hide();
                let _ = window.emit(events::WINDOW_HIDDEN, ());
                notifications::show_tray_notice(&window.app_handle());
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::app_version,
            commands::win_minimize,
            commands::win_maximize,
            commands::win_close,
            commands::win_back,
            commands::win_forward,
            commands::win_reload,
            settings::get_settings,
            settings::set_setting,
            audio::scan_music_folder,
            notifications::notify
        ])
        .run(tauri::generate_context!())
        .expect("failed to run TheHighWRLD Dashboard");
}
