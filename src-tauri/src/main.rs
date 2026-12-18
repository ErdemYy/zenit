#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Emitter, Manager, WebviewWindow, WindowEvent,
};
use tauri_plugin_window_state::{AppHandleExt, StateFlags};

fn toggle_window(window: &WebviewWindow) {
    if window.is_visible().unwrap_or(false) && !window.is_minimized().unwrap_or(false) {
        let _ = window.hide();
    } else {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

#[tauri::command]
fn quit(app: tauri::AppHandle) {
    let _ = app.save_window_state(StateFlags::POSITION | StateFlags::SIZE | StateFlags::MAXIMIZED);
    app.exit(0);
}

#[tauri::command]
fn tray_language(app: tauri::AppHandle, english: bool) -> tauri::Result<()> {
    let menu = make_menu(&app, english)?;
    if let Some(tray) = app.tray_by_id("zenit") {
        tray.set_menu(Some(menu))?;
    }
    Ok(())
}

fn make_menu(app: &tauri::AppHandle, english: bool) -> tauri::Result<Menu<tauri::Wry>> {
    let window = MenuItem::with_id(
        app,
        "window",
        if english {
            "Show / Hide"
        } else {
            "Göster / Gizle"
        },
        true,
        None::<&str>,
    )?;
    let mute = MenuItem::with_id(
        app,
        "mute",
        if english {
            "Toggle mute"
        } else {
            "Sesi aç / kapat"
        },
        true,
        None::<&str>,
    )?;
    let exit = MenuItem::with_id(
        app,
        "quit",
        if english {
            "Quit Zenit"
        } else {
            "Zenit’ten çık"
        },
        true,
        None::<&str>,
    )?;
    Menu::with_items(app, &[&window, &mute, &exit])
}

fn main() {
    let state = StateFlags::POSITION | StateFlags::SIZE | StateFlags::MAXIMIZED;
    tauri::Builder::default()
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(state)
                .build(),
        )
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .invoke_handler(tauri::generate_handler![quit, tray_language])
        .setup(|app| {
            let mut tray = TrayIconBuilder::with_id("zenit")
                .tooltip("Zenit | A Window Above Earth")
                .menu(&make_menu(app.handle(), false)?)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "window" => {
                        if let Some(window) = app.get_webview_window("main") {
                            toggle_window(&window);
                        }
                    }
                    "mute" => {
                        let _ = app.emit("zenit-mute", ());
                    }
                    "quit" => quit(app.clone()),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        if let Some(window) = tray.app_handle().get_webview_window("main") {
                            toggle_window(&window);
                        }
                    }
                });
            if let Some(icon) = app.default_window_icon() {
                tray = tray.icon(icon.clone());
            }
            tray.build(app)?;
            Ok(())
        })
        .on_window_event(move |window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.app_handle().save_window_state(state);
                let _ = window.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("Zenit could not start");
}
