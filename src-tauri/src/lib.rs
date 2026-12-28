pub mod assets;
pub mod databases;
pub mod frame_menu;
pub mod lsp;
pub mod media;
pub mod notes;
pub mod pdf;
pub mod plantuml;
pub mod runner;
pub mod utils;
pub mod youtube;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // WebKitGTK's JSC rejects the relaxed-SIMD wasm that pdf.js uses to decode
    // JPEG 2000 images unless this is switched on.
    std::env::set_var("JSC_useWasmRelaxedSIMD", "1");

    let context = tauri::generate_context!();
    #[cfg(target_os = "macos")]
    let context = {
        let mut context = context;
        let main = &mut context.config_mut().app.windows[0];
        main.decorations = true;
        main.title_bar_style = tauri::TitleBarStyle::Overlay;
        main.hidden_title = true;
        context
    };

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            #[cfg(target_os = "macos")]
            hide_native_buttons(app)?;
            frame_menu::install(app);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            notes::read_note,
            notes::read_binary,
            notes::write_note,
            notes::append_log,
            notes::list_space,
            notes::list_templates,
            notes::list_all_templates,
            notes::list_slide_shells,
            notes::create_note,
            notes::rename_path,
            notes::delete_path,
            notes::collapse_dir_note,
            notes::merge_dir_note,
            notes::search_notes,
            notes::load_space_meta,
            notes::save_page_meta,
            notes::save_space_meta,
            notes::rename_page_meta,
            notes::delete_page_meta,
            assets::write_asset,
            assets::copy_asset,
            assets::prune_assets,
            databases::list_databases,
            databases::create_database,
            databases::load_database,
            databases::save_database_meta,
            databases::save_database_row,
            databases::delete_database_table,
            databases::delete_database_row,
            databases::delete_database,
            runner::run_code,
            runner::reset_session,
            runner::detect_runtimes,
            lsp::lsp_complete,
            lsp::reset_language_servers,
            lsp::detect_language_servers,
            plantuml::render_plantuml,
            pdf::export_pdf,
            media::media_url,
            youtube::youtube_port,
            youtube::youtube_decodable
        ])
        .run(context)
        .expect("error while running tauri application");
}

#[cfg(target_os = "macos")]
fn hide_native_buttons(app: &tauri::App) -> tauri::Result<()> {
    use objc2_app_kit::{NSWindow, NSWindowButton};
    use tauri::Manager;

    let main = app.get_webview_window("main").expect("missing main window");
    // SAFETY: setup runs on the main thread and the window stays alive for this call.
    let window = unsafe { &*main.ns_window()?.cast::<NSWindow>() };
    for button in [
        NSWindowButton::CloseButton,
        NSWindowButton::MiniaturizeButton,
        NSWindowButton::ZoomButton,
    ] {
        if let Some(button) = window.standardWindowButton(button) {
            button.setHidden(true);
        }
    }
    Ok(())
}
