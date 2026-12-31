use serde_json::Value;
use std::fs;
use std::path::{Path, PathBuf};
use tauri::Manager;
#[cfg(desktop)]
use {serde::Serialize, std::collections::HashSet, std::sync::Mutex, tauri::Emitter};

#[cfg(desktop)]
struct OpenQueue(Mutex<Vec<String>>);
#[cfg(desktop)]
struct OpenPathErrors(Mutex<Vec<String>>);
#[cfg(desktop)]
struct AllowedWrites(Mutex<HashSet<PathBuf>>);

#[cfg(desktop)]
#[derive(Serialize)]
struct DiskFile {
  path: String,
  name: String,
  bytes: Vec<u8>,
}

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

fn native_file_path(app: &tauri::AppHandle, id: &str) -> Result<PathBuf, String> {
  safe_id(id)?;
  Ok(files_dir(app)?.join(format!("{id}.qj")))
}

fn legacy_file_path(app: &tauri::AppHandle, id: &str) -> Result<PathBuf, String> {
  safe_id(id)?;
  Ok(files_dir(app)?.join(format!("{id}.qj.json")))
}

fn existing_store_path(app: &tauri::AppHandle, id: &str) -> Result<PathBuf, String> {
  let native = native_file_path(app, id)?;
  if native.exists() {
    return Ok(native);
  }
  let legacy = legacy_file_path(app, id)?;
  if legacy.exists() {
    return Ok(legacy);
  }
  Ok(native)
}

fn is_store_file(path: &Path) -> bool {
  let Some(name) = path.file_name().and_then(|name| name.to_str()) else {
    return false;
  };
  let lower = name.to_ascii_lowercase();
  lower.ends_with(".qj") || lower.ends_with(".qj.json")
}

#[cfg(desktop)]
fn allowed_open_path(path: &Path) -> bool {
  if is_store_file(path) {
    return true;
  }
  matches!(
    path
      .extension()
      .and_then(|ext| ext.to_str())
      .map(|ext| ext.to_ascii_lowercase())
      .as_deref(),
    Some(
      "docx" | "xlsx" | "pptx" | "qj" | "pdf" | "png" | "jpg" | "jpeg" | "gif" | "webp" | "bmp"
        | "md" | "txt" | "log" | "csv" | "json" | "xml" | "yml" | "yaml" | "ini" | "cfg"
    )
  )
}

#[cfg(desktop)]
fn decode_path_percent_encoding(input: &str) -> String {
  let bytes = input.as_bytes();
  let mut out = Vec::with_capacity(bytes.len());
  let mut i = 0;
  while i < bytes.len() {
    if bytes[i] == b'%' && i + 2 < bytes.len() {
      if let Ok(byte) = u8::from_str_radix(&input[i + 1..i + 3], 16) {
        out.push(byte);
        i += 3;
        continue;
      }
    }
    out.push(bytes[i]);
    i += 1;
  }
  String::from_utf8_lossy(&out).into_owned()
}

#[cfg(desktop)]
fn strip_extended_path_prefix(path: PathBuf) -> PathBuf {
  let text = path.to_string_lossy();
  let Some(stripped) = text.strip_prefix(r"\\?\") else {
    return path;
  };
  if stripped.len() >= 4 && stripped[..4].eq_ignore_ascii_case("UNC\\") {
    PathBuf::from(format!(r"\\{}", stripped))
  } else {
    PathBuf::from(stripped)
  }
}

#[cfg(desktop)]
fn normalize_path(path: &str, cwd: Option<&Path>) -> Result<PathBuf, String> {
  let mut raw = path.trim().trim_matches('"').to_string();
  if let Some(stripped) = raw.strip_prefix("file:///") {
    raw = decode_path_percent_encoding(stripped).replace('/', "\\");
  } else if let Some(stripped) = raw.strip_prefix("file://") {
    raw = decode_path_percent_encoding(stripped).replace('/', "\\");
  } else {
    raw = decode_path_percent_encoding(&raw);
  }
  let mut parsed = PathBuf::from(&raw);
  if parsed.is_relative() {
    let Some(base) = cwd else {
      return Err("相对路径需要发送方工作目录".into());
    };
    parsed = base.join(parsed);
  }
  if !parsed.exists() {
    return Err("找不到要打开的文件".into());
  }
  let canon = parsed.canonicalize().map_err(|err| err.to_string())?;
  Ok(strip_extended_path_prefix(canon))
}

