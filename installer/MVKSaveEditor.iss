; MVK Save Editor - Windows installer (Inno Setup 6.7+). Built by scripts\build_installer.bat.
; MVK Save Editor is a modified version of Save Garage (Copyright (C) 2026 NotHGM), GNU GPL v3 with the terms in NOTICE.

#ifndef AppVersion
  #define AppVersion "2.0.2"
#endif

[Setup]
AppId={{503165FF-BE8B-4B7B-A9EB-CF90DFD7F151}
AppName=MVK Save Editor
AppVersion={#AppVersion}
AppVerName=MVK Save Editor {#AppVersion}
AppPublisher=MVK
AppComments=Based on Save Garage by NotHGM
VersionInfoVersion={#AppVersion}
VersionInfoDescription=MVK Save Editor Setup
DefaultDirName={autopf}\MVK Save Editor
DefaultGroupName=MVK Save Editor
DisableProgramGroupPage=yes
; 2.0.1: installed for the current user ({autopf} is %LOCALAPPDATA%\Programs), so neither the setup nor an update shows a
; UAC prompt; no all-users choice, so the two kinds of install never mix. An earlier all-users copy in Program Files is
; uninstalled once (that one step asks for UAC); the app itself adds the PS5 firewall rules when they are missing.
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
LicenseFile=..\LICENSE
SetupIconFile=..\assets\icon.ico
UninstallDisplayIcon={app}\MVKSaveEditor.exe
UninstallDisplayName=MVK Save Editor
WizardStyle=modern dark
WizardImageFile=wizard-164.bmp,wizard-328.bmp
WizardSmallImageFile=small-55.bmp,small-110.bmp
WizardImageStretch=no
CloseApplications=force
RestartApplications=no
UsePreviousAppDir=yes
UsePreviousTasks=yes
Compression=lzma2/max
SolidCompression=yes
OutputDir=..\build_out\installer
OutputBaseFilename=MVKSaveEditor-Setup

[Languages]
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"
Name: "en"; MessagesFile: "compiler:Default.isl"

[CustomMessages]
es.WebView2=Instalando Microsoft Edge WebView2 Runtime...
en.WebView2=Installing Microsoft Edge WebView2 Runtime...
es.SourceCode=Código fuente (GPL)
en.SourceCode=Source code (GPL)
es.Licenses=Licencias
en.Licenses=Licenses

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "..\build_out\dist\MVKSaveEditor\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\LICENSE"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\NOTICE"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\CREDITS.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\build_out\licenses\*"; DestDir: "{app}\licenses"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\build_out\source\MVKSaveEditor-source.zip"; DestDir: "{app}\source"; Flags: ignoreversion
Source: "MicrosoftEdgeWebview2Setup.exe"; DestDir: "{tmp}"; Flags: deleteafterinstall; Check: NeedsWebView2

[InstallDelete]
; an update replaces the program files only; the user's data lives in %LOCALAPPDATA%\MVKSaveEditor and is kept
Type: filesandordirs; Name: "{app}\_internal"

[Icons]
Name: "{autoprograms}\MVK Save Editor"; Filename: "{app}\MVKSaveEditor.exe"
Name: "{autoprograms}\MVK Save Editor - {cm:Licenses}"; Filename: "{app}\licenses"
Name: "{autoprograms}\MVK Save Editor - {cm:SourceCode}"; Filename: "{app}\source"
Name: "{autodesktop}\MVK Save Editor"; Filename: "{app}\MVKSaveEditor.exe"; Tasks: desktopicon

[Run]
Filename: "{tmp}\MicrosoftEdgeWebview2Setup.exe"; Parameters: "/silent /install"; StatusMsg: "{cm:WebView2}"; Flags: waituntilterminated; Check: NeedsWebView2
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall delete rule name=all dir=in program=""{app}\MVKSaveEditor.exe"""; Flags: runhidden waituntilterminated; Check: IsAdminInstallMode
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall add rule name=""MVK Studio PS5 TCP 1004-1005"" dir=in action=allow program=""{app}\MVKSaveEditor.exe"" profile=private,public remoteip=localsubnet enable=yes protocol=TCP localport=1004-1005"; Flags: runhidden waituntilterminated; Check: IsAdminInstallMode
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall add rule name=""MVK Studio PS5 UDP 1006"" dir=in action=allow program=""{app}\MVKSaveEditor.exe"" profile=private,public remoteip=localsubnet enable=yes protocol=UDP localport=1006"; Flags: runhidden waituntilterminated; Check: IsAdminInstallMode
Filename: "{app}\MVKSaveEditor.exe"; Description: "{cm:LaunchProgram,MVK Save Editor}"; Flags: nowait postinstall runasoriginaluser

[UninstallRun]
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall delete rule name=all dir=in program=""{app}\MVKSaveEditor.exe"""; Flags: runhidden; RunOnceId: "MVKFirewall"; Check: IsAdminInstallMode

[Code]
const
  WV2Key = 'Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}';

function HasWV2(Root: Integer; Key: String): Boolean;
var
  V: String;
begin
  Result := RegQueryStringValue(Root, Key, 'pv', V) and (V <> '') and (V <> '0.0.0.0');
end;

// MIGRATION (2.0.1): the uninstall entry an all-users install (1.0.x-2.0.0, Program Files) left in HKLM
const
  OldUninstKey = 'Software\Microsoft\Windows\CurrentVersion\Uninstall\{503165FF-BE8B-4B7B-A9EB-CF90DFD7F151}_is1';

function OldUninstaller: String;
begin
  Result := '';
  if not RegQueryStringValue(HKLM64, OldUninstKey, 'UninstallString', Result) then
    RegQueryStringValue(HKLM32, OldUninstKey, 'UninstallString', Result);
  Result := RemoveQuotes(Result);
  if (Result <> '') and not FileExists(Result) then
    Result := '';
end;

// before installing: uninstall the all-users copy, so no second one is left with its own shortcuts. Elevated (the one
// UAC prompt of the move); declined or failed, the setup goes on and the old copy stays where it was
function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  Uninst, Exe, Netsh, Rule, Params: String;
  Code, I: Integer;
begin
  Result := '';
  if IsAdminInstallMode then
    exit;
  Uninst := OldUninstaller;
  if Uninst = '' then
    exit;
  Sleep(2500);                       // the updating app closes itself 1.5 s after it starts this setup (mvkupdate)
  // the same elevated run adds the PS5 firewall rules for the new place of the program (the old ones name the Program
  // Files one, and its uninstaller removes those), so the move asks once and pairing needs no second prompt
  Exe := ExpandConstant('{app}\MVKSaveEditor.exe');
  Netsh := ExpandConstant('{sys}\netsh.exe');
  Rule := ' advfirewall firewall add rule dir=in action=allow program="' + Exe + '" profile=private,public remoteip=localsubnet enable=yes';
  Params := '/c ""' + Uninst + '" /VERYSILENT /SUPPRESSMSGBOXES /NORESTART' +
            ' & "' + Netsh + '" advfirewall firewall delete rule name=all dir=in program="' + Exe + '"' +
            ' & "' + Netsh + '"' + Rule + ' name="MVK Studio PS5 TCP 1004-1005" protocol=TCP localport=1004-1005' +
            ' & "' + Netsh + '"' + Rule + ' name="MVK Studio PS5 UDP 1006" protocol=UDP localport=1006"';
  if ShellExec('runas', ExpandConstant('{cmd}'), Params, '', SW_HIDE, ewWaitUntilTerminated, Code) then
    // the uninstaller hands over to a copy of itself in the temp folder: wait until it has removed the old copy
    for I := 1 to 120 do
    begin
      if not FileExists(Uninst) then
        break;
      Sleep(500);
    end;
end;

function NeedsWebView2: Boolean;
begin
  Result := not (HasWV2(HKLM, 'SOFTWARE\WOW6432Node\' + WV2Key) or HasWV2(HKLM, 'SOFTWARE\' + WV2Key) or
                 HasWV2(HKCU, 'Software\' + WV2Key));
end;
