use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager,
};

#[derive(Debug, Serialize, Deserialize)]
struct PageResult {
    ok: bool,
    status: u16,
    body: String,
}

/// Fetch a mynoise.net HTML page (used by the frontend to avoid CORS surprises
/// and to send a desktop-style User-Agent). The site returns public HTML so
/// no authentication is ever involved.
#[tauri::command]
async fn fetch_page(url: String) -> Result<PageResult, String> {
    let client = reqwest::Client::builder()
        .user_agent(
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 \
             (KHTML, like Gecko) Chrome/125.0 Safari/537.36 myNoisePlayer/0.2",
        )
        .build()
        .map_err(|e| e.to_string())?;

    let resp = client.get(&url).send().await.map_err(|e| e.to_string())?;
    let status = resp.status().as_u16();
    let ok = resp.status().is_success();
    let body = resp.text().await.unwrap_or_default();
    Ok(PageResult { ok, status, body })
}

/// Download a remote audio file and return the raw bytes to the frontend. The
/// frontend forwards these bytes into `AudioContext.decodeAudioData`.
#[tauri::command]
async fn fetch_audio(url: String) -> Result<Vec<u8>, String> {
    let client = reqwest::Client::builder()
        .build()
        .map_err(|e| e.to_string())?;
    let resp = client.get(&url).send().await.map_err(|e| e.to_string())?;
    if !resp.status().is_success() {
        return Err(format!("status {}", resp.status()));
    }
    let bytes = resp.bytes().await.map_err(|e| e.to_string())?;
    Ok(bytes.to_vec())
}

/// Resolve the default permanent-cache folder (%APPDATA%/mynoise-player/cache).
#[tauri::command]
fn default_cache_dir(app: AppHandle) -> Result<String, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("cache");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.to_string_lossy().to_string())
}

/// Write a single cached stem to disk. Path is already sanitised by the
/// frontend (see `bufferCache.ts`).
#[tauri::command]
async fn write_cache_file(path: String, bytes: Vec<u8>) -> Result<(), String> {
    let p = PathBuf::from(&path);
    if let Some(parent) = p.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    tokio::fs::write(&p, &bytes)
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
async fn read_cache_file(path: String) -> Result<Vec<u8>, String> {
    tokio::fs::read(&path).await.map_err(|e| e.to_string())
}

/// Recursive `du` on the cache directory — only called by Settings UI.
#[tauri::command]
fn cache_dir_size(path: String) -> Result<u64, String> {
    fn walk(p: &Path) -> u64 {
        let mut total = 0;
        let Ok(rd) = std::fs::read_dir(p) else {
            return 0;
        };
        for entry in rd.flatten() {
            let Ok(m) = entry.metadata() else { continue };
            if m.is_file() {
                total += m.len();
            } else if m.is_dir() {
                total += walk(&entry.path());
            }
        }
        total
    }
    let p = PathBuf::from(&path);
    if !p.exists() {
        return Ok(0);
    }
    Ok(walk(&p))
}

#[tauri::command]
fn cache_dir_clear(path: String, _scope: String) -> Result<u64, String> {
    // v0.2: "all" semantics; non-favourite filtering is handled by the
    // IndexedDB tier only (frontend knows favourite shortcodes).
    let p = PathBuf::from(&path);
    if !p.exists() {
        return Ok(0);
    }
    let before = cache_dir_size(path.clone()).unwrap_or(0);
    if let Ok(rd) = std::fs::read_dir(&p) {
        for entry in rd.flatten() {
            let _ = std::fs::remove_file(entry.path());
        }
    }
    Ok(before)
}

/// Open the given folder in the user's default file manager (Explorer on Windows).
#[tauri::command]
fn open_folder(path: String) -> Result<(), String> {
    open::that(&path).map_err(|e| e.to_string())
}

fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "show", "Show / Hide", true, None::<&str>)?;
    let play = MenuItem::with_id(app, "play", "Play / Pause", true, None::<&str>)?;
    let mini = MenuItem::with_id(app, "mini", "Toggle mini player", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &play, &mini, &quit])?;

    TrayIconBuilder::with_id("main")
        .menu(&menu)
        .tooltip("myNoise Player")
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.show();
                    let _ = w.set_focus();
                }
            }
            "play" => {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.emit("tray:toggle-play", ());
                }
            }
            "mini" => {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.emit("tray:toggle-mini", ());
                }
            }
            "quit" => {
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let tauri::tray::TrayIconEvent::Click { .. } = event {
                let app = tray.app_handle();
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.show();
                    let _ = w.set_focus();
                }
            }
        })
        .build(app)?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .invoke_handler(tauri::generate_handler![
            fetch_page,
            fetch_audio,
            default_cache_dir,
            write_cache_file,
            read_cache_file,
            cache_dir_size,
            cache_dir_clear,
            open_folder,
        ])
        .setup(|app| {
            let handle = app.handle().clone();
            if let Err(e) = build_tray(&handle) {
                eprintln!("tray init failed: {e}");
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
