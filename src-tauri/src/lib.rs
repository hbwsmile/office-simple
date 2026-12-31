use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use tauri::Manager;

fn files_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
  let dir = app
    .path()
    .app_data_dir()
    .map_err(|err| err.to_string())?
    .join("files");
  fs::create_dir_all(&dir).map_err(|err| err.to_string())?;
  Ok(dir)
}

fn safe_id(id: &str) -> Result<(), String> {
  if id.is_empty()
    || id.len() > 80
    || !id
      .chars()
      .all(|ch| ch.is_ascii_alphanumeric() || ch == '_' || ch == '-')
  {
    return Err("无效的文件编号".into());
  }
  Ok(())
}

fn file_path(app: &tauri::AppHandle, id: &str) -> Result<PathBuf, String> {
  safe_id(id)?;
  Ok(files_dir(app)?.join(format!("{id}.qj.json")))
}

#[tauri::command]
fn list_files(app: tauri::AppHandle) -> Result<Vec<Value>, String> {
  let dir = files_dir(&app)?;
  let mut files = Vec::new();
  for entry in fs::read_dir(dir).map_err(|err| err.to_string())? {
    let entry = entry.map_err(|err| err.to_string())?;
    let path = entry.path();
    if path.extension().and_then(|ext| ext.to_str()) != Some("json") {
      continue;
    }
    let text = fs::read_to_string(&path).map_err(|err| err.to_string())?;
    if let Ok(value) = serde_json::from_str::<Value>(&text) {
      files.push(value);
    }
  }
  files.sort_by(|a, b| {
    let left = b.get("updatedAt").and_then(Value::as_i64).unwrap_or(0);
    let right = a.get("updatedAt").and_then(Value::as_i64).unwrap_or(0);
    left.cmp(&right)
  });
  Ok(files)
}

#[tauri::command]
fn get_file(app: tauri::AppHandle, id: String) -> Result<Option<Value>, String> {
  let path = file_path(&app, &id)?;
  if !path.exists() {
    return Ok(None);
  }
  let text = fs::read_to_string(path).map_err(|err| err.to_string())?;
  let value = serde_json::from_str(&text).map_err(|err| err.to_string())?;
  Ok(Some(value))
}

#[tauri::command]
fn save_file(app: tauri::AppHandle, file: Value) -> Result<(), String> {
  let id = file
    .get("id")
    .and_then(Value::as_str)
    .ok_or_else(|| "缺少文件编号".to_string())?;
  let path = file_path(&app, id)?;
  let text = serde_json::to_string_pretty(&file).map_err(|err| err.to_string())?;
  fs::write(path, text).map_err(|err| err.to_string())?;
  Ok(())
}

#[tauri::command]
fn delete_file(app: tauri::AppHandle, id: String) -> Result<(), String> {
  let path = file_path(&app, &id)?;
  if path.exists() {
    fs::remove_file(path).map_err(|err| err.to_string())?;
  }
  Ok(())
}

#[tauri::command]
fn storage_dir(app: tauri::AppHandle) -> Result<String, String> {
  Ok(files_dir(&app)?.to_string_lossy().into_owned())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      list_files,
      get_file,
      save_file,
      delete_file,
      storage_dir
    ])
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
