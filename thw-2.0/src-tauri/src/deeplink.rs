//! Windows custom-protocol support without a third-party plugin.
//!
//! Registers `thehighwrld://` for the current user only (no admin rights) and
//! turns a launch argument into a navigation inside the single app window.
//! Nothing about the site or its data changes: the scheme just opens a page
//! that already exists on the live dashboard.

use std::path::Path;
use tauri::{AppHandle, Manager};

const SCHEME: &str = "thehighwrld";
const SITE: &str = "https://thehighwrlddashboard.pages.dev/";

/// Register HKCU\Software\Classes\thehighwrld so Windows opens the EXE for
/// thehighwrld:// links. Best effort: a refusal must not stop the app.
pub fn register(exe: &Path) -> Result<(), String> {
    use winreg::enums::HKEY_CURRENT_USER;
    use winreg::RegKey;

    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let (class, _) = hkcu
        .create_subkey(format!("Software\\Classes\\{SCHEME}"))
        .map_err(|e| format!("protocol key: {e}"))?;
    class
        .set_value("", &"URL:TheHighWRLD Dashboard")
        .map_err(|e| format!("protocol description: {e}"))?;
    class
        .set_value("URL Protocol", &"")
        .map_err(|e| format!("protocol marker: {e}"))?;
    let (command, _) = class
        .create_subkey("shell\\open\\command")
        .map_err(|e| format!("protocol command key: {e}"))?;
    command
        .set_value("", &format!("\"{}\" \"%1\"", exe.display()))
        .map_err(|e| format!("protocol command: {e}"))?;
    Ok(())
}

fn decode(value: &str) -> String {
    let bytes = value.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            let hex = |b: u8| (b as char).to_digit(16);
            if let (Some(hi), Some(lo)) = (hex(bytes[i + 1]), hex(bytes[i + 2])) {
                out.push((hi * 16 + lo) as u8);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Map `thehighwrld://open/<page>` to a live-site URL. Pages are limited to
/// known route characters so a link can never inject an arbitrary URL.
pub fn site_url(argument: &str) -> Option<String> {
    let rest = argument.strip_prefix(&format!("{SCHEME}://"))?.trim_end_matches('/');
    let (kind, value) = match rest.split_once('/') {
        Some((kind, value)) => (kind, value),
        None => (rest, ""),
    };
    match kind {
        "" => Some(SITE.to_string()),
        "open" => {
            let raw = decode(value);
            let path: String = raw
                .trim_start_matches('/')
                .chars()
                .filter(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '@'))
                .collect();
            if path.is_empty() {
                Some(SITE.to_string())
            } else {
                Some(format!("{SITE}{}", path))
            }
        }
        _ => None,
    }
}

/// Apply the first valid deep-link argument to the existing window.
pub fn open_from_args(app: &AppHandle, args: &[String]) {
    for argument in args {
        if let Some(url) = site_url(argument) {
            if let Ok(parsed) = tauri::Url::parse(&url) {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.navigate(parsed);
                    let _ = window.show();
                    let _ = window.unminimize();
                    let _ = window.set_focus();
                }
            }
            break;
        }
    }
}
