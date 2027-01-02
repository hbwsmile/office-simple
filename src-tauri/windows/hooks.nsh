; Register Qingjian for every supported extension so a fresh install can associate
; them. Keep an existing default app in place. Windows 10 often still requires the
; user to confirm the default in Settings; do not treat install as already default.

!ifndef SHELL_CONTEXT
  !define SHELL_CONTEXT SHCTX
!endif

!macro QJ_KEEP_EXISTING_DEFAULT EXT FILECLASS
  ReadRegStr $R1 ${SHELL_CONTEXT} "Software\Classes\.${EXT}" "${FILECLASS}_backup"
  ${If} $R1 == ""
    ; No previous per-user default. Keep Qingjian only when the machine also
    ; has no handler, so a fresh install can associate this extension.
    ReadRegStr $R2 HKLM "Software\Classes\.${EXT}" ""
    ${If} $R2 == ""
    ${OrIf} $R2 == "${FILECLASS}"
      WriteRegStr ${SHELL_CONTEXT} "Software\Classes\.${EXT}" "" "${FILECLASS}"
    ${Else}
      DeleteRegValue ${SHELL_CONTEXT} "Software\Classes\.${EXT}" ""
    ${EndIf}
  ${ElseIf} $R1 != "${FILECLASS}"
    WriteRegStr ${SHELL_CONTEXT} "Software\Classes\.${EXT}" "" "$R1"
  ${EndIf}
!macroend

!macro QJ_REGISTER_OPENWITH EXT FILECLASS
  WriteRegStr ${SHELL_CONTEXT} "Software\Classes\.${EXT}\OpenWithProgids" "${FILECLASS}" ""
!macroend

!macro QJ_REGISTER_SUPPORTED EXT
  WriteRegStr ${SHELL_CONTEXT} "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".${EXT}" ""
!macroend

!macro QJ_REGISTER_CAPABILITY EXT FILECLASS
  WriteRegStr ${SHELL_CONTEXT} "Software\Qingjian\Capabilities\FileAssociations" ".${EXT}" "${FILECLASS}"
!macroend

