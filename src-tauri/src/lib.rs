#[tauri::command]
fn read_file(path: &str) -> Result<String, String> {
    let contents = std::fs::read_to_string(path);
    match contents {
        Ok(v) => Ok(v),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
fn write_file(path: &str, contents: &str) -> Result<String, String> {
    let result = std::fs::write(path, contents);
    match result {
        Ok(_v) => Ok("Ok".to_string()),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
fn read_user_keymap() -> Result<Option<String>, String> {
    read_kodla_file("keymaps.json")
}

#[tauri::command]
fn read_user_settings() -> Result<Option<String>, String> {
    read_kodla_file("settings.json")
}

fn read_kodla_file(name: &str) -> Result<Option<String>, String> {
    let home = home_dir().ok_or_else(|| "Home directory not found".to_string())?;
    let path = home.join(".kodla").join(name);

    match std::fs::read_to_string(&path) {
        Ok(contents) => Ok(Some(contents)),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(error) => Err(error.to_string()),
    }
}

fn home_dir() -> Option<std::path::PathBuf> {
    if cfg!(windows) {
        std::env::var_os("USERPROFILE").map(std::path::PathBuf::from)
    } else {
        std::env::var_os("HOME").map(std::path::PathBuf::from)
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            read_file,
            write_file,
            read_user_keymap,
            read_user_settings
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
