use serde::Serialize;

#[derive(Clone, Copy)]
struct AssocType {
  ext: &'static str,
  prog_id: &'static str,
  description: &'static str,
}

const APP_REG_NAME: &str = "Qingjian";
const EXE_NAME: &str = "qingjian.exe";

/// Every extension the desktop app can open, including native `.qj` files.
const ASSOC_TYPES: &[AssocType] = &[
  AssocType { ext: "docx", prog_id: "Qingjian.docx", description: "Word 文档" },
  AssocType { ext: "xlsx", prog_id: "Qingjian.xlsx", description: "Excel 工作簿" },
  AssocType { ext: "pptx", prog_id: "Qingjian.pptx", description: "PowerPoint 演示文稿" },
  AssocType { ext: "md", prog_id: "Qingjian.md", description: "Markdown 文本" },
  AssocType { ext: "txt", prog_id: "Qingjian.txt", description: "纯文本" },
  AssocType { ext: "log", prog_id: "Qingjian.log", description: "日志文件" },
  AssocType { ext: "csv", prog_id: "Qingjian.csv", description: "CSV 文本" },
  AssocType { ext: "json", prog_id: "Qingjian.json", description: "JSON 文本" },
  AssocType { ext: "xml", prog_id: "Qingjian.xml", description: "XML 文本" },
  AssocType { ext: "yml", prog_id: "Qingjian.yml", description: "YAML 文本" },
  AssocType { ext: "yaml", prog_id: "Qingjian.yaml", description: "YAML 文本" },
  AssocType { ext: "ini", prog_id: "Qingjian.ini", description: "INI 配置" },
  AssocType { ext: "cfg", prog_id: "Qingjian.cfg", description: "配置文件" },
  AssocType { ext: "pdf", prog_id: "Qingjian.pdf", description: "PDF 文档" },
  AssocType { ext: "png", prog_id: "Qingjian.png", description: "PNG 图片" },
  AssocType { ext: "jpg", prog_id: "Qingjian.jpg", description: "JPEG 图片" },
  AssocType { ext: "jpeg", prog_id: "Qingjian.jpeg", description: "JPEG 图片" },
  AssocType { ext: "gif", prog_id: "Qingjian.gif", description: "GIF 图片" },
  AssocType { ext: "webp", prog_id: "Qingjian.webp", description: "WebP 图片" },
  AssocType { ext: "bmp", prog_id: "Qingjian.bmp", description: "BMP 图片" },
  AssocType { ext: "qj", prog_id: "Qingjian.qj", description: "青简文件" },
];

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DefaultAssocResult {
  pub registered: Vec<String>,
  pub became_default: Vec<String>,
  pub needs_confirmation: Vec<String>,
  pub opened_settings: bool,
  pub message: String,
}

#[cfg(windows)]
pub fn set_as_default_open_method() -> Result<DefaultAssocResult, String> {
  windows_impl::set_as_default_open_method()
}

#[cfg(not(windows))]
pub fn set_as_default_open_method() -> Result<DefaultAssocResult, String> {
  Err("此功能仅支持 Windows 桌面版".into())
}

fn dotted(ext: &str) -> String {
  format!(".{ext}")
}

fn join_exts(exts: &[String]) -> String {
  exts.join("、")
}

fn build_message(became_default: &[String], needs_confirmation: &[String], opened_settings: bool) -> String {
  if needs_confirmation.is_empty() {
    return format!(
      "已将青简设为全部支持格式的默认打开方式：{}。",
      join_exts(became_default)
    );
  }
  let mut parts = vec!["已注册青简支持的全部格式。".to_string()];
  if became_default.is_empty() {
    parts.push("当前还没有格式把青简作为默认打开方式。".into());
  } else {
    parts.push(format!("已设为默认打开：{}。", join_exts(became_default)));
  }
  parts.push(format!(
    "仍需在 Windows 中确认：{}。",
    join_exts(needs_confirmation)
  ));
  if opened_settings {
    parts.push("已打开 Windows 默认应用页面，请选择 Qingjian（青简）并确认这些格式。".into());
  } else {
    parts.push("请打开 Windows「设置 → 应用 → 默认应用」，为上述格式选择 Qingjian（青简）。".into());
  }
  parts.join("")
}

#[cfg(windows)]
mod windows_impl {
  use super::*;
  use std::ffi::OsStr;
  use std::os::windows::ffi::OsStrExt;
  use std::path::Path;
  use winreg::enums::*;
  use winreg::RegKey;
  use windows_sys::Win32::Foundation::HWND;
  use windows_sys::Win32::UI::Shell::{AssocQueryStringW, SHChangeNotify, ShellExecuteW, ASSOCF_NONE, ASSOCSTR_EXECUTABLE};
  use windows_sys::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;

