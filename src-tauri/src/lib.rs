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
            frame_menu::install(app);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            set_native_controls,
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

#[tauri::command]
fn set_native_controls(window: tauri::Window, native: bool) -> tauri::Result<()> {
    #[cfg(not(target_os = "macos"))]
    return window.set_decorations(native);

    #[cfg(target_os = "macos")]
    {
        use objc2_app_kit::{NSWindow, NSWindowButton, NSWindowTitleVisibility};
        use tauri::TitleBarStyle;

        // Keep the titled frame for rounded corners even with custom controls.
        window.set_title_bar_style(if native {
            TitleBarStyle::Transparent
        } else {
            TitleBarStyle::Overlay
        })?;
        // SAFETY: synchronous commands run on the main thread with a live NSWindow.
        let window = unsafe { &*window.ns_window()?.cast::<NSWindow>() };
        window.setTitleVisibility(if native {
            NSWindowTitleVisibility::Visible
        } else {
            NSWindowTitleVisibility::Hidden
        });
        for button in [
            NSWindowButton::CloseButton,
            NSWindowButton::MiniaturizeButton,
            NSWindowButton::ZoomButton,
        ] {
            if let Some(button) = window.standardWindowButton(button) {
                button.setHidden(!native);
            }
        }
        Ok(())
    }
}
