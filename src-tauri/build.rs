use std::{
  env, fs,
  path::{Path, PathBuf},
  time::{Duration, UNIX_EPOCH},
};

/// Tauri stores compressed frontend files under `$OUT_DIR/tauri-codegen-assets`.
/// The cache file name is a checksum of the uncompressed bytes, and Tauri skips
/// compression when that file already exists. A killed compression can leave a
/// truncated file, including a 0-byte JavaScript bundle. The next build then
/// embeds the truncated asset and the desktop window opens blank.
///
/// Successful compression backdates the cache file to 2000-01-01 UTC. Drop any
/// cache entry that is empty or missing that timestamp so Tauri recompresses it.
const TAURI_ASSET_BACKDATE: Duration = Duration::from_secs(946_684_800);

fn main() {
  discard_incomplete_embedded_assets();
  tauri_build::build();
  watch_embedded_assets();
  assert_embedded_assets_complete();
}

fn embedded_assets_dir() -> Option<PathBuf> {
  env::var_os("OUT_DIR").map(|dir| PathBuf::from(dir).join("tauri-codegen-assets"))
}

fn discard_incomplete_embedded_assets() {
  let Some(dir) = embedded_assets_dir() else {
    return;
  };
  let Ok(entries) = fs::read_dir(&dir) else {
    return;
  };
  for entry in entries.flatten() {
    let path = entry.path();
    if path.is_file() && !cached_asset_is_complete(&path) {
      fs::remove_file(&path).unwrap_or_else(|err| {
        panic!(
          "failed to remove incomplete embedded asset {}: {err}",
          path.display()
        )
      });
    }
  }
}

fn watch_embedded_assets() {
  let Some(dir) = embedded_assets_dir() else {
    return;
  };
  println!("cargo:rerun-if-changed={}", dir.display());
  let Ok(entries) = fs::read_dir(&dir) else {
    return;
  };
  for entry in entries.flatten() {
    let path = entry.path();
    if path.is_file() {
      println!("cargo:rerun-if-changed={}", path.display());
    }
  }
}

fn assert_embedded_assets_complete() {
  let Some(dir) = embedded_assets_dir() else {
    return;
  };
  let Ok(entries) = fs::read_dir(&dir) else {
    return;
  };
  let mut saw_js = false;
  for entry in entries.flatten() {
    let path = entry.path();
    if !path.is_file() {
      continue;
    }
    let empty = fs::metadata(&path).map(|meta| meta.len() == 0).unwrap_or(true);
    if empty {
      panic!(
        "desktop build produced an empty embedded asset: {}",
        path.display()
      );
    }
    if path.extension().and_then(|ext| ext.to_str()) == Some("js") {
      saw_js = true;
    }
  }
  if dir.is_dir() && !saw_js {
    panic!("desktop build did not embed the frontend JavaScript bundle");
  }
}

fn cached_asset_is_complete(path: &Path) -> bool {
  let Ok(meta) = fs::metadata(path) else {
    return false;
  };
  meta.len() > 0 && is_tauri_backdated(&meta)
}

fn is_tauri_backdated(meta: &fs::Metadata) -> bool {
  meta
    .modified()
    .ok()
    .is_some_and(|modified| modified == UNIX_EPOCH + TAURI_ASSET_BACKDATE)
}
