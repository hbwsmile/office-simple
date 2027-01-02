# Qingjian 青简

**English** | [简体中文](README.zh-CN.md)

**You came to fix a typo, not reset a password.**

With Qingjian, open your document and start editing. Free. No sign-in. No ads.

Qingjian runs locally on your device. Your documents stay on your device, and Qingjian does not upload them to the cloud. You stay in control of your files. The code is fully open source, with no backdoor, under the Apache License 2.0, so you can inspect it.

Five minutes before your meeting, a revised quote lands in your inbox. Check the price in the PDF, adjust your budget, and update your slides. All without switching apps.

Edit DOCX, XLSX, PPTX, and plain text files. View PDFs and images, too.

[Download Qingjian and get straight to work.](https://github.com/hbwsmile/office-simple/releases/latest)

Qingjian is a compact, simple, ad-free Chinese office suite. Write documents, calculate spreadsheets, make presentations, read PDFs, view images, and keep Markdown notes, all in one app. No sign-in is required, and it supports many common formats.

## Download for Windows · 1.0.5

For **Windows x64**, choose either of these two installers:

- [Download the EXE installer (recommended)](https://github.com/hbwsmile/office-simple/releases/download/v1.0.5/Qingjian_1.0.5_x64-setup.exe) · Double-click to run it, then follow the setup wizard.
- [Download the MSI package](https://github.com/hbwsmile/office-simple/releases/download/v1.0.5/Qingjian_1.0.5_x64_en-US.msi) · Suitable for deployment with Windows Installer.

Running the app requires the **Microsoft Edge WebView2 Runtime**. If it is not on the computer, [download WebView2 from Microsoft](https://developer.microsoft.com/microsoft-edge/webview2/#download-section). This version can register Qingjian as the default opener for supported files, and it adds an About view plus English and Chinese menus.

[Read the user manual](docs/使用手册.md) · [View the release page](https://github.com/hbwsmile/office-simple/releases/tag/v1.0.5)

## Android phones

Qingjian uses the Tauri 2 Android target and shares the Chinese editor with the web and desktop versions. Use a recent Android system WebView. The debug-build commands below target ARM64 phones; the minimum install version is Android 7.0 (API 24). Older WebViews may not support some features.

- The home screen can open DOCX, XLSX, and PPTX files directly. You can also create a document, spreadsheet, or presentation, or open text, PDF, and images.
- Swipe the toolbar left or right to see more actions. In a spreadsheet, tap to select a cell, then tap again or tap the formula bar to enter content. In a presentation, you can drag objects and drag a corner to resize; during a slideshow, tap to turn pages and to exit.
- **Save** and autosave both write a copy into Qingjian’s app directory on the phone and do not overwrite the imported original. Use **Export** to save an Office file or text file elsewhere with the system file picker. PDFs and images are view-only. Before clearing app data or uninstalling, export any files you need to keep.

## Open and save

> **Back up important files first.** When you open an Office or text file from File Explorer, Qingjian may write back to the original file as soon as it opens. Complex layout, animations, and similar features may be lost, and XLSX reads only the first worksheet. To keep the original, create a blank document, spreadsheet, or presentation from the home screen, then click **Import**. For text, click **Open text** from the home screen.

After installation, right-click a copy of the file → **打开方式** (Open with) → **选择其他应用** (Choose another app) → **Qingjian（青简）**. Choose **始终** (Always) so you can double-click to open files of the same type. You can also set this by extension in Windows **设置 → 应用 → 默认应用** (Settings → Apps → Default apps).

On the Windows desktop home screen, click **Set as default open method**. Qingjian registers every format it can open: DOCX, XLSX, PPTX, MD, TXT, LOG, CSV, JSON, XML, YML, YAML, INI, CFG, PDF, PNG, JPG, JPEG, GIF, WEBP, BMP, and `.qj`. Where Windows allows it, Qingjian also becomes the default open method for those extensions. Windows 10 often blocks a silent default change. In that case Qingjian still completes the registration the system allows, then opens the Windows default-apps page for Qingjian. The home screen lists which extensions are already the default and which still need confirmation. The installer registers the same extensions so a fresh install can associate them. Finishing setup does not mean Qingjian is already the default if Windows still requires confirmation.

## Language and About

The interface starts in English. Use the **English** and **中文** switch on the home screen, About view, or file-tab bar to change the menus, dialogs, and default-open action. Qingjian remembers the choice. Text you typed in a document stays as you wrote it.

Click **About** to see the product name and the version from the current app build.

The desktop version saves files in the local directory shown on the home screen, using the `.qj` format. If the top of the editor shows **Save to**, check the write-back path. The web version stores data only in the current browser’s IndexedDB. When sharing a document, spreadsheet, or presentation, use the editor’s **Export** button.

## File tabs, outline, and image controls (current source version)

- Click **Home** at the top to keep opening other files, click a tab to switch, and click **×** to close a tab; this does not delete the file. Edits are saved before switching or closing; if saving fails, the current page is kept. The tab list is kept only for the current run.
- Click **Outline** to expand or collapse the outline. Word documents generate an outline from **Heading 1** through **Heading 6**. PDFs show embedded bookmarks, and you can also enter a page number to jump. Click an entry to go there; on a phone the outline collapses automatically.
- When viewing an image, scroll the mouse wheel to zoom around the pointer, and hold the left button and drag to pan. On a phone, zoom with the toolbar, then swipe to look around after zooming in; tap **Fit window** to restore the full image.

## Supported formats

| Type | Formats | Common actions |
| --- | --- | --- |
| Document | DOCX | Edit body text and headings, insert tables and images, import and export |
| Spreadsheet | XLSX | Set cell formats, use formulas such as SUM and IF, import and export |
| Presentation | PPTX | Arrange slides, add text and shapes, scroll continuously or present page by page, import and export |
| Text | MD, TXT, LOG, CSV, JSON, XML, YML, YAML, INI, CFG | Plain-text editing; Markdown can be previewed simply |
| Reading | PDF, PNG, JPG, JPEG, GIF, WebP, BMP | Read-only viewing and zooming; PDFs support continuous scrolling |

## Run from source

### Web version

```bash
npm ci
npm run dev
```

Open the local address shown in the browser. Production build:

```bash
npm run build
npm run preview
```

### Desktop version

You need Rust and the Tauri dependencies for the current system (on Linux, WebKitGTK 4.1 and related packages).

```bash
npm ci
npm run desktop:dev
```

To package:

```bash
npm run desktop:build
```

Linux build output is in `src-tauri/target/release/` and `src-tauri/target/release/bundle/`. Windows installers require Visual Studio Build Tools and WebView2 on Windows, then the same packaging command.

### Android debug package

Install Node.js, Rust stable, JDK 21, and the Android SDK command-line tools. Set `JAVA_HOME` and `ANDROID_HOME`, and add the SDK’s `cmdline-tools/latest/bin` and `platform-tools` to `PATH`. The repository already includes the Android project, so you do not need to initialize it again. The following is a Linux example:

```bash
sdkmanager "platform-tools" "platforms;android-37.0" "build-tools;37.0.0" "ndk;28.2.13676358"
export NDK_HOME="$ANDROID_HOME/ndk/28.2.13676358"
rustup target add aarch64-linux-android
npm ci
npm run android:debug
```

This produces `src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk` (contains only `arm64-v8a`, uses an Android debug certificate, and is not an official release package). After connecting a phone that has allowed USB debugging, you can install that file with `adb install -r`, or use `npm run android:dev` for live debugging.

### Browser regression checks

After running `npx playwright install chromium`, run `npm test`, or set `CHROME_PATH` to a local Chrome. The full test suite builds once, then checks phone layout and Office import/export, file switching and saving, Word/PDF outlines, image wheel zoom and drag, and simulated Android and Windows communication. To run only the basic phone checks, use `npm run test:phone`; set `PHONE_SHOTS` to save screenshots from that suite. The system file picker and soft keyboard still need verification on a real device.

## Qingjian Windows performance measurements

Measurement date: 2027-01-01. All numbers come from measurements on this machine or from installer sizes on the GitHub release page. There are no estimated values.

### Conclusion

On this computer, the current Qingjian build has a very small installer, a cold start to the home screen of about 1.1 seconds, and idle CPU close to 0. In the same test it opened sample docx, sample xlsx, sample pptx, sample pdf, and sample txt. Idle memory was about 452 MB, higher than LibreOffice Writer on this machine and lower than WPS on this machine. Microsoft Office was not installed, so there are no runtime numbers for it.

### Test subjects

| Item | Measured value |
| --- | --- |
| Program size | 9,670,656 bytes (9.22 MiB) |
| Program file version / product version | 1.0.1 / 1.0.1 |
| Program product name | Qingjian |
| Tauri config version | 1.0.1 (`productName`: Qingjian) |
| Source location | Branch `cursor/open-file-progress-3f5e`, commit `b812206` |
| NSIS installer | `Qingjian_1.0.1_x64-setup.exe`, 2,886,535 bytes (2.75 MiB), file version 1.0.1 |
| MSI installer | `Qingjian_1.0.1_x64_en-US.msi`, 3,842,048 bytes (3.66 MiB) |

Program SHA-256: `B7E02CD5D8631CF07DC5C19FC23CEC404120381370227EEE3B751EE2489B79B1`  
NSIS SHA-256: `A397C6DBEC1E2B0FCFC3B36FAB66C0AC3BC94FC772DA56F41343402504010701`  
MSI SHA-256: `F03C6EF93161C43E192A905ADD5C5460C6F33417BF4BFD22BBA8BD6038140A17`

The Qingjian already installed on this machine is also 9,670,656 bytes, but its hash differs from the current build above. Runtime measurements in this test used only the current build of the program.

Sizes on the GitHub release page are **release sizes**, not runtime measurements from this test:

| Release asset | Release size |
| --- | --- |
| v1.0.2 `Qingjian_1.0.2_x64-setup.exe` | 4,623,516 bytes (4.41 MiB) |
| v1.0.2 `Qingjian_1.0.2_x64_en-US.msi` | 6,627,328 bytes (6.32 MiB) |
| v1.0.1 `Qingjian_1.0.1_x64-setup.exe` | 2,840,328 bytes (2.71 MiB) |
| v1.0.1 `Qingjian_1.0.1_x64_en-US.msi` | 3,801,088 bytes (3.63 MiB) |

The current local 1.0.1 NSIS build is 2,886,535 bytes, and the MSI is 3,842,048 bytes.

### Test machine

| Item | Measured value |
| --- | --- |
| System | Windows 10 Home 10.0.18362 64-bit |
| CPU | AMD Ryzen 7 PRO 4750U, 8 cores 16 threads |
| Memory | 16,114,076 KB visible memory (about 15.4 GiB) |
| WebView2 | 159.0.4402.78 |

Office software already installed on this machine and measurable with the same method:

- LibreOffice 26.8.3.1, install directory about 706,096,686 bytes (673.4 MiB)
- WPS Office 12.1.0.30321, install directory about 1,503,436,219 bytes (1,433.8 MiB)

Microsoft Office: no Word / Excel / PowerPoint executables were found. The Microsoft Office directory on this machine contained only an empty `Office` directory. Therefore there are no Microsoft Office start, memory, or open-time numbers.

### Method

1. Open copies only. This report refers to those copies as sample docx / xlsx / pptx / pdf / txt, and does not quote body text, cell contents, slide text, or paths that could identify the source.
2. Cold start: first confirm the target process is not running, then start the program. For Qingjian, two times were recorded: when the window became visible, and when the home screen showed **新建文档** (New document). For LibreOffice Writer and WPS, the time was recorded when the main window title showed a usable interface. Qingjian was measured 7 times; each of the other two programs was measured 5 times; the median was taken.
3. Idle: after the home screen or a blank document appeared, wait another 6 seconds and record the working set; then sample CPU continuously for 8 seconds. Qingjian counts its own process tree, including its WebView2 child processes. LibreOffice counts `soffice` / `soffice.bin` and related processes. WPS counts `wps` / `et` / `wpp` / `wpspdf` and related processes.
4. Open a file: Qingjian is first started to the home screen, then the copy path is handed to the running instance, and timing runs until the interface shows the save path, or until the PDF page count is ready. LibreOffice and WPS are timed from process start until the window title shows the corresponding sample filename. Each format was measured 3 times; the median was taken.
5. Copy sizes used for opening: sample docx 612,563 bytes, sample xlsx 64,603 bytes, sample pptx 137,178 bytes, sample pdf 774,560 bytes, sample txt 6,962 bytes.
6. Another sample xlsx of 81,747 bytes failed to open in Qingjian. It is recorded separately and is not included in the successful-open medians above.

### Measurement tables

#### Size

| Item | Qingjian current build | LibreOffice | WPS |
| --- | --- | --- | --- |
| Recommended installer | NSIS 2,886,535 bytes | Installer not measured this time | Installer not measured this time |
| Other installer | MSI 3,842,048 bytes | — | — |
| Main program | 9,670,656 bytes | `soffice.bin` 2,731,352 bytes | `wps.exe` 1,328,632 bytes |
| Installed directory | Installed Qingjian directory on this machine 9,753,281 bytes | 706,096,686 bytes | 1,503,436,219 bytes |

The LibreOffice and WPS main programs are smaller than the Qingjian main program, but their full install directories are much larger. Install-directory size is disk usage, not start speed.

#### Cold start and idle

| Metric | Qingjian | LibreOffice Writer | WPS |
| --- | --- | --- | --- |
| Window-visible median | 19 ms (7 runs: 32, 19, 20, 18, 19, 18, 21) | — | — |
| Usable-interface median | Home screen 1,104 ms (7 runs: 1210, 1100, 1104, 1101, 1121, 1112, 1085) | 1,281 ms (5 runs: 1316, 1235, 1244, 1281, 1284) | 959 ms (5 runs: 1173, 991, 952, 959, 931) |
| Idle working-set median | 452.1 MB | 258.5 MB | 621.7 MB |
| Idle private-memory median | 308.2 MB | 190.2 MB | 337.8 MB |
| Idle CPU median (per-core basis) | 0.20% | 0% | 11.13% |
| Idle CPU median (whole machine, 16-thread basis) | 0.012% | 0% | First 4.822%, then about 0.6%–0.7% |

The Qingjian window appears first, and the home-screen content is ready about 1 second later. The time until a user can start working should be counted from when the home screen is ready.

The first WPS idle sample on a per-core basis was 77.15%; the next 4 were between 9.38% and 11.52%. These are the values measured at that time and include WPS background activity.

#### Opening sample files

Qingjian open time is counted from “home screen already ready.” LibreOffice and WPS are counted from process start, so their times include each program’s start time.

| File | Qingjian open median | Qingjian working-set median after open | LibreOffice open median | LibreOffice working-set median after open | WPS open median | WPS working-set median after open |
| --- | --- | --- | --- | --- | --- | --- |
| sample docx | 738 ms (786, 720, 738) | 560.0 MB | 1,818 ms (1818, 1828, 1809) | 341.6 MB | 646 ms (658, 646, 618) | 785.1 MB |
| sample xlsx | 530 ms (523, 530, 540) | 501.7 MB | 1,642 ms (4335, 1642, 1614) | 276.5 MB | 755 ms (765, 749, 755) | 704.8 MB |
| sample pptx | 308 ms (289, 308, 318) | 486.5 MB | 1,276 ms (1585, 1276, 1253) | 215.1 MB | 742 ms (952, 736, 742) | 755.1 MB |
| sample pdf | 405 ms (404, 407, 405) | 640.5 MB | 2,781 ms (3260, 2781, 2693) | 330.2 MB | 820 ms (991, 820, 801) | 796.9 MB |
| sample txt | 255 ms (255, 261, 245) | 473.1 MB | 1,328 ms (1405, 1328, 1328) | 285.0 MB | 2,477 ms (2477, 2503, 2439) | 797.5 MB |

When WPS opened sample txt, it first showed an Open With dialog. The first automatic detection did not handle that dialog, and all 3 runs timed out at 45 seconds. The same file was then remeasured: the first item was selected and open was confirmed, and the window title showed sample txt. The WPS txt row in the table above uses the 3 successful remeasurement results.

Another sample xlsx of 81,747 bytes:

| Software | Result |
| --- | --- |
| Qingjian | Failed. After about 356 ms the interface reported an error and did not enter the spreadsheet |
| LibreOffice Calc | Succeeded, 1,364 ms |
| WPS Spreadsheets | Succeeded, 883 ms |

### What these numbers mean for ordinary users

- Download: the current NSIS installer is about 2.75 MiB, and the MSI is about 3.66 MiB. Compared with the LibreOffice and WPS directories already installed on this machine, Qingjian also uses little disk after installation.
- Start: after opening Qingjian, you can see the home screen and start creating or opening files in about 1.1 seconds. The window itself appears earlier, but the home screen is not ready yet at that point.
- Idle: when the home screen is left sitting unused, CPU is almost idle. The working set is about 452 MB, and after opening sample pdf it rises to about 641 MB. This 16 GB computer can keep it open at the same time, but it is not a process in the tens-of-MB range.
- Open: in this test, all 5 sample file types opened in Qingjian in under 1 second. Everyday short documents, spreadsheets, presentations, PDFs, and text files have a short wait.
- Capability boundary: Qingjian can complete the opens above, but not every xlsx can be opened. In this test, one real spreadsheet failed in Qingjian, while LibreOffice and WPS could open the same copy.

### Test limits

- Measured only on this one Windows 10 computer; the results cannot be taken directly as representative of other machines.
- Cold start means “start again after the process is not running.” After repeated runs the disk cache is warm; the first Qingjian home-screen ready time was 1,210 ms, and the median was 1,104 ms.
- Qingjian depends on WebView2 already installed on the machine. The time and size of a first WebView2 install are not included.
- Qingjian open time is counted from when the home screen is already ready; LibreOffice and WPS open times include start. The two columns cannot be treated directly as the same kind of “double-click a file” duration.
- Memory uses the working set, and different programs have different process models. Qingjian includes WebView2 child processes; WPS includes multiple background processes.
- The samples are a small number of copies, not a large-file stress test, and not a full compatibility check.
- When opening from a File Explorer path, Qingjian may write back to the copy. This test opened copies only, and the original-file hashes stayed unchanged after the test.
- Microsoft Office was not installed, so there are no comparison numbers.
- v1.0.2 installer sizes come from the GitHub release page, not from runtime measurement after downloading them again on this machine.
- Product code was not changed, no new version was released, and no opened files were committed or uploaded to GitHub.

## License

Qingjian is licensed under the [Apache License 2.0](LICENSE).