  const SHCNE_ASSOCCHANGED: i32 = 0x0800_0000;
  const SHCNF_IDLIST: u32 = 0;

  pub fn set_as_default_open_method() -> Result<DefaultAssocResult, String> {
    let exe = std::env::current_exe().map_err(|err| err.to_string())?;
    register_qingjian(&exe)?;
    notify_assoc_changed();

    let mut registered = Vec::new();
    let mut became_default = Vec::new();
    let mut needs_confirmation = Vec::new();
    for item in ASSOC_TYPES {
      let ext = dotted(item.ext);
      registered.push(ext.clone());
      if is_qingjian_default(item.ext, &exe) {
        became_default.push(ext);
      } else {
        needs_confirmation.push(ext);
      }
    }

    let opened_settings = if needs_confirmation.is_empty() {
      false
    } else {
      open_default_apps_page()
    };

    Ok(DefaultAssocResult {
      message: build_message(&became_default, &needs_confirmation, opened_settings),
      registered,
      became_default,
      needs_confirmation,
      opened_settings,
    })
  }

  fn register_qingjian(exe: &Path) -> Result<(), String> {
    let exe_text = exe.to_string_lossy();
    let command = format!("\"{exe_text}\" \"%1\"");
    let icon = format!("\"{exe_text}\",0");
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);

    for item in ASSOC_TYPES {
      write_prog_id(&hkcu, item, &command, &icon)?;
      write_open_with(&hkcu, item)?;
      set_classes_default(&hkcu, item)?;
      write_supported_type(&hkcu, item)?;
      write_capability(&hkcu, item)?;
    }

    let (app_key, _) = hkcu
      .create_subkey(format!("Software\\Classes\\Applications\\{EXE_NAME}"))
      .map_err(|err| err.to_string())?;
    app_key
      .set_value("FriendlyAppName", &APP_REG_NAME)
      .map_err(|err| err.to_string())?;
    let (open_cmd, _) = hkcu
      .create_subkey(format!("Software\\Classes\\Applications\\{EXE_NAME}\\shell\\open\\command"))
      .map_err(|err| err.to_string())?;
    open_cmd.set_value("", &command).map_err(|err| err.to_string())?;

    let (caps, _) = hkcu
      .create_subkey("Software\\Qingjian\\Capabilities")
      .map_err(|err| err.to_string())?;
    caps
      .set_value("ApplicationName", &APP_REG_NAME)
      .map_err(|err| err.to_string())?;
    caps
      .set_value("ApplicationDescription", &"Qingjian office suite")
      .map_err(|err| err.to_string())?;

