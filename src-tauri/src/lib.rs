use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    AppHandle, Emitter, LogicalPosition, LogicalSize, Manager, State, WindowEvent,
};

/// Directories the frontend is allowed to read/write/clear. Seeded with
/// the default app-data cache folder on startup and extended by the
/// user via `register_cache_dir` whenever they pick a custom folder via
/// the Tauri dialog. No other paths are ever touched.
#[derive(Default)]
struct AllowedRoots(Mutex<HashSet<PathBuf>>);

fn canonicalize_or_self(p: &Path) -> PathBuf {
    std::fs::canonicalize(p).unwrap_or_else(|_| p.to_path_buf())
}

/// Verify `requested` lives inside one of the roots registered in
/// `AllowedRoots`. Canonicalises both sides so `..` / symlink tricks
/// can't escape the registered prefix.
fn ensure_inside_roots(roots: &State<'_, AllowedRoots>, requested: &Path) -> Result<PathBuf, String> {
    let canon = canonicalize_or_self(requested);
    let guard = roots.0.lock().map_err(|_| "allowed-roots poisoned".to_string())?;
    for root in guard.iter() {
        let root_canon = canonicalize_or_self(root);
        if canon.starts_with(&root_canon) {
            return Ok(canon);
        }
    }
    Err(format!(
        "path {} is outside the registered cache roots",
        canon.display()
    ))
}

/// Verify that `requested` is a descendant of a registered root *before*
/// creating any directories for it. Works on a path whose tail may not
/// yet exist: walks up from `requested` to the first ancestor that does
/// exist, canonicalises it, and confirms the ancestor lies inside a
/// registered root. Used by `write_cache_file` so a malicious / buggy
/// caller cannot force `std::fs::create_dir_all` to materialise empty
/// directories outside the cache sandbox before the full-path check
/// rejects the write.
fn ensure_parent_inside_roots(
    roots: &State<'_, AllowedRoots>,
    requested: &Path,
) -> Result<(), String> {
    let mut probe: &Path = requested;
    let existing = loop {
        if probe.exists() {
            break probe;
        }
        match probe.parent() {
            Some(p) if !p.as_os_str().is_empty() => probe = p,
            _ => return Err("path has no existing ancestor".to_string()),
        }
    };
    let canon = canonicalize_or_self(existing);
    let guard = roots.0.lock().map_err(|_| "allowed-roots poisoned".to_string())?;
    for root in guard.iter() {
        let root_canon = canonicalize_or_self(root);
        if canon.starts_with(&root_canon) {
            return Ok(());
        }
    }
    Err(format!(
        "path {} is outside the registered cache roots",
        canon.display()
    ))
}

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

/// Resolve the default permanent-cache folder (%APPDATA%/mynoise-player/cache)
/// and register it as an allowed root.
#[tauri::command]
fn default_cache_dir(app: AppHandle, roots: State<'_, AllowedRoots>) -> Result<String, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("cache");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    roots
        .0
        .lock()
        .map_err(|_| "allowed-roots poisoned".to_string())?
        .insert(canonicalize_or_self(&dir));
    Ok(dir.to_string_lossy().to_string())
}

/// Register a user-picked folder as an allowed cache root. Must be
/// called before any read/write/clear against that folder — the
/// frontend invokes this right after the directory-picker dialog
/// returns.
#[tauri::command]
fn register_cache_dir(path: String, roots: State<'_, AllowedRoots>) -> Result<(), String> {
    let p = PathBuf::from(&path);
    std::fs::create_dir_all(&p).map_err(|e| e.to_string())?;
    roots
        .0
        .lock()
        .map_err(|_| "allowed-roots poisoned".to_string())?
        .insert(canonicalize_or_self(&p));
    Ok(())
}