#[cfg(desktop)]
fn collect_open_paths_with_cwd<I, S>(args: I, cwd: Option<&Path>) -> (Vec<String>, Vec<String>)
where
  I: IntoIterator<Item = S>,
  S: AsRef<str>,
{
  let mut files = Vec::new();
  let mut errors = Vec::new();
  for arg in args {
    let value = arg.as_ref().trim();
    if value.is_empty() || value.starts_with('-') {
      continue;
    }
    match normalize_path(value, cwd) {
      Ok(path) if allowed_open_path(&path) => {
        files.push(path.to_string_lossy().into_owned());
      }
      Ok(_) => errors.push(format!("不支持打开这种文件：{value}")),
      Err(reason) => errors.push(format!("无法打开“{value}”：{reason}")),
    }
  }
  (files, errors)
}

#[cfg(desktop)]
fn queue_open_paths(app: &tauri::AppHandle, paths: Vec<String>, errors: Vec<String>) {
  if !errors.is_empty() {
    if let Ok(mut queue) = app.state::<OpenPathErrors>().0.lock() {
      queue.extend(errors);
    }
  }
  if paths.is_empty() {
    return;
  }
  if let Ok(mut queue) = app.state::<OpenQueue>().0.lock() {
    queue.extend(paths.clone());
  }
  let _ = app.emit("opened-files", paths);
  if let Some(window) = app.get_webview_window("main") {
    let _ = window.unminimize();
    let _ = window.set_focus();
  }
}