    let (registered, _) = hkcu
      .create_subkey("Software\\RegisteredApplications")
      .map_err(|err| err.to_string())?;
    registered
      .set_value(APP_REG_NAME, &"Software\\Qingjian\\Capabilities")
      .map_err(|err| err.to_string())?;
    Ok(())
  }

  fn write_prog_id(hkcu: &RegKey, item: &AssocType, command: &str, icon: &str) -> Result<(), String> {
    let (class, _) = hkcu
      .create_subkey(format!("Software\\Classes\\{}", item.prog_id))
      .map_err(|err| err.to_string())?;
    class
      .set_value("", &item.description)
      .map_err(|err| err.to_string())?;
    let (icon_key, _) = hkcu
      .create_subkey(format!("Software\\Classes\\{}\\DefaultIcon", item.prog_id))
      .map_err(|err| err.to_string())?;
    icon_key.set_value("", &icon).map_err(|err| err.to_string())?;
    let (open, _) = hkcu
      .create_subkey(format!("Software\\Classes\\{}\\shell\\open", item.prog_id))
      .map_err(|err| err.to_string())?;
    open
      .set_value("", &"Open with Qingjian")
      .map_err(|err| err.to_string())?;
    let (cmd, _) = hkcu
      .create_subkey(format!("Software\\Classes\\{}\\shell\\open\\command", item.prog_id))
      .map_err(|err| err.to_string())?;
    cmd.set_value("", &command).map_err(|err| err.to_string())?;
    Ok(())
  }

  fn write_open_with(hkcu: &RegKey, item: &AssocType) -> Result<(), String> {
    let (key, _) = hkcu
      .create_subkey(format!("Software\\Classes\\.{}\\OpenWithProgids", item.ext))
      .map_err(|err| err.to_string())?;
    key
      .set_value(item.prog_id, &"")
      .map_err(|err| err.to_string())?;
    Ok(())
  }

  fn set_classes_default(hkcu: &RegKey, item: &AssocType) -> Result<(), String> {
    let (key, _) = hkcu
      .create_subkey(format!("Software\\Classes\\.{}", item.ext))
      .map_err(|err| err.to_string())?;
    key
      .set_value("", &item.prog_id)
      .map_err(|err| err.to_string())?;
    Ok(())
  }

  fn write_supported_type(hkcu: &RegKey, item: &AssocType) -> Result<(), String> {
    let (key, _) = hkcu
      .create_subkey(format!(
        "Software\\Classes\\Applications\\{EXE_NAME}\\SupportedTypes"
      ))
      .map_err(|err| err.to_string())?;
    key
      .set_value(dotted(item.ext), &"")
      .map_err(|err| err.to_string())?;
    Ok(())
  }

  fn write_capability(hkcu: &RegKey, item: &AssocType) -> Result<(), String> {
    let (key, _) = hkcu
      .create_subkey("Software\\Qingjian\\Capabilities\\FileAssociations")
      .map_err(|err| err.to_string())?;
    key
      .set_value(dotted(item.ext), &item.prog_id)
      .map_err(|err| err.to_string())?;
    Ok(())
  }

  fn is_qingjian_default(ext: &str, exe: &Path) -> bool {
    if let Some(choice) = user_choice_prog_id(ext) {
      return choice.eq_ignore_ascii_case(&format!("Qingjian.{ext}"));
    }
    if let Some(handler) = query_executable(ext) {
      return same_exe(&handler, exe);
    }
    classes_default(ext)
      .map(|prog| prog.eq_ignore_ascii_case(&format!("Qingjian.{ext}")))
      .unwrap_or(false)
  }

  fn query_executable(ext: &str) -> Option<String> {
    let assoc = wide(&dotted(ext));
    let extra = wide("open");
    let mut len = 0u32;
    unsafe {
      let _ = AssocQueryStringW(
        ASSOCF_NONE,
        ASSOCSTR_EXECUTABLE,
        assoc.as_ptr(),
        extra.as_ptr(),
        std::ptr::null_mut(),
        &mut len,
      );
    }
    if len == 0 {
      return None;
    }
    let mut buf = vec![0u16; len as usize];
    let hr = unsafe {
      AssocQueryStringW(
        ASSOCF_NONE,
        ASSOCSTR_EXECUTABLE,
        assoc.as_ptr(),
        extra.as_ptr(),
        buf.as_mut_ptr(),
        &mut len,
      )
    };
    if hr < 0 {
      return None;
    }
    let end = buf.iter().position(|ch| *ch == 0).unwrap_or(buf.len());
    Some(String::from_utf16_lossy(&buf[..end]))
  }

  fn same_exe(handler: &str, exe: &Path) -> bool {
    let handler_path = Path::new(handler);
    let handler_name = handler_path
      .file_name()
      .and_then(|name| name.to_str())
      .unwrap_or("");
    if !handler_name.eq_ignore_ascii_case(EXE_NAME) {
      return false;
    }
    match (handler_path.canonicalize(), exe.canonicalize()) {
      (Ok(left), Ok(right)) => left == right,
      _ => true,
    }
  }

  fn user_choice_prog_id(ext: &str) -> Option<String> {
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let key = hkcu
      .open_subkey(format!(
        "Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\FileExts\\.{}\\UserChoice",
        ext
      ))
      .ok()?;
    key.get_value("ProgId").ok()
  }

  fn classes_default(ext: &str) -> Option<String> {
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    if let Ok(key) = hkcu.open_subkey(format!("Software\\Classes\\.{ext}")) {
      if let Ok(value) = key.get_value::<String, _>("") {
        if !value.is_empty() {
          return Some(value);
        }
      }
    }
    let hkcr = RegKey::predef(HKEY_CLASSES_ROOT);
    let key = hkcr.open_subkey(format!(".{ext}")).ok()?;
    let value: String = key.get_value("").ok()?;
    if value.is_empty() { None } else { Some(value) }
  }

  fn notify_assoc_changed() {
    unsafe {
      SHChangeNotify(SHCNE_ASSOCCHANGED, SHCNF_IDLIST, std::ptr::null(), std::ptr::null());
    }
  }

  fn open_default_apps_page() -> bool {
    shell_open("ms-settings:defaultapps?registeredAppUser=Qingjian")
      || shell_open("ms-settings:defaultapps")
      || shell_open("control.exe /name Microsoft.DefaultPrograms /page pageDefaultProgram")
  }

  fn shell_open(target: &str) -> bool {
    let operation = wide("open");
    let file = wide(target);
    let result = unsafe {
      ShellExecuteW(
        std::ptr::null_mut::<core::ffi::c_void>() as HWND,
        operation.as_ptr(),
        file.as_ptr(),
        std::ptr::null(),
        std::ptr::null(),
        SW_SHOWNORMAL,
      )
    };
    (result as isize) > 32
  }

  fn wide(value: &str) -> Vec<u16> {
    OsStr::new(value).encode_wide().chain(std::iter::once(0)).collect()
  }
}
