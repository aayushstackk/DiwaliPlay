# Blocks the Windows key, Alt+Tab, Alt+Esc, Alt+F4 and Ctrl+Esc while the app runs.
# Ctrl+Alt+Del cannot be blocked. Ends by itself when the app ends.
param([int]$AppId, [string]$DataDir, [switch]$CompileOnly)

Add-Type -ReferencedAssemblies System.Windows.Forms -TypeDefinition @'
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

public static class KeyGuard {
  delegate IntPtr Hook(int code, IntPtr msg, IntPtr data);
  [DllImport("user32.dll")] static extern IntPtr SetWindowsHookEx(int id, Hook fn, IntPtr module, uint thread);
  [DllImport("user32.dll")] static extern IntPtr CallNextHookEx(IntPtr hook, int code, IntPtr msg, IntPtr data);
  [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
  [DllImport("kernel32.dll")] static extern IntPtr GetModuleHandle(string name);
  static Hook callback = Filter;

  static IntPtr Filter(int code, IntPtr msg, IntPtr data) {
    if (code >= 0) {
      int key = Marshal.ReadInt32(data);
      bool alt = (Marshal.ReadInt32(data, 8) & 0x20) != 0;
      bool ctrl = (GetAsyncKeyState(0x11) & 0x8000) != 0;
      if (key == 0x5B || key == 0x5C) return (IntPtr)1;
      if (alt && (key == 0x09 || key == 0x1B || key == 0x73)) return (IntPtr)1;
      if (ctrl && key == 0x1B) return (IntPtr)1;
    }
    return CallNextHookEx(IntPtr.Zero, code, msg, data);
  }

  public static void Run(int appId, string settings) {
    var app = Process.GetProcessById(appId);
    new Thread(() => {
      // End when the app ends or kiosk mode is turned off.
      while (!app.WaitForExit(1000)) {
        try { if (!System.IO.File.ReadAllText(settings).Contains("\"enabled\":true")) break; }
        catch (System.IO.IOException) { }
      }
      Environment.Exit(0);
    }).Start();
    SetWindowsHookEx(13, callback, GetModuleHandle(Process.GetCurrentProcess().MainModule.ModuleName), 0);
    Application.Run();
  }
}
'@

if ($CompileOnly) { 'compiled'; return }
[KeyGuard]::Run($AppId, (Join-Path $DataDir 'kiosk.json'))
