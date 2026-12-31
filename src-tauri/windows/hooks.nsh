; Register Qingjian as an available handler without silently replacing
; an existing default app for Office, PDF, or image formats. Users can still
; pick Qingjian in Open with / Default apps, and uninstall restores previous defaults.

!ifndef SHELL_CONTEXT
  !define SHELL_CONTEXT SHCTX
!endif

!macro QJ_KEEP_EXISTING_DEFAULT EXT FILECLASS
  ReadRegStr $R1 ${SHELL_CONTEXT} "Software\Classes\.${EXT}" "${FILECLASS}_backup"
  ${If} $R1 == ""
    ; No previous per-user default: drop the value APP_ASSOCIATE wrote so
    ; Windows keeps the machine default or asks the user to choose.
    DeleteRegValue ${SHELL_CONTEXT} "Software\Classes\.${EXT}" ""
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
  ; Tauri's APP_ASSOCIATE writes Qingjian as the Classes default. Put back any
  ; previous handler so existing apps stay in place until the user chooses.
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
  DeleteRegKey ${SHELL_CONTEXT} "Software\Classes\Applications\${MAINBINARYNAME}.exe"
  DeleteRegKey ${SHELL_CONTEXT} "Software\Qingjian\Capabilities"
  DeleteRegValue ${SHELL_CONTEXT} "Software\RegisteredApplications" "Qingjian"
  !insertmacro UPDATEFILEASSOC
!macroend