!macro QJ_UNREGISTER_OPENWITH EXT FILECLASS
  DeleteRegValue ${SHELL_CONTEXT} "Software\Classes\.${EXT}\OpenWithProgids" "${FILECLASS}"
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ; Tauri's APP_ASSOCIATE writes Qingjian as the Classes default. Restore any
  ; previous handler. If neither the user nor the machine had a default, keep
  ; Qingjian so a fresh install can associate the extension. Windows may still
  ; ask the user to confirm before Qingjian becomes the default open method.
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "docx" "Qingjian.docx"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "xlsx" "Qingjian.xlsx"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "pptx" "Qingjian.pptx"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "pdf" "Qingjian.pdf"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "png" "Qingjian.png"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "jpg" "Qingjian.jpg"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "jpeg" "Qingjian.jpeg"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "gif" "Qingjian.gif"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "webp" "Qingjian.webp"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "bmp" "Qingjian.bmp"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "md" "Qingjian.md"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "txt" "Qingjian.txt"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "log" "Qingjian.log"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "csv" "Qingjian.csv"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "json" "Qingjian.json"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "xml" "Qingjian.xml"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "yml" "Qingjian.yml"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "yaml" "Qingjian.yaml"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "ini" "Qingjian.ini"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "cfg" "Qingjian.cfg"

  !insertmacro QJ_REGISTER_OPENWITH "docx" "Qingjian.docx"
  !insertmacro QJ_REGISTER_OPENWITH "xlsx" "Qingjian.xlsx"
  !insertmacro QJ_REGISTER_OPENWITH "pptx" "Qingjian.pptx"
  !insertmacro QJ_REGISTER_OPENWITH "qj" "Qingjian.qj"
  !insertmacro QJ_REGISTER_OPENWITH "pdf" "Qingjian.pdf"
  !insertmacro QJ_REGISTER_OPENWITH "png" "Qingjian.png"
  !insertmacro QJ_REGISTER_OPENWITH "jpg" "Qingjian.jpg"
  !insertmacro QJ_REGISTER_OPENWITH "jpeg" "Qingjian.jpeg"
  !insertmacro QJ_REGISTER_OPENWITH "gif" "Qingjian.gif"
  !insertmacro QJ_REGISTER_OPENWITH "webp" "Qingjian.webp"
  !insertmacro QJ_REGISTER_OPENWITH "bmp" "Qingjian.bmp"
  !insertmacro QJ_REGISTER_OPENWITH "md" "Qingjian.md"
  !insertmacro QJ_REGISTER_OPENWITH "txt" "Qingjian.txt"
  !insertmacro QJ_REGISTER_OPENWITH "log" "Qingjian.log"
  !insertmacro QJ_REGISTER_OPENWITH "csv" "Qingjian.csv"
  !insertmacro QJ_REGISTER_OPENWITH "json" "Qingjian.json"
  !insertmacro QJ_REGISTER_OPENWITH "xml" "Qingjian.xml"
  !insertmacro QJ_REGISTER_OPENWITH "yml" "Qingjian.yml"
  !insertmacro QJ_REGISTER_OPENWITH "yaml" "Qingjian.yaml"
  !insertmacro QJ_REGISTER_OPENWITH "ini" "Qingjian.ini"
  !insertmacro QJ_REGISTER_OPENWITH "cfg" "Qingjian.cfg"

  WriteRegStr ${SHELL_CONTEXT} "Software\Classes\Applications\${MAINBINARYNAME}.exe\shell\open\command" "" '"$INSTDIR\${MAINBINARYNAME}.exe" "%1"'
  !insertmacro QJ_REGISTER_SUPPORTED "docx"
  !insertmacro QJ_REGISTER_SUPPORTED "xlsx"
  !insertmacro QJ_REGISTER_SUPPORTED "pptx"
  !insertmacro QJ_REGISTER_SUPPORTED "qj"
  !insertmacro QJ_REGISTER_SUPPORTED "pdf"
  !insertmacro QJ_REGISTER_SUPPORTED "png"
  !insertmacro QJ_REGISTER_SUPPORTED "jpg"
  !insertmacro QJ_REGISTER_SUPPORTED "jpeg"
  !insertmacro QJ_REGISTER_SUPPORTED "gif"
  !insertmacro QJ_REGISTER_SUPPORTED "webp"
  !insertmacro QJ_REGISTER_SUPPORTED "bmp"
  !insertmacro QJ_REGISTER_SUPPORTED "md"
  !insertmacro QJ_REGISTER_SUPPORTED "txt"
  !insertmacro QJ_REGISTER_SUPPORTED "log"
  !insertmacro QJ_REGISTER_SUPPORTED "csv"
  !insertmacro QJ_REGISTER_SUPPORTED "json"
  !insertmacro QJ_REGISTER_SUPPORTED "xml"
  !insertmacro QJ_REGISTER_SUPPORTED "yml"
  !insertmacro QJ_REGISTER_SUPPORTED "yaml"
  !insertmacro QJ_REGISTER_SUPPORTED "ini"
  !insertmacro QJ_REGISTER_SUPPORTED "cfg"

  WriteRegStr ${SHELL_CONTEXT} "Software\Qingjian\Capabilities" "ApplicationName" "Qingjian"
  WriteRegStr ${SHELL_CONTEXT} "Software\Qingjian\Capabilities" "ApplicationDescription" "Qingjian office suite"
  !insertmacro QJ_REGISTER_CAPABILITY "docx" "Qingjian.docx"
  !insertmacro QJ_REGISTER_CAPABILITY "xlsx" "Qingjian.xlsx"
  !insertmacro QJ_REGISTER_CAPABILITY "pptx" "Qingjian.pptx"
  !insertmacro QJ_REGISTER_CAPABILITY "qj" "Qingjian.qj"
  !insertmacro QJ_REGISTER_CAPABILITY "pdf" "Qingjian.pdf"
  !insertmacro QJ_REGISTER_CAPABILITY "png" "Qingjian.png"
  !insertmacro QJ_REGISTER_CAPABILITY "jpg" "Qingjian.jpg"
  !insertmacro QJ_REGISTER_CAPABILITY "jpeg" "Qingjian.jpeg"
  !insertmacro QJ_REGISTER_CAPABILITY "gif" "Qingjian.gif"
  !insertmacro QJ_REGISTER_CAPABILITY "webp" "Qingjian.webp"
  !insertmacro QJ_REGISTER_CAPABILITY "bmp" "Qingjian.bmp"
  !insertmacro QJ_REGISTER_CAPABILITY "md" "Qingjian.md"
  !insertmacro QJ_REGISTER_CAPABILITY "txt" "Qingjian.txt"
  !insertmacro QJ_REGISTER_CAPABILITY "log" "Qingjian.log"
  !insertmacro QJ_REGISTER_CAPABILITY "csv" "Qingjian.csv"
  !insertmacro QJ_REGISTER_CAPABILITY "json" "Qingjian.json"
  !insertmacro QJ_REGISTER_CAPABILITY "xml" "Qingjian.xml"
  !insertmacro QJ_REGISTER_CAPABILITY "yml" "Qingjian.yml"
  !insertmacro QJ_REGISTER_CAPABILITY "yaml" "Qingjian.yaml"
  !insertmacro QJ_REGISTER_CAPABILITY "ini" "Qingjian.ini"
  !insertmacro QJ_REGISTER_CAPABILITY "cfg" "Qingjian.cfg"
  WriteRegStr ${SHELL_CONTEXT} "Software\RegisteredApplications" "Qingjian" "Software\Qingjian\Capabilities"

  !insertmacro UPDATEFILEASSOC
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  !insertmacro QJ_UNREGISTER_OPENWITH "docx" "Qingjian.docx"
  !insertmacro QJ_UNREGISTER_OPENWITH "xlsx" "Qingjian.xlsx"
  !insertmacro QJ_UNREGISTER_OPENWITH "pptx" "Qingjian.pptx"
  !insertmacro QJ_UNREGISTER_OPENWITH "qj" "Qingjian.qj"
  !insertmacro QJ_UNREGISTER_OPENWITH "pdf" "Qingjian.pdf"
  !insertmacro QJ_UNREGISTER_OPENWITH "png" "Qingjian.png"
  !insertmacro QJ_UNREGISTER_OPENWITH "jpg" "Qingjian.jpg"
  !insertmacro QJ_UNREGISTER_OPENWITH "jpeg" "Qingjian.jpeg"
  !insertmacro QJ_UNREGISTER_OPENWITH "gif" "Qingjian.gif"
  !insertmacro QJ_UNREGISTER_OPENWITH "webp" "Qingjian.webp"
  !insertmacro QJ_UNREGISTER_OPENWITH "bmp" "Qingjian.bmp"
  !insertmacro QJ_UNREGISTER_OPENWITH "md" "Qingjian.md"
  !insertmacro QJ_UNREGISTER_OPENWITH "txt" "Qingjian.txt"
  !insertmacro QJ_UNREGISTER_OPENWITH "log" "Qingjian.log"
  !insertmacro QJ_UNREGISTER_OPENWITH "csv" "Qingjian.csv"
  !insertmacro QJ_UNREGISTER_OPENWITH "json" "Qingjian.json"
  !insertmacro QJ_UNREGISTER_OPENWITH "xml" "Qingjian.xml"
  !insertmacro QJ_UNREGISTER_OPENWITH "yml" "Qingjian.yml"
  !insertmacro QJ_UNREGISTER_OPENWITH "yaml" "Qingjian.yaml"
  !insertmacro QJ_UNREGISTER_OPENWITH "ini" "Qingjian.ini"
  !insertmacro QJ_UNREGISTER_OPENWITH "cfg" "Qingjian.cfg"
  DeleteRegKey ${SHELL_CONTEXT} "Software\Classes\Applications\${MAINBINARYNAME}.exe"
  DeleteRegKey ${SHELL_CONTEXT} "Software\Qingjian\Capabilities"
  DeleteRegValue ${SHELL_CONTEXT} "Software\RegisteredApplications" "Qingjian"
  !insertmacro UPDATEFILEASSOC
!macroend