#[tauri::command]
fn list_files(app: tauri::AppHandle) -> Result<Vec<Value>, String> {
  let dir = files_dir(&app)?;
  let mut files = Vec::new();
  for entry in fs::read_dir(dir).map_err(|err| err.to_string())? {
    let entry = entry.map_err(|err| err.to_string())?;
    let path = entry.path();
    if !is_store_file(&path) {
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
  let path = existing_store_path(&app, &id)?;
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
  let path = native_file_path(&app, id)?;
  let text = serde_json::to_string_pretty(&file).map_err(|err| err.to_string())?;
  fs::write(&path, text).map_err(|err| err.to_string())?;
  let legacy = legacy_file_path(&app, id)?;
  if legacy.exists() {
    let _ = fs::remove_file(legacy);
  }
  Ok(())
}

#[tauri::command]
fn delete_file(app: tauri::AppHandle, id: String) -> Result<(), String> {
  let native = native_file_path(&app, &id)?;
  if native.exists() {
    fs::remove_file(native).map_err(|err| err.to_string())?;
  }
  let legacy = legacy_file_path(&app, &id)?;
  if legacy.exists() {
    fs::remove_file(legacy).map_err(|err| err.to_string())?;
  }
  Ok(())
}

#[tauri::command]
fn storage_dir(app: tauri::AppHandle) -> Result<String, String> {
  Ok(files_dir(&app)?.to_string_lossy().into_owned())
}

#[cfg(desktop)]
#[tauri::command]
fn take_opened_files(app: tauri::AppHandle) -> Result<Vec<String>, String> {
  let state = app.state::<OpenQueue>();
  let mut queue = state.0.lock().map_err(|err| err.to_string())?;
  Ok(std::mem::take(&mut *queue))
}

#[cfg(desktop)]
#[tauri::command]
fn take_open_path_errors(app: tauri::AppHandle) -> Result<Vec<String>, String> {
  let state = app.state::<OpenPathErrors>();
  let mut queue = state.0.lock().map_err(|err| err.to_string())?;
  Ok(std::mem::take(&mut *queue))
}

#[cfg(desktop)]
#[tauri::command]
fn read_disk_file(app: tauri::AppHandle, path: String) -> Result<DiskFile, String> {
  let resolved = normalize_path(&path, std::env::current_dir().ok().as_deref())?;
  if !allowed_open_path(&resolved) {
    return Err("不支持打开这种文件".into());
  }
  let bytes = fs::read(&resolved).map_err(|err| err.to_string())?;
  if let Ok(mut allowed) = app.state::<AllowedWrites>().0.lock() {
    allowed.insert(resolved.clone());
  }
  Ok(DiskFile {
    name: resolved
      .file_name()
      .and_then(|name| name.to_str())
      .unwrap_or("未命名")
      .to_string(),
    path: resolved.to_string_lossy().into_owned(),
    bytes,
  })
}

#[cfg(desktop)]
#[tauri::command]
fn write_disk_file(app: tauri::AppHandle, path: String, bytes: Vec<u8>) -> Result<(), String> {
  let resolved = normalize_path(&path, std::env::current_dir().ok().as_deref())?;
  let state = app.state::<AllowedWrites>();
  let allowed = state.0.lock().map_err(|err| err.to_string())?;
  let permitted = allowed.iter().any(|item| item == &resolved)
    || resolved
      .canonicalize()
      .ok()
      .is_some_and(|canon| allowed.contains(&canon));
  if !permitted {
    return Err("只能写回本次打开的文件".into());
  }
  drop(allowed);
  if let Some(parent) = resolved.parent() {
    fs::create_dir_all(parent).map_err(|err| err.to_string())?;
  }
  fs::write(&resolved, bytes).map_err(|err| err.to_string())?;
  Ok(())
}

// Android document providers return content:// URIs, not filesystem paths.
// Never accept a write destination from the webview.
#[cfg(target_os = "android")]
#[tauri::command]
async fn export_document(app: tauri::AppHandle, filename: String, mime: String, bytes: Vec<u8>) -> Result<(), String> {
  use std::io::Write;
  use tauri_plugin_dialog::DialogExt;
  use tauri_plugin_fs::{FsExt, OpenOptions};

  let Some(uri) = app.dialog().file()
    .set_file_name(filename)
    .add_filter("文件", &[mime.as_str()])
    .blocking_save_file() else {
    return Ok(());
  };
  let mut options = OpenOptions::new();
  options.read(false).write(true).truncate(true);
  app.fs().open(uri, options)
    .and_then(|mut output| output.write_all(&bytes))
    .map_err(|err| err.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  let builder = tauri::Builder::default();
  #[cfg(desktop)]
  let builder = builder
    .plugin(tauri_plugin_single_instance::init(|app, argv, cwd| {
      let cwd = cwd.as_deref().map(Path::new);
      let (paths, errors) = collect_open_paths_with_cwd(argv.into_iter().skip(1), cwd);
      queue_open_paths(app, paths, errors);
    }))
    .manage({
      let (paths, errors) =
        collect_open_paths_with_cwd(std::env::args().skip(1), std::env::current_dir().ok().as_deref());
      OpenQueue(Mutex::new(paths))
    })
    .manage({
      let (_, errors) =
        collect_open_paths_with_cwd(std::env::args().skip(1), std::env::current_dir().ok().as_deref());
      OpenPathErrors(Mutex::new(errors))
    })
    .manage(AllowedWrites(Mutex::new(HashSet::new())));
  #[cfg(target_os = "android")]
  let builder = builder
    .plugin(tauri_plugin_fs::init())
    .plugin(tauri_plugin_dialog::init());
  builder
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
      storage_dir,
      #[cfg(target_os = "android")]
      export_document,
      #[cfg(desktop)]
      take_opened_files,
      #[cfg(desktop)]
      take_open_path_errors,
      #[cfg(desktop)]
      read_disk_file,
      #[cfg(desktop)]
      write_disk_file
    ])
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