/// Write a single cached stem to disk. The path must live under one of
/// the roots registered via `default_cache_dir` or `register_cache_dir`
/// — otherwise the command fails without touching the filesystem.
#[tauri::command]
async fn write_cache_file(
    path: String,
    bytes: Vec<u8>,
    roots: State<'_, AllowedRoots>,
) -> Result<(), String> {
    let requested = PathBuf::from(&path);
    // Validate the *existing* ancestor against the roots first — that
    // way a caller that names a path outside the sandbox can never
    // make us `create_dir_all` bogus directories on their behalf.
    ensure_parent_inside_roots(&roots, &requested)?;
    if let Some(parent) = requested.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    // After materialising the directory tree, re-run the stricter check
    // on the full canonicalised path — symlinks / concurrent rename
    // attacks cannot have turned a validated parent into an escape.
    ensure_inside_roots(&roots, &requested)?;
    tokio::fs::write(&requested, &bytes)
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
async fn read_cache_file(
    path: String,
    roots: State<'_, AllowedRoots>,
) -> Result<Vec<u8>, String> {
    let requested = PathBuf::from(&path);
    ensure_inside_roots(&roots, &requested)?;
    tokio::fs::read(&requested).await.map_err(|e| e.to_string())
}

/// Recursive `du` on the cache directory — only called by Settings UI.
/// Refuses any path that isn't a registered cache root.
#[tauri::command]
fn cache_dir_size(path: String, roots: State<'_, AllowedRoots>) -> Result<u64, String> {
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
    ensure_inside_roots(&roots, &p)?;
    Ok(walk(&p))
}

/// Clear cached stems under `path`. Honours `scope`:
///   * `"all"`           — wipe every file in the cache root.
///   * `"nonFavourite"`  — keep every file whose sanitised name contains
///     any token from `keep_shortcodes` (frontend passes the shortcodes
///     of the user's favourite generators), delete the rest.
/// `keep_shortcodes` may be empty for `"all"` scope. The previous
/// implementation accepted `_scope` unused, which silently deleted
/// favourites when the UI requested the "non-favourite" sweep.
#[tauri::command]
fn cache_dir_clear(
    path: String,
    scope: String,
    keep_shortcodes: Option<Vec<String>>,
    roots: State<'_, AllowedRoots>,
) -> Result<u64, String> {
    let p = PathBuf::from(&path);
    if !p.exists() {
        return Ok(0);
    }
    ensure_inside_roots(&roots, &p)?;
    let before = walk_size(&p);
    let keep: Vec<String> = keep_shortcodes
        .unwrap_or_default()
        .into_iter()
        .filter(|s| !s.is_empty())
        .collect();
    if let Ok(rd) = std::fs::read_dir(&p) {
        for entry in rd.flatten() {
            let name = entry.file_name().to_string_lossy().to_string();
            // Stem filenames are produced by the frontend `sanitise()`
            // helper — URLs like `https://mynoise.net/Data/RAIN/0a.ogg`
            // become `https___mynoise_net_Data_RAIN_0a_ogg`. Shortcode
            // is delimited by underscores, so `_SHORTCODE_` is an
            // unambiguous match.
            let keep_this = scope == "nonFavourite"
                && keep.iter().any(|sc| name.contains(&format!("_{sc}_")));
            if keep_this {
                continue;
            }
            let _ = std::fs::remove_file(entry.path());
        }
    }
    Ok(before)
}

fn walk_size(p: &Path) -> u64 {
    let mut total = 0;
    let Ok(rd) = std::fs::read_dir(p) else {
        return 0;
    };
    for entry in rd.flatten() {
        let Ok(m) = entry.metadata() else { continue };
        if m.is_file() {
            total += m.len();
        } else if m.is_dir() {
            total += walk_size(&entry.path());
        }
    }
    total
}

/// Open the given folder in the user's default file manager. Only the
/// registered cache roots are allowed — we'd rather refuse than turn
/// this into a generic "open arbitrary path" command.
#[tauri::command]
fn open_folder(path: String, roots: State<'_, AllowedRoots>) -> Result<(), String> {
    let p = PathBuf::from(&path);
    ensure_inside_roots(&roots, &p)?;
    open::that(&p).map_err(|e| e.to_string())
}

/// Resize the main window to `width_pct` of the current monitor's
/// logical width with a 16:9 aspect ratio and centre it. Mirrors the
/// JS-side `fitWindowToScreen` helper but is also exposed as an
/// `invoke()` target so the UI doesn't have to reach into platform
/// monitor APIs from JS.
#[tauri::command]
fn fit_window_to_screen(window: tauri::WebviewWindow, width_pct: f64) -> Result<(), String> {
    let monitor = window
        .current_monitor()
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "no monitor".to_string())?;
    let scale = monitor.scale_factor();
    let logical_w = monitor.size().width as f64 / scale;
    let logical_h = monitor.size().height as f64 / scale;
    let target_w = (logical_w * width_pct).round();
    let target_h = (target_w * 9.0 / 16.0).round();
    let final_h = target_h.min((logical_h * 0.92).round());
    let final_w = (final_h * 16.0 / 9.0).round();
    if window.is_maximized().unwrap_or(false) {
        let _ = window.unmaximize();
    }
    window
        .set_size(LogicalSize::new(final_w, final_h))
        .map_err(|e| e.to_string())?;
    window
        .set_position(LogicalPosition::new(
            ((logical_w - final_w) / 2.0).round(),
            ((logical_h - final_h) / 2.0).round(),
        ))
        .map_err(|e| e.to_string())?;
    Ok(())
}

