; Register Qingjian as an available handler without silently replacing
; an existing default app for Office formats. Users can still pick Qingjian
; in Open with / Default apps, and uninstall restores previous defaults.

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

!macro NSIS_HOOK_POSTINSTALL
  ; Tauri's APP_ASSOCIATE writes Qingjian as the Classes default. Put back any
  ; previous Office handler so WordPad / Office stay in place until the user chooses.
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "docx" "Qingjian.docx"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "xlsx" "Qingjian.xlsx"
  !insertmacro QJ_KEEP_EXISTING_DEFAULT "pptx" "Qingjian.pptx"

  !insertmacro QJ_REGISTER_OPENWITH "docx" "Qingjian.docx"
  !insertmacro QJ_REGISTER_OPENWITH "xlsx" "Qingjian.xlsx"
  !insertmacro QJ_REGISTER_OPENWITH "pptx" "Qingjian.pptx"
  !insertmacro QJ_REGISTER_OPENWITH "qj" "Qingjian.qj"

  WriteRegStr ${SHELL_CONTEXT} "Software\Classes\Applications\${MAINBINARYNAME}.exe\shell\open\command" "" '"$INSTDIR\${MAINBINARYNAME}.exe" "%1"'
  WriteRegStr ${SHELL_CONTEXT} "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".docx" ""
  WriteRegStr ${SHELL_CONTEXT} "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".xlsx" ""
  WriteRegStr ${SHELL_CONTEXT} "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".pptx" ""
  WriteRegStr ${SHELL_CONTEXT} "Software\Classes\Applications\${MAINBINARYNAME}.exe\SupportedTypes" ".qj" ""

  WriteRegStr ${SHELL_CONTEXT} "Software\Qingjian\Capabilities" "ApplicationName" "Qingjian"
  WriteRegStr ${SHELL_CONTEXT} "Software\Qingjian\Capabilities" "ApplicationDescription" "Qingjian office suite"
  WriteRegStr ${SHELL_CONTEXT} "Software\Qingjian\Capabilities\FileAssociations" ".docx" "Qingjian.docx"
  WriteRegStr ${SHELL_CONTEXT} "Software\Qingjian\Capabilities\FileAssociations" ".xlsx" "Qingjian.xlsx"
  WriteRegStr ${SHELL_CONTEXT} "Software\Qingjian\Capabilities\FileAssociations" ".pptx" "Qingjian.pptx"
  WriteRegStr ${SHELL_CONTEXT} "Software\Qingjian\Capabilities\FileAssociations" ".qj" "Qingjian.qj"
  WriteRegStr ${SHELL_CONTEXT} "Software\RegisteredApplications" "Qingjian" "Software\Qingjian\Capabilities"

  !insertmacro UPDATEFILEASSOC
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  DeleteRegValue ${SHELL_CONTEXT} "Software\Classes\.docx\OpenWithProgids" "Qingjian.docx"
  DeleteRegValue ${SHELL_CONTEXT} "Software\Classes\.xlsx\OpenWithProgids" "Qingjian.xlsx"
  DeleteRegValue ${SHELL_CONTEXT} "Software\Classes\.pptx\OpenWithProgids" "Qingjian.pptx"
  DeleteRegValue ${SHELL_CONTEXT} "Software\Classes\.qj\OpenWithProgids" "Qingjian.qj"
  DeleteRegKey ${SHELL_CONTEXT} "Software\Classes\Applications\${MAINBINARYNAME}.exe"
  DeleteRegKey ${SHELL_CONTEXT} "Software\Qingjian\Capabilities"
  DeleteRegValue ${SHELL_CONTEXT} "Software\RegisteredApplications" "Qingjian"
  !insertmacro UPDATEFILEASSOC
!macroend
