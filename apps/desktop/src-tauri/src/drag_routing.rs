//! Keep Finder paths with Tauri and let WebKit receive in-page drags and file promises.
use tauri::Manager;

unsafe extern "C" {
    fn leetbook_install_drag_routing(view: *mut std::ffi::c_void) -> i32;
}

pub fn install(app: &tauri::App) {
    let Some(window) = app.get_webview_window("main") else {
        eprintln!("drag routing not installed: missing main window");
        return;
    };
    if let Err(error) = window.with_webview(|webview| {
        // Safety: with_webview provides the live WKWebView on the main thread.
        // The installer uses the pointer synchronously and retains only method implementations.
        if unsafe { leetbook_install_drag_routing(webview.inner()) } == 0 {
            eprintln!("drag routing not installed: unexpected webview class");
        }
    }) {
        eprintln!("drag routing not installed: {error}");
    }
}