/// Whether the app should hide-to-tray on the close button instead of
/// quitting. Toggled by the user from Settings; persisted in
/// localStorage on the JS side and mirrored here via
/// `set_close_to_tray` so the Rust close-handler doesn't have to reach
/// into the JS store synchronously.
struct CloseToTray(Mutex<bool>);
impl Default for CloseToTray {
    fn default() -> Self {
        Self(Mutex::new(true))
    }
}

#[tauri::command]
fn set_close_to_tray(enabled: bool, state: State<'_, CloseToTray>) {
    if let Ok(mut v) = state.0.lock() {
        *v = enabled;
    }
}

/// Ask DWM to round the OS window's corners so the CSS squircle on
/// `#app` aligns with the real window geometry. Win 11 only — on older
/// Windows the DWM attribute is silently ignored.
#[cfg(windows)]
fn apply_win11_round(w: &tauri::WebviewWindow) {
    use windows::Win32::Foundation::HWND;
    use windows::Win32::Graphics::Dwm::{
        DwmSetWindowAttribute, DWMWA_WINDOW_CORNER_PREFERENCE, DWMWCP_ROUND,
    };

    let Ok(handle) = w.hwnd() else { return };
    let hwnd = HWND(handle.0 as _);
    let pref = DWMWCP_ROUND;
    unsafe {
        let _ = DwmSetWindowAttribute(
            hwnd,
            DWMWA_WINDOW_CORNER_PREFERENCE,
            &pref as *const _ as *const _,
            std::mem::size_of_val(&pref) as u32,
        );
    }
}

/// Win 10 doesn't honour DWMWA_WINDOW_CORNER_PREFERENCE, so the OS
/// keeps drawing a hard rectangle behind our CSS squircle — visible as
/// a thin frame between the rounded clip and the bounds of the
/// physical window. To kill it we cut a rounded-rect *region* into the
/// HWND with `SetWindowRgn`. Anything outside the region (the
/// rectangular bleed strip) is no longer drawn or hit-tested at all,
/// so the user sees only the rounded shape we paint with CSS.
///
/// We re-apply the region on every resize so it always matches the
/// current client area.
#[cfg(windows)]
fn apply_rounded_region(w: &tauri::Window) {
    use windows::Win32::Foundation::HWND;
    use windows::Win32::Graphics::Gdi::{CreateRoundRectRgn, DeleteObject, SetWindowRgn};
    use windows::Win32::UI::WindowsAndMessaging::GetClientRect;

    let Ok(handle) = w.hwnd() else { return };
    let hwnd = HWND(handle.0 as _);
    unsafe {
        let mut rect = std::mem::zeroed();
        if GetClientRect(hwnd, &mut rect).is_err() {
            return;
        }
        let width = rect.right - rect.left;
        let height = rect.bottom - rect.top;
        if width <= 0 || height <= 0 {
            return;
        }
        // 14px matches --r-window in src/styles/tokens.css. The CSS
        // value can be tweaked by the user in Settings, but the OS
        // region only needs to clip a slightly *larger* radius than
        // the CSS so any overshoot stays hidden — 16 leaves room for
        // the user's slider without re-installing the region every
        // setting change.
        let scale = w.scale_factor().unwrap_or(1.0);
        let radius = (16.0 * scale) as i32;
        let rgn = CreateRoundRectRgn(0, 0, width + 1, height + 1, radius, radius);
        if rgn.is_invalid() {
            return;
        }
        // SetWindowRgn takes ownership of the region on success; on
        // failure we manually free it.
        let r = SetWindowRgn(hwnd, rgn, true);
        if r == 0 {
            let _ = DeleteObject(rgn);
        }
    }
}

#[cfg(not(windows))]
fn apply_rounded_region(_w: &tauri::Window) {}

fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "show", "Show / Hide", true, None::<&str>)?;
    let play = MenuItem::with_id(app, "play", "Play / Pause", true, None::<&str>)?;
    let mini = MenuItem::with_id(app, "mini", "Toggle mini player", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &play, &mini, &quit])?;

    // Windows convention: left-click toggles window visibility,
    // right-click opens the context menu. Tauri 2's default is
    // "left-click shows the menu", which is wrong for Windows users —
    // they expect right-click. `show_menu_on_left_click(false)` lets
    // right-click open the menu, and we route left-click ourselves.
    //
    // We also set the icon explicitly here. Previously the icon came
    // from the `trayIcon` block in `tauri.conf.json`, but having both
    // a conf-defined tray *and* this programmatic one created TWO
    // tray icons on Windows — the conf one had the image but no
    // menu/handlers (so right-click did nothing), the programmatic
    // one had the menu but no image (so it appeared as a blank slot).
    // Removing the conf entry and reading the bundle icon here gives
    // exactly one tray icon that has both image and behaviour.
    let icon = app
        .default_window_icon()
        .cloned()
        .ok_or_else(|| tauri::Error::AssetNotFound("default window icon".into()))?;
    TrayIconBuilder::with_id("main")
        .menu(&menu)
        .icon(icon)
        .show_menu_on_left_click(false)
        .tooltip("myNoise Player")
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => {
                if let Some(w) = app.get_webview_window("main") {
                    let visible = w.is_visible().unwrap_or(false);
                    if visible {
                        let _ = w.set_skip_taskbar(true);
                        let _ = w.hide();
                    } else {
                        let _ = w.set_skip_taskbar(false);
                        let _ = w.show();
                        let _ = w.unminimize();
                        let _ = w.set_focus();
                    }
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
            // Only react to *left* mouse-button clicks. Right-clicks are
            // delegated to the menu by Tauri itself; without this filter
            // a right-click would also call `w.show()` and the menu
            // would never open because we'd consume the event first.
            if let tauri::tray::TrayIconEvent::Click {
                button: tauri::tray::MouseButton::Left,
                button_state: tauri::tray::MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.set_skip_taskbar(false);
                    let _ = w.show();
                    let _ = w.unminimize();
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
        .manage(AllowedRoots::default())
        .manage(CloseToTray::default())
        .invoke_handler(tauri::generate_handler![
            fetch_page,
            fetch_audio,
            default_cache_dir,
            register_cache_dir,
            write_cache_file,
            read_cache_file,
            cache_dir_size,
            cache_dir_clear,
            open_folder,
            fit_window_to_screen,
            set_close_to_tray,
        ])
        .on_window_event(|window, event| {
            // Hide-to-tray instead of quit when the user clicks the
            // close button. The user can still fully quit from the
            // tray menu's "Quit" entry. Toggleable via the
            // `set_close_to_tray` command — when disabled (false) we
            // let the close run normally and the process exits.
            if let WindowEvent::CloseRequested { api, .. } = event {
                if window.label() != "main" {
                    return;
                }
                let app = window.app_handle();
                let close_to_tray = app
                    .try_state::<CloseToTray>()
                    .and_then(|s| s.0.lock().ok().map(|v| *v))
                    .unwrap_or(true);
                if close_to_tray {
                    api.prevent_close();
                    // `set_skip_taskbar(true)` removes the (now empty)
                    // taskbar slot Windows otherwise leaves behind for
                    // the hidden window. The tray icon is the only
                    // affordance while we're hidden.
                    let _ = window.set_skip_taskbar(true);
                    let _ = window.hide();
                }
            }
            // Re-cut the rounded region whenever the window resizes so
            // the OS clip always matches the new client area on Win 10.
            #[cfg(windows)]
            if let WindowEvent::Resized(_) = event {
                if window.label() == "main" {
                    apply_rounded_region(window);
                }
            }
        })
        .setup(|app| {
            let handle = app.handle().clone();
            if let Err(e) = build_tray(&handle) {
                eprintln!("tray init failed: {e}");
            }
            // Seed the allowed-roots set with the default cache dir so
            // the frontend doesn't need to call `default_cache_dir`
            // before the first read/write under it.
            if let Ok(data_dir) = app.path().app_data_dir() {
                let dir = data_dir.join("cache");
                if std::fs::create_dir_all(&dir).is_ok() {
                    if let Ok(state) = app.try_state::<AllowedRoots>().ok_or(()) {
                        if let Ok(mut s) = state.0.lock() {
                            s.insert(canonicalize_or_self(&dir));
                        }
                    }
                }
            }
            // Ask DWM to round the *OS* window corners (Win 11+). Without
            // this, `decorations: false` + CSS `border-radius` leaves the
            // DWM shadow rectangular and the user perceives "sharp" edges
            // around the app. No-op on macOS / Linux / Win 10.
            #[cfg(windows)]
            if let Some(w) = app.get_webview_window("main") {
                apply_win11_round(&w);
                // Win 10 fallback: physically clip the OS window into a
                // rounded-rect region so the rectangular fill behind the
                // CSS squircle disappears. No-op on Win 11 (where the
                // DWM corner preference already gives the same result
                // and the region would just be redundant).
                apply_rounded_region(&w.as_ref().window());
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
