using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Threading;
using Microsoft.Win32;
using LibreBar11.Core;
using LibreBar11.Models;
using LibreBar11.Views;
using Forms = System.Windows.Forms;

namespace LibreBar11.Services
{
    public sealed record MonitorDisplayInfo(
        int DisplayNumber,
        string DeviceName,
        string HardwareId,
        string ModelLabel,
        bool IsInternal,
        bool IsPrimary,
        IntPtr MonitorHandle,
        IntPtr TaskbarHwnd);

    public static class Win32TaskbarHelper
    {
        private const int GWL_EXSTYLE = -20;
        private const int WS_EX_TOPMOST = 0x00000008;
        private const int WS_EX_TOOLWINDOW = 0x00000080;
        private const int WS_EX_NOACTIVATE = 0x08000000;

        private static readonly IntPtr HWND_TOPMOST = new(-1);
        private static readonly IntPtr HWND_TOP = IntPtr.Zero;
        private const uint SWP_NOSIZE = 0x0001;
        private const uint SWP_NOMOVE = 0x0002;
        private const uint SWP_NOZORDER = 0x0004;
        private const uint SWP_NOACTIVATE = 0x0010;
        private const uint SWP_SHOWWINDOW = 0x0040;
        private const uint SWP_NOOWNERZORDER = 0x0200;
        private const uint GW_HWNDPREV = 3;
        private const uint GA_ROOT = 2;
        private const int SW_SHOWNOACTIVATE = 4;
        private const uint MONITOR_DEFAULTTONEAREST = 2;
        private const int DWMWA_CLOAKED = 14;
        private const int MDT_EFFECTIVE_DPI = 0;

        private const int ERROR_SUCCESS = 0;
        private const int ERROR_INSUFFICIENT_BUFFER = 122;
        private const uint QDC_ONLY_ACTIVE_PATHS = 0x00000002;
        private const int DISPLAYCONFIG_DEVICE_INFO_GET_SOURCE_NAME = 1;
        private const int DISPLAYCONFIG_DEVICE_INFO_GET_TARGET_NAME = 2;
        private const uint DISPLAYCONFIG_OUTPUT_TECHNOLOGY_LVDS = 6;
        private const uint DISPLAYCONFIG_OUTPUT_TECHNOLOGY_DISPLAYPORT_EMBEDDED = 11;
        private const uint DISPLAYCONFIG_OUTPUT_TECHNOLOGY_INTERNAL = 0x80000000u;

        private const uint EVENT_SYSTEM_FOREGROUND = 0x0003;
        private const uint EVENT_SYSTEM_MENUSTART = 0x0004;
        private const uint EVENT_SYSTEM_MENUEND = 0x0005;
        private const uint EVENT_SYSTEM_CAPTURESTART = 0x0008;
        private const uint EVENT_SYSTEM_CAPTUREEND = 0x0009;
        private const uint EVENT_SYSTEM_MOVESIZEEND = 0x000B;
        private const uint EVENT_SYSTEM_DIALOGEND = 0x0011;
        private const uint EVENT_SYSTEM_SWITCHEND = 0x0015;
        private const uint EVENT_SYSTEM_MINIMIZESTART = 0x0016;
        private const uint EVENT_SYSTEM_MINIMIZEEND = 0x0017;
        private const uint EVENT_OBJECT_FOCUS = 0x8005;
        private const uint EVENT_OBJECT_LOCATIONCHANGE = 0x800B;
        private const uint EVENT_OBJECT_CLOAKED = 0x8017;
        private const uint EVENT_OBJECT_UNCLOAKED = 0x8018;
        private const uint WINEVENT_OUTOFCONTEXT = 0x0000;
        private const uint WINEVENT_SKIPOWNPROCESS = 0x0002;
        private const uint WINEVENT_HOOK_FLAGS = WINEVENT_OUTOFCONTEXT | WINEVENT_SKIPOWNPROCESS;

        public static event Action<bool>? FullscreenOrGeometryChanged;
        public static event Action? DisplayTopologyChanged;
        public static event Action? DisplaySettingsChangedImmediate;
        public static event Action<IntPtr>? ExternalInteractionDetected;

        [StructLayout(LayoutKind.Sequential)]
        public struct RECT
        {
            public int Left;
            public int Top;
            public int Right;
            public int Bottom;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct POINT
        {
            public int X;
            public int Y;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct MONITORINFO
        {
            public int cbSize;
            public RECT rcMonitor;
            public RECT rcWork;
            public uint dwFlags;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct LUID
        {
            public uint LowPart;
            public int HighPart;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct DISPLAYCONFIG_RATIONAL
        {
            public uint Numerator;
            public uint Denominator;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct DISPLAYCONFIG_PATH_SOURCE_INFO
        {
            public LUID adapterId;
            public uint id;
            public uint modeInfoIdx;
            public uint statusFlags;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct DISPLAYCONFIG_PATH_TARGET_INFO
        {
            public LUID adapterId;
            public uint id;
            public uint modeInfoIdx;
            public uint outputTechnology;
            public uint rotation;
            public uint scaling;
            public DISPLAYCONFIG_RATIONAL refreshRate;
            public uint scanLineOrdering;
            [MarshalAs(UnmanagedType.Bool)]
            public bool targetAvailable;
            public uint statusFlags;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct DISPLAYCONFIG_PATH_INFO
        {
            public DISPLAYCONFIG_PATH_SOURCE_INFO sourceInfo;
            public DISPLAYCONFIG_PATH_TARGET_INFO targetInfo;
            public uint flags;
        }

        [StructLayout(LayoutKind.Explicit, Size = 64)]
        private struct DISPLAYCONFIG_MODE_INFO
        {
            [FieldOffset(0)]
            public uint infoType;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct DISPLAYCONFIG_DEVICE_INFO_HEADER
        {
            public int type;
            public uint size;
            public LUID adapterId;
            public uint id;
        }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        private struct DISPLAYCONFIG_SOURCE_DEVICE_NAME
        {
            public DISPLAYCONFIG_DEVICE_INFO_HEADER header;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)]
            public string viewGdiDeviceName;
        }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        private struct DISPLAYCONFIG_TARGET_DEVICE_NAME
        {
            public DISPLAYCONFIG_DEVICE_INFO_HEADER header;
            public uint flags;
            public uint outputTechnology;
            public ushort edidManufactureId;
            public ushort edidProductCodeId;
            public uint connectorInstance;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 64)]
            public string monitorFriendlyDeviceName;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)]
            public string monitorDevicePath;
        }

        private enum QUERY_USER_NOTIFICATION_STATE
        {
            QUNS_NOT_PRESENT = 1,
            QUNS_BUSY = 2,
            QUNS_RUNNING_D3D_FULL_SCREEN = 3,
            QUNS_PRESENTATION_MODE = 4,
            QUNS_ACCEPTS_NOTIFICATIONS = 5
        }

        private delegate bool EnumWindowsProc(IntPtr hwnd, IntPtr lParam);
        private delegate void WinEventDelegate(IntPtr hWinEventHook, uint eventType, IntPtr hwnd, int idObject, int idChild, uint dwEventThread, uint dwmsEventTime);
        private static WinEventDelegate? _winEventProc;
        private static IntPtr _hookFg = IntPtr.Zero;
        private static IntPtr _hookMenuStart = IntPtr.Zero;
        private static IntPtr _hookMenu = IntPtr.Zero;
        private static IntPtr _hookCaptureStart = IntPtr.Zero;
        private static IntPtr _hookCapture = IntPtr.Zero;
        private static IntPtr _hookMoveSize = IntPtr.Zero;
        private static IntPtr _hookDialogEnd = IntPtr.Zero;
        private static IntPtr _hookSwitch = IntPtr.Zero;
        private static IntPtr _hookMinStart = IntPtr.Zero;
        private static IntPtr _hookMinEnd = IntPtr.Zero;
        private static IntPtr _hookFocus = IntPtr.Zero;
        private static IntPtr _hookFgLocation = IntPtr.Zero;
        private static IntPtr _hookCloak = IntPtr.Zero;
        private static readonly List<IntPtr> _hookTaskbarLocations = new();
        private static readonly HashSet<(uint Pid, uint Tid)> _hookedTaskbarThreads = new();
        private static IntPtr _hookedFgHwnd = IntPtr.Zero;
        private static uint _hookedFgPid;
        private static uint _hookedFgTid;

        private static readonly List<WeakReference<Window>> _trackedWidgets = new();
        private static DispatcherTimer? _reanchorTimer;
        private static DispatcherTimer? _shellWatchTimer;
        private static DispatcherTimer? _displayTopologyTimer;
        private static int _displayTopologyPass;
        private static int _reanchorPass;
        private static int _shellWatchTicks;
        private static bool _wasShellOverlayOpen;
        private static bool _forceReassertOnNextPass;
        private static readonly Dictionary<IntPtr, DateTime> _lastReshowByHwnd = new();
        private static readonly HashSet<IntPtr> _cachedTaskbarHwnds = new();
        private static readonly HashSet<IntPtr> _cachedRightAnchorHwnds = new();
        private static bool _displayEventsSubscribed;
        private static HwndSource? _widgetHwndSource;
        private static IntPtr _taskbarHookedHwnd = IntPtr.Zero;
        private static uint _taskbarCreatedMsg;
        private static bool _isEnsuringAboveTaskbar;
        [ThreadStatic]
        private static StringBuilder? _tlsClsBuf;

        [DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
        private static extern IntPtr FindWindow(string lpClassName, string? lpWindowName);

        [DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
        private static extern IntPtr FindWindowEx(IntPtr hwndParent, IntPtr hwndChildAfter, string? lpszClass, string? lpszWindow);

        [DllImport("user32.dll")]
        private static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

        [DllImport("user32.dll")]
        private static extern bool EnumChildWindows(IntPtr hWndParent, EnumWindowsProc lpEnumFunc, IntPtr lParam);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern uint RegisterWindowMessage(string lpString);

        [DllImport("user32.dll")]
        private static extern uint GetDpiForWindow(IntPtr hwnd);

        [DllImport("user32.dll")]
        private static extern uint GetDpiForSystem();

        [DllImport("shcore.dll")]
        private static extern int GetDpiForMonitor(IntPtr hmonitor, int dpiType, out uint dpiX, out uint dpiY);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern int GetWindowLong(IntPtr hWnd, int nIndex);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

        [DllImport("user32.dll")]
        private static extern IntPtr GetWindow(IntPtr hWnd, uint uCmd);

        [DllImport("user32.dll")]
        private static extern IntPtr GetAncestor(IntPtr hwnd, uint gaFlags);

        [DllImport("user32.dll")]
        private static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

        [DllImport("user32.dll")]
        private static extern IntPtr GetForegroundWindow();

        [DllImport("user32.dll")]
        private static extern bool AllowSetForegroundWindow(int dwProcessId);

        [DllImport("user32.dll")]
        private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int GetClassName(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);

        [DllImport("user32.dll")]
        private static extern IntPtr MonitorFromWindow(IntPtr hwnd, uint dwFlags);

        [DllImport("user32.dll")]
        private static extern IntPtr MonitorFromPoint(POINT pt, uint dwFlags);

        [DllImport("user32.dll", CharSet = CharSet.Auto)]
        private static extern bool GetMonitorInfo(IntPtr hMonitor, ref MONITORINFO lpmi);

        [DllImport("user32.dll")]
        private static extern bool IsIconic(IntPtr hWnd);

        [DllImport("user32.dll")]
        private static extern bool IsWindowVisible(IntPtr hWnd);

        [DllImport("user32.dll")]
        private static extern IntPtr SetWinEventHook(uint eventMin, uint eventMax, IntPtr hmodWinEventProc, WinEventDelegate lpfnWinEventProc, uint idProcess, uint idThread, uint dwFlags);

        [DllImport("user32.dll")]
        private static extern bool UnhookWinEvent(IntPtr hWinEventHook);

        [DllImport("shell32.dll")]
        private static extern int SHQueryUserNotificationState(out QUERY_USER_NOTIFICATION_STATE pquns);

        [DllImport("dwmapi.dll")]
        private static extern int DwmGetWindowAttribute(IntPtr hwnd, int dwAttribute, out int pvAttribute, int cbAttribute);

        [DllImport("user32.dll")]
        private static extern int GetDisplayConfigBufferSizes(uint flags, out uint numPathArrayElements, out uint numModeInfoArrayElements);

        [DllImport("user32.dll")]
        private static extern int QueryDisplayConfig(uint flags, ref uint numPathArrayElements, [Out] DISPLAYCONFIG_PATH_INFO[] pathArray, ref uint numModeInfoArrayElements, [Out] DISPLAYCONFIG_MODE_INFO[] modeInfoArray, IntPtr currentTopologyId);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int DisplayConfigGetDeviceInfo(ref DISPLAYCONFIG_SOURCE_DEVICE_NAME deviceName);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int DisplayConfigGetDeviceInfo(ref DISPLAYCONFIG_TARGET_DEVICE_NAME deviceName);

        public static void ConfigureTaskbarOverlayStyles(Window window)
        {
            var handle = new WindowInteropHelper(window).Handle;
            if (handle == IntPtr.Zero) return;
            int exStyle = GetWindowLong(handle, GWL_EXSTYLE);
            SetWindowLong(handle, GWL_EXSTYLE, exStyle | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE);
        }

        private static bool IsWindowCloaked(IntPtr hwnd)
        {
            if (hwnd == IntPtr.Zero) return false;
            return DwmGetWindowAttribute(hwnd, DWMWA_CLOAKED, out int cloaked, sizeof(int)) == 0 && cloaked != 0;
        }

        private static string GetWindowClassName(IntPtr hwnd)
        {
            if (hwnd == IntPtr.Zero) return string.Empty;
            var buf = _tlsClsBuf ??= new StringBuilder(128);
            buf.Clear();
            int clsLen = GetClassName(hwnd, buf, buf.Capacity);
            return clsLen > 0 ? buf.ToString() : string.Empty;
        }

        private static IntPtr GetRootWindowSafe(IntPtr hwnd)
        {
            if (hwnd == IntPtr.Zero) return IntPtr.Zero;
            IntPtr root = GetAncestor(hwnd, GA_ROOT);
            return root != IntPtr.Zero ? root : hwnd;
        }

        private static bool IsTaskbarWindowClass(string cls) =>
            string.Equals(cls, "Shell_TrayWnd", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "Shell_SecondaryTrayWnd", StringComparison.OrdinalIgnoreCase);

        private static bool IsTaskbarOrChild(IntPtr hwnd)
        {
            if (hwnd == IntPtr.Zero) return false;
            if (IsTaskbarWindowClass(GetWindowClassName(hwnd)))
                return true;
            IntPtr root = GetRootWindowSafe(hwnd);
            return root != hwnd && IsTaskbarWindowClass(GetWindowClassName(root));
        }

        private static bool IsShellOverlayClass(string cls) =>
            string.Equals(cls, "Windows.UI.Core.CoreWindow", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "StartMenuSizingFrame", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "ControlCenterWindow", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "SearchPane", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "TopLevelWindowForOverflowXamlIsland", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "XamlExplorerHostWindow", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "LockScreenControllerProxyWindow", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(cls, "ForegroundStaging", StringComparison.OrdinalIgnoreCase);

        private static bool IsShellOverlayWindow(IntPtr hwnd)
        {
            if (hwnd == IntPtr.Zero) return false;
            if (IsShellOverlayClass(GetWindowClassName(hwnd)))
                return true;
            IntPtr root = GetRootWindowSafe(hwnd);
            return root != hwnd && IsShellOverlayClass(GetWindowClassName(root));
        }

        public static bool IsShellOverlayWindowPublic(IntPtr hwnd) => IsShellOverlayWindow(hwnd);

        public static bool IsForegroundShellOverlayWindow()
        {
            IntPtr fgHwnd = GetForegroundWindow();
            return fgHwnd != IntPtr.Zero && IsShellOverlayWindow(fgHwnd);
        }

        private static bool IsShellOverlayOpen()
        {
            IntPtr fgHwnd = GetForegroundWindow();
            if (fgHwnd == IntPtr.Zero || !IsWindowVisible(fgHwnd) || IsIconic(fgHwnd) || IsWindowCloaked(fgHwnd))
                return false;
            if (!IsShellOverlayWindow(fgHwnd))
                return false;
            return GetWindowRect(fgHwnd, out RECT rect) && rect.Right > rect.Left && rect.Bottom > rect.Top;
        }

        private static int ExtractDisplayNumber(string deviceName, int fallbackStart, HashSet<int> used)
        {
            if (!string.IsNullOrWhiteSpace(deviceName))
            {
                int end = deviceName.Length - 1;
                while (end >= 0 && char.IsDigit(deviceName[end]))
                    end--;
                int start = end + 1;
                if (start < deviceName.Length &&
                    int.TryParse(deviceName.AsSpan(start), out int parsed) &&
                    parsed >= 1 &&
                    !used.Contains(parsed))
                {
                    used.Add(parsed);
                    return parsed;
                }
            }

            int candidate = Math.Max(1, fallbackStart);
            while (used.Contains(candidate))
                candidate++;
            used.Add(candidate);
            return candidate;
        }

        private static List<IntPtr> EnumerateTaskbarHandles()
        {
            var result = new List<IntPtr>();
            IntPtr primary = FindWindow("Shell_TrayWnd", null);
            if (primary != IntPtr.Zero)
                result.Add(primary);

            EnumWindows((hwnd, _) =>
            {
                string cls = GetWindowClassName(hwnd);
                if (string.Equals(cls, "Shell_SecondaryTrayWnd", StringComparison.OrdinalIgnoreCase) ||
                    (string.Equals(cls, "Shell_TrayWnd", StringComparison.OrdinalIgnoreCase) && !result.Contains(hwnd)))
                {
                    result.Add(hwnd);
                }
                return true;
            }, IntPtr.Zero);

            return result;
        }

        private static IntPtr ResolveRightAnchorHwnd(IntPtr taskbarHwnd, bool isPrimaryTaskbar)
        {
            if (taskbarHwnd == IntPtr.Zero) return IntPtr.Zero;

            if (isPrimaryTaskbar || string.Equals(GetWindowClassName(taskbarHwnd), "Shell_TrayWnd", StringComparison.OrdinalIgnoreCase))
            {
                return FindWindowEx(taskbarHwnd, IntPtr.Zero, "TrayNotifyWnd", null);
            }

            if (!GetWindowRect(taskbarHwnd, out RECT tbRect))
                return IntPtr.Zero;

            IntPtr mon = MonitorFromWindow(taskbarHwnd, MONITOR_DEFAULTTONEAREST);
            uint tbDpi = GetMonitorEffectiveDpi(mon, taskbarHwnd);
            double scale = tbDpi > 0 ? tbDpi / 96.0 : 1.0;
            int minLeft = tbRect.Left + (int)Math.Round(64 * scale);

            IntPtr bestHwnd = IntPtr.Zero;
            int bestLeft = int.MaxValue;
            EnumChildWindows(taskbarHwnd, (child, _) =>
            {
                if (!IsWindowVisible(child)) return true;
                string cls = GetWindowClassName(child);
                if (!string.Equals(cls, "ClockButton", StringComparison.OrdinalIgnoreCase) &&
                    !string.Equals(cls, "TrayClockWClass", StringComparison.OrdinalIgnoreCase) &&
                    !string.Equals(cls, "TrayNotifyWnd", StringComparison.OrdinalIgnoreCase))
                {
                    return true;
                }
                if (!GetWindowRect(child, out RECT r)) return true;
                if (r.Right <= r.Left) return true;
                if (r.Left <= minLeft || r.Right > tbRect.Right + 8) return true;
                if (r.Left < bestLeft)
                {
                    bestLeft = r.Left;
                    bestHwnd = child;
                }
                return true;
            }, IntPtr.Zero);

            return bestHwnd;
        }

        private static void RefreshCachedTaskbarHandles(IEnumerable<MonitorDisplayInfo> displays)
        {
            _cachedTaskbarHwnds.Clear();
            _cachedRightAnchorHwnds.Clear();
            foreach (var d in displays)
            {
                if (d.TaskbarHwnd == IntPtr.Zero) continue;
                _cachedTaskbarHwnds.Add(d.TaskbarHwnd);
                IntPtr anchor = ResolveRightAnchorHwnd(d.TaskbarHwnd, d.IsPrimary);
                if (anchor != IntPtr.Zero)
                    _cachedRightAnchorHwnds.Add(anchor);
            }
            if (_winEventProc != null)
                RefreshTaskbarLocationHooks();
        }

        private static void RefreshTaskbarLocationHooks()
        {
            if (_winEventProc == null) return;

            var desiredThreads = new HashSet<(uint Pid, uint Tid)>();
            foreach (IntPtr tbHwnd in _cachedTaskbarHwnds)
            {
                if (tbHwnd == IntPtr.Zero) continue;
                uint tid = GetWindowThreadProcessId(tbHwnd, out uint pid);
                if (tid != 0 && pid != 0 && pid != (uint)Environment.ProcessId)
                    desiredThreads.Add((pid, tid));
            }

            if (_hookedTaskbarThreads.SetEquals(desiredThreads))
                return;

            foreach (IntPtr h in _hookTaskbarLocations)
            {
                if (h != IntPtr.Zero) UnhookWinEvent(h);
            }
            _hookTaskbarLocations.Clear();
            _hookedTaskbarThreads.Clear();

            foreach (var (pid, tid) in desiredThreads)
            {
                IntPtr hook = SetWinEventHook(
                    EVENT_OBJECT_LOCATIONCHANGE,
                    EVENT_OBJECT_LOCATIONCHANGE,
                    IntPtr.Zero,
                    _winEventProc,
                    pid,
                    tid,
                    WINEVENT_HOOK_FLAGS);
                if (hook != IntPtr.Zero)
                {
                    _hookTaskbarLocations.Add(hook);
                    _hookedTaskbarThreads.Add((pid, tid));
                }
            }
        }

        public static void RefreshForegroundLocationHook()
        {
            if (_winEventProc == null) return;

            IntPtr fg = GetForegroundWindow();
            uint nextPid = 0;
            uint nextTid = 0;
            if (fg != IntPtr.Zero)
                nextTid = GetWindowThreadProcessId(fg, out nextPid);

            bool shouldHook = fg != IntPtr.Zero &&
                              nextPid != 0 &&
                              nextTid != 0 &&
                              nextPid != (uint)Environment.ProcessId &&
                              !_hookedTaskbarThreads.Contains((nextPid, nextTid));

            if (!shouldHook)
            {
                if (_hookFgLocation != IntPtr.Zero)
                {
                    UnhookWinEvent(_hookFgLocation);
                    _hookFgLocation = IntPtr.Zero;
                }
                _hookedFgHwnd = IntPtr.Zero;
                _hookedFgPid = 0;
                _hookedFgTid = 0;
                return;
            }

            _hookedFgHwnd = fg;
            if (_hookFgLocation != IntPtr.Zero && _hookedFgPid == nextPid && _hookedFgTid == nextTid)
                return;

            if (_hookFgLocation != IntPtr.Zero)
            {
                UnhookWinEvent(_hookFgLocation);
                _hookFgLocation = IntPtr.Zero;
            }

            _hookedFgPid = nextPid;
            _hookedFgTid = nextTid;
            _hookFgLocation = SetWinEventHook(
                EVENT_OBJECT_LOCATIONCHANGE,
                EVENT_OBJECT_LOCATIONCHANGE,
                IntPtr.Zero,
                _winEventProc,
                nextPid,
                nextTid,
                WINEVENT_HOOK_FLAGS);
        }

        private sealed record ActiveDisplayConfigTarget(
            string HardwareId,
            string ModelLabel,
            bool IsInternal);

        private static bool IsInternalOutputTechnology(uint outputTechnology) =>
            outputTechnology == DISPLAYCONFIG_OUTPUT_TECHNOLOGY_INTERNAL ||
            outputTechnology == DISPLAYCONFIG_OUTPUT_TECHNOLOGY_DISPLAYPORT_EMBEDDED ||
            outputTechnology == DISPLAYCONFIG_OUTPUT_TECHNOLOGY_LVDS;

        private static string ExtractPnpCodeFromDevicePath(string? devicePath)
        {
            if (string.IsNullOrWhiteSpace(devicePath)) return string.Empty;
            string[] parts = devicePath.Split('#', StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length >= 2)
            {
                string candidate = parts[1].Trim();
                if (!string.IsNullOrEmpty(candidate) &&
                    !string.Equals(candidate, "Default_Monitor", StringComparison.OrdinalIgnoreCase))
                {
                    return candidate;
                }
            }
            return string.Empty;
        }

        private static string ExtractInstancePartFromDevicePath(string? devicePath)
        {
            if (string.IsNullOrWhiteSpace(devicePath)) return string.Empty;
            string[] parts = devicePath.Split('#', StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length >= 3)
                return parts[2].Trim().ToLowerInvariant();
            return string.Empty;
        }

        private static Dictionary<string, List<ActiveDisplayConfigTarget>> QueryActiveDisplayConfigTargetsByGdi()
        {
            var map = new Dictionary<string, List<ActiveDisplayConfigTarget>>(StringComparer.OrdinalIgnoreCase);
            try
            {
                DISPLAYCONFIG_PATH_INFO[]? paths = null;
                uint pathCount = 0;
                for (int attempt = 0; attempt < 3; attempt++)
                {
                    int sizeRes = GetDisplayConfigBufferSizes(QDC_ONLY_ACTIVE_PATHS, out pathCount, out uint modeCount);
                    if (sizeRes != ERROR_SUCCESS || pathCount == 0)
                    {
                        paths = null;
                        break;
                    }
                    paths = new DISPLAYCONFIG_PATH_INFO[pathCount];
                    var modes = new DISPLAYCONFIG_MODE_INFO[Math.Max(1u, modeCount)];
                    uint qPaths = pathCount;
                    uint qModes = modeCount;
                    int queryRes = QueryDisplayConfig(QDC_ONLY_ACTIVE_PATHS, ref qPaths, paths, ref qModes, modes, IntPtr.Zero);
                    if (queryRes == ERROR_SUCCESS)
                    {
                        pathCount = qPaths;
                        break;
                    }
                    if (queryRes != ERROR_INSUFFICIENT_BUFFER)
                    {
                        paths = null;
                        break;
                    }
                }

                if (paths == null || pathCount == 0)
                    return map;

                var usedHardwareIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                uint sourceStructSize = (uint)Marshal.SizeOf<DISPLAYCONFIG_SOURCE_DEVICE_NAME>();
                uint targetStructSize = (uint)Marshal.SizeOf<DISPLAYCONFIG_TARGET_DEVICE_NAME>();

                for (int i = 0; i < pathCount; i++)
                {
                    var path = paths[i];
                    var srcName = new DISPLAYCONFIG_SOURCE_DEVICE_NAME
                    {
                        header = new DISPLAYCONFIG_DEVICE_INFO_HEADER
                        {
                            type = DISPLAYCONFIG_DEVICE_INFO_GET_SOURCE_NAME,
                            size = sourceStructSize,
                            adapterId = path.sourceInfo.adapterId,
                            id = path.sourceInfo.id
                        },
                        viewGdiDeviceName = string.Empty
                    };
                    if (DisplayConfigGetDeviceInfo(ref srcName) != ERROR_SUCCESS ||
                        string.IsNullOrWhiteSpace(srcName.viewGdiDeviceName))
                    {
                        continue;
                    }

                    var tgtName = new DISPLAYCONFIG_TARGET_DEVICE_NAME
                    {
                        header = new DISPLAYCONFIG_DEVICE_INFO_HEADER
                        {
                            type = DISPLAYCONFIG_DEVICE_INFO_GET_TARGET_NAME,
                            size = targetStructSize,
                            adapterId = path.targetInfo.adapterId,
                            id = path.targetInfo.id
                        },
                        monitorFriendlyDeviceName = string.Empty,
                        monitorDevicePath = string.Empty
                    };
                    if (DisplayConfigGetDeviceInfo(ref tgtName) != ERROR_SUCCESS)
                        continue;

                    uint outTech = tgtName.outputTechnology != 0 ? tgtName.outputTechnology : path.targetInfo.outputTechnology;
                    bool isInternal = IsInternalOutputTechnology(outTech);
                    bool edidValid = (tgtName.flags & 0x4u) != 0;

                    string pnpCode = ExtractPnpCodeFromDevicePath(tgtName.monitorDevicePath);
                    string instPart = ExtractInstancePartFromDevicePath(tgtName.monitorDevicePath);
                    string friendly = (tgtName.monitorFriendlyDeviceName ?? string.Empty).Trim();

                    string modelLabel;
                    if (!string.IsNullOrEmpty(friendly))
                        modelLabel = friendly;
                    else if (isInternal)
                        modelLabel = L.T("MonitorInternalDefaultName");
                    else if (!string.IsNullOrEmpty(pnpCode))
                        modelLabel = pnpCode.ToUpperInvariant();
                    else if (edidValid)
                        modelLabel = $"{tgtName.edidManufactureId:X4}-{tgtName.edidProductCodeId:X4}";
                    else
                        modelLabel = L.T("MonitorGenericDefaultName");

                    string edidToken = edidValid
                        ? $"{tgtName.edidManufactureId:X4}-{tgtName.edidProductCodeId:X4}"
                        : "NOEDID";
                    string pathToken = !string.IsNullOrEmpty(instPart)
                        ? instPart
                        : (!string.IsNullOrEmpty(pnpCode)
                            ? pnpCode.ToLowerInvariant()
                            : (!string.IsNullOrWhiteSpace(tgtName.monitorDevicePath)
                                ? tgtName.monitorDevicePath.Trim().ToLowerInvariant()
                                : $"tech{outTech}_conn{tgtName.connectorInstance}"));

                    string baseHwId = $"disp:{edidToken}:{pathToken}";
                    string hwId = baseHwId;
                    if (!usedHardwareIds.Add(hwId))
                    {
                        hwId = $"{baseHwId}:conn{tgtName.connectorInstance}";
                        if (!usedHardwareIds.Add(hwId))
                            hwId = $"{baseHwId}:path{i}";
                    }

                    string gdiKey = srcName.viewGdiDeviceName.Trim();
                    if (!map.TryGetValue(gdiKey, out var list))
                    {
                        list = new List<ActiveDisplayConfigTarget>();
                        map[gdiKey] = list;
                    }
                    list.Add(new ActiveDisplayConfigTarget(hwId, modelLabel, isInternal));
                }
            }
            catch
            {
                // Fallback gracefully to Screen enumeration when QueryDisplayConfig is unavailable
            }
            return map;
        }

        public static List<MonitorDisplayInfo> GetConnectedDisplays()
        {
            var screens = Forms.Screen.AllScreens;
            var taskbars = EnumerateTaskbarHandles();
            var cfgByGdi = QueryActiveDisplayConfigTargetsByGdi();
            IntPtr primaryTb = FindWindow("Shell_TrayWnd", null);

            var tbByMonitor = new Dictionary<IntPtr, IntPtr>();
            var tbRects = new List<(IntPtr Hwnd, RECT Rect)>();
            foreach (IntPtr tb in taskbars)
            {
                IntPtr mon = MonitorFromWindow(tb, MONITOR_DEFAULTTONEAREST);
                if (mon != IntPtr.Zero && !tbByMonitor.ContainsKey(mon))
                    tbByMonitor[mon] = tb;
                if (GetWindowRect(tb, out RECT rc))
                    tbRects.Add((tb, rc));
            }

            var displays = new List<MonitorDisplayInfo>();
            var usedNumbers = new HashSet<int>();
            for (int i = 0; i < screens.Length; i++)
            {
                var scr = screens[i];
                int displayNum = ExtractDisplayNumber(scr.DeviceName, i + 1, usedNumbers);
                var center = new POINT
                {
                    X = scr.Bounds.Left + scr.Bounds.Width / 2,
                    Y = scr.Bounds.Top + scr.Bounds.Height / 2
                };
                IntPtr monHandle = MonitorFromPoint(center, MONITOR_DEFAULTTONEAREST);
                IntPtr tbHwnd = IntPtr.Zero;
                if (scr.Primary && primaryTb != IntPtr.Zero)
                {
                    tbHwnd = primaryTb;
                    IntPtr primaryMon = MonitorFromWindow(primaryTb, MONITOR_DEFAULTTONEAREST);
                    if (primaryMon != IntPtr.Zero)
                        monHandle = primaryMon;
                }
                else if (monHandle != IntPtr.Zero && tbByMonitor.TryGetValue(monHandle, out IntPtr matched))
                {
                    tbHwnd = matched;
                }
                else
                {
                    foreach (var (tb, rc) in tbRects)
                    {
                        if (tb == primaryTb && !scr.Primary) continue;
                        int cx = (rc.Left + rc.Right) / 2;
                        int cy = (rc.Top + rc.Bottom) / 2;
                        if (scr.Bounds.Contains(cx, cy))
                        {
                            tbHwnd = tb;
                            break;
                        }
                    }
                }

                string hwId;
                string modelLabel;
                bool isInternal;
                if (cfgByGdi.TryGetValue(scr.DeviceName.Trim(), out var targets) && targets.Count > 0)
                {
                    var chosen = targets[0];
                    hwId = chosen.HardwareId;
                    modelLabel = chosen.ModelLabel;
                    isInternal = chosen.IsInternal;
                }
                else
                {
                    string gdiNorm = scr.DeviceName.Trim().ToLowerInvariant();
                    hwId = $"virtual:{gdiNorm}";
                    isInternal = false;
                    modelLabel = L.T("MonitorGenericDefaultName");
                }

                displays.Add(new MonitorDisplayInfo(displayNum, scr.DeviceName, hwId, modelLabel, isInternal, scr.Primary, monHandle, tbHwnd));
            }

            displays.Sort((a, b) => a.DisplayNumber.CompareTo(b.DisplayNumber));
            RefreshCachedTaskbarHandles(displays);
            return displays;
        }

        public static uint GetMonitorEffectiveDpi(IntPtr monitorHandle, IntPtr taskbarHwnd = default)
        {
            try
            {
                if (monitorHandle != IntPtr.Zero &&
                    GetDpiForMonitor(monitorHandle, MDT_EFFECTIVE_DPI, out uint dpiX, out uint _) == 0 &&
                    dpiX > 0)
                {
                    return dpiX;
                }
            }
            catch
            {
                // Fallback to window/system DPI if GetDpiForMonitor is unavailable
            }

            if (taskbarHwnd != IntPtr.Zero)
            {
                uint tbDpi = GetDpiForWindow(taskbarHwnd);
                if (tbDpi > 0) return tbDpi;
            }

            uint sysDpi = GetDpiForSystem();
            return sysDpi > 0 ? sysDpi : 96;
        }

        public static bool IsDisplayConnected(string? hardwareId)
        {
            if (string.IsNullOrWhiteSpace(hardwareId)) return false;
            string needle = hardwareId.Trim();
            foreach (var d in GetConnectedDisplays())
            {
                if (string.Equals(d.HardwareId, needle, StringComparison.OrdinalIgnoreCase))
                    return true;
            }
            return false;
        }

        public static void MigrateLegacyMonitorTarget(AppConfig config)
        {
            if (string.IsNullOrWhiteSpace(config.TaskbarMonitorTarget))
                return;

            string legacyRaw = config.TaskbarMonitorTarget;
            config.TaskbarMonitorTarget = string.Empty;

            if (!string.IsNullOrWhiteSpace(config.PreferredDisplayId))
            {
                try { config.Save(); } catch { }
                return;
            }

            int? legacyNum = AppConfig.ParseLegacyMonitorTargetNumber(legacyRaw);
            if (legacyNum.HasValue)
            {
                var displays = GetConnectedDisplays();
                foreach (var d in displays)
                {
                    if (d.DisplayNumber == legacyNum.Value)
                    {
                        config.PreferredDisplayId = d.HardwareId;
                        config.PreferredDisplayLabel = d.ModelLabel;
                        config.TemporaryFallbackToPrimary = false;
                        break;
                    }
                }
            }

            try { config.Save(); } catch { }
        }

        public static List<MonitorDisplayInfo> ResolveTargetDisplays(AppConfig config, out bool clearedTemporaryFallback)
        {
            clearedTemporaryFallback = false;
            var displays = GetConnectedDisplays();
            var withTaskbar = new List<MonitorDisplayInfo>();
            foreach (var d in displays)
            {
                if (d.TaskbarHwnd != IntPtr.Zero)
                    withTaskbar.Add(d);
            }
            if (withTaskbar.Count == 0)
                return withTaskbar;

            string prefId = (config.PreferredDisplayId ?? string.Empty).Trim();
            if (!string.IsNullOrEmpty(prefId))
            {
                foreach (var d in withTaskbar)
                {
                    if (string.Equals(d.HardwareId, prefId, StringComparison.OrdinalIgnoreCase))
                    {
                        if (!string.IsNullOrWhiteSpace(d.ModelLabel) &&
                            !string.Equals(config.PreferredDisplayLabel, d.ModelLabel, StringComparison.Ordinal))
                        {
                            config.PreferredDisplayLabel = d.ModelLabel;
                        }
                        if (config.TemporaryFallbackToPrimary)
                        {
                            config.TemporaryFallbackToPrimary = false;
                            clearedTemporaryFallback = true;
                        }
                        return new List<MonitorDisplayInfo> { d };
                    }
                }

                // Preferred external monitor is disconnected: fallback strictly to internal laptop display (or primary), never to a foreign external display
                foreach (var d in withTaskbar)
                {
                    if (d.IsInternal)
                        return new List<MonitorDisplayInfo> { d };
                }
                foreach (var d in withTaskbar)
                {
                    if (d.IsPrimary)
                        return new List<MonitorDisplayInfo> { d };
                }
                return new List<MonitorDisplayInfo> { withTaskbar[0] };
            }

            foreach (var d in withTaskbar)
            {
                if (d.IsPrimary)
                    return new List<MonitorDisplayInfo> { d };
            }
            foreach (var d in withTaskbar)
            {
                if (d.IsInternal)
                    return new List<MonitorDisplayInfo> { d };
            }
            return new List<MonitorDisplayInfo> { withTaskbar[0] };
        }

        private static IntPtr ResolveTaskbarForWindow(Window window, IntPtr explicitTaskbarHwnd)
        {
            if (explicitTaskbarHwnd != IntPtr.Zero && GetWindowRect(explicitTaskbarHwnd, out _))
                return explicitTaskbarHwnd;

            var handle = new WindowInteropHelper(window).Handle;
            if (handle != IntPtr.Zero)
            {
                IntPtr wMon = MonitorFromWindow(handle, MONITOR_DEFAULTTONEAREST);
                if (wMon != IntPtr.Zero)
                {
                    foreach (IntPtr tb in _cachedTaskbarHwnds)
                    {
                        if (GetWindowRect(tb, out _) && MonitorFromWindow(tb, MONITOR_DEFAULTTONEAREST) == wMon)
                            return tb;
                    }
                }
            }
            return FindWindow("Shell_TrayWnd", null);
        }

        private static List<Window> GetAliveTrackedWidgets()
        {
            var result = new List<Window>();
            for (int i = _trackedWidgets.Count - 1; i >= 0; i--)
            {
                if (_trackedWidgets[i].TryGetTarget(out var w))
                    result.Add(w);
                else
                    _trackedWidgets.RemoveAt(i);
            }
            return result;
        }

        private static void TriggerReanchorSequence(bool forceFirstPass)
        {
            try
            {
                if (forceFirstPass)
                    _forceReassertOnNextPass = true;

                bool didLift = EnsureWidgetsAboveTaskbar(GetAliveTrackedWidgets(), allowReshowFallback: false);
                if ((forceFirstPass || didLift) && _reanchorTimer != null)
                {
                    _reanchorTimer.Stop();
                    _reanchorPass = 0;
                    _reanchorTimer.Interval = TimeSpan.FromMilliseconds(120);
                    _reanchorTimer.Start();
                }
            }
            catch
            {
                // Ignore transient Win32 errors during shell transitions
            }
        }

        private static void RunDisplayTopologyUpdate()
        {
            GetConnectedDisplays();
            DisplayTopologyChanged?.Invoke();
            FullscreenOrGeometryChanged?.Invoke(true);
        }

        private static void ScheduleDisplayTopologyUpdate(Dispatcher dispatcher)
        {
            if (_displayTopologyTimer == null)
            {
                _displayTopologyTimer = new DispatcherTimer(DispatcherPriority.Normal, dispatcher);
                _displayTopologyTimer.Tick += (_, _) =>
                {
                    try
                    {
                        RunDisplayTopologyUpdate();
                    }
                    catch
                    {
                        // Ignore transient errors while display topology settles
                    }

                    if (_displayTopologyPass == 0 && _displayTopologyTimer != null)
                    {
                        _displayTopologyPass = 1;
                        _displayTopologyTimer.Interval = TimeSpan.FromMilliseconds(350);
                    }
                    else if (_displayTopologyPass == 1 && _displayTopologyTimer != null)
                    {
                        _displayTopologyPass = 2;
                        _displayTopologyTimer.Interval = TimeSpan.FromMilliseconds(600);
                    }
                    else if (_displayTopologyPass == 2 && _displayTopologyTimer != null)
                    {
                        _displayTopologyPass = 3;
                        _displayTopologyTimer.Interval = TimeSpan.FromMilliseconds(1100);
                    }
                    else
                    {
                        _displayTopologyTimer?.Stop();
                    }
                };
            }

            _displayTopologyTimer.Stop();
            _displayTopologyPass = 0;
            _displayTopologyTimer.Interval = TimeSpan.FromMilliseconds(150);
            _displayTopologyTimer.Start();
        }

        private static void OnDisplaySettingsChanged(object? sender, EventArgs e)
        {
            var dispatcher = Application.Current?.Dispatcher;
            if (dispatcher == null) return;

            dispatcher.BeginInvoke(() =>
            {
                try
                {
                    DisplaySettingsChangedImmediate?.Invoke();
                    ScheduleDisplayTopologyUpdate(dispatcher);
                }
                catch
                {
                    // Ignore transient errors while display topology settles
                }
            });
        }

        private static IntPtr OnWidgetWindowProc(IntPtr hwnd, int msg, IntPtr wParam, IntPtr lParam, ref bool handled)
        {
            try
            {
                if (_taskbarCreatedMsg != 0 && (uint)msg == _taskbarCreatedMsg)
                {
                    RunDisplayTopologyUpdate();
                    if (Application.Current?.Dispatcher is Dispatcher dispatcher)
                        ScheduleDisplayTopologyUpdate(dispatcher);
                }
            }
            catch
            {
                // Ignore transient errors when Explorer taskbar restarts
            }
            return IntPtr.Zero;
        }

        public static void EnsureDisplayEventsSubscribed()
        {
            if (!_displayEventsSubscribed)
            {
                SystemEvents.DisplaySettingsChanged += OnDisplaySettingsChanged;
                _displayEventsSubscribed = true;
            }
        }

        public static void EnsureTaskbarCreatedHook(Window widget)
        {
            var handle = new WindowInteropHelper(widget).Handle;
            if (handle == IntPtr.Zero) return;
            if (_widgetHwndSource != null && !_widgetHwndSource.IsDisposed)
                return;
            if (_widgetHwndSource != null)
            {
                try { _widgetHwndSource.RemoveHook(OnWidgetWindowProc); } catch { }
                _widgetHwndSource = null;
                _taskbarHookedHwnd = IntPtr.Zero;
            }
            if (_taskbarCreatedMsg == 0)
                _taskbarCreatedMsg = RegisterWindowMessage("TaskbarCreated");
            _widgetHwndSource = HwndSource.FromHwnd(handle);
            if (_widgetHwndSource != null)
            {
                _widgetHwndSource.AddHook(OnWidgetWindowProc);
                _taskbarHookedHwnd = handle;
            }
        }

        public static void DetachTaskbarCreatedHook(Window widget)
        {
            var handle = new WindowInteropHelper(widget).Handle;
            if (handle != IntPtr.Zero && _taskbarHookedHwnd == handle && _widgetHwndSource != null)
            {
                try { _widgetHwndSource.RemoveHook(OnWidgetWindowProc); } catch { }
                _widgetHwndSource = null;
                _taskbarHookedHwnd = IntPtr.Zero;
            }
        }

        public static void InstallForegroundZOrderHooks(IEnumerable<Window> widgets)
        {
            _trackedWidgets.Clear();
            Window? firstWidget = null;
            foreach (var w in widgets)
            {
                _trackedWidgets.Add(new WeakReference<Window>(w));
                firstWidget ??= w;
            }

            GetConnectedDisplays();
            EnsureDisplayEventsSubscribed();

            if (firstWidget != null && (_widgetHwndSource == null || _widgetHwndSource.IsDisposed))
                EnsureTaskbarCreatedHook(firstWidget);

            var dispatcher = firstWidget?.Dispatcher ?? Application.Current?.Dispatcher;
            if (dispatcher != null && _reanchorTimer == null)
            {
                _reanchorTimer = new DispatcherTimer(DispatcherPriority.Normal, dispatcher)
                {
                    Interval = TimeSpan.FromMilliseconds(80)
                };
                _reanchorTimer.Tick += (_, _) =>
                {
                    try
                    {
                        EnsureWidgetsAboveTaskbar(GetAliveTrackedWidgets(), allowReshowFallback: false);
                    }
                    catch
                    {
                        // Ignore transient Z-order errors
                    }

                    if (_reanchorPass == 0 && _reanchorTimer != null)
                    {
                        _reanchorPass = 1;
                        _reanchorTimer.Interval = TimeSpan.FromMilliseconds(220);
                    }
                    else if (_reanchorPass == 1 && _reanchorTimer != null)
                    {
                        _reanchorPass = 2;
                        _reanchorTimer.Interval = TimeSpan.FromMilliseconds(480);
                    }
                    else if (_reanchorPass == 2 && _reanchorTimer != null)
                    {
                        _reanchorPass = 3;
                        _reanchorTimer.Interval = TimeSpan.FromMilliseconds(950);
                    }
                    else
                    {
                        _reanchorTimer?.Stop();
                    }
                };
            }

            if (dispatcher != null && _shellWatchTimer == null)
            {
                _shellWatchTimer = new DispatcherTimer(DispatcherPriority.Normal, dispatcher)
                {
                    Interval = TimeSpan.FromMilliseconds(180)
                };
                _shellWatchTimer.Tick += (_, _) =>
                {
                    try
                    {
                        _shellWatchTicks++;
                        bool shellOpen = IsShellOverlayOpen();
                        if (!shellOpen || _shellWatchTicks > 160)
                        {
                            _shellWatchTimer?.Stop();
                            _shellWatchTicks = 0;
                            bool justClosed = _wasShellOverlayOpen && !shellOpen;
                            _wasShellOverlayOpen = shellOpen;
                            if (justClosed)
                            {
                                TriggerReanchorSequence(forceFirstPass: true);
                            }
                        }
                    }
                    catch
                    {
                        _shellWatchTimer?.Stop();
                        _shellWatchTicks = 0;
                    }
                };
            }

            if (_winEventProc != null) return;

            _winEventProc = (_, eventType, hwnd, idObject, idChild, _, _) =>
            {
                try
                {
                    if (eventType == EVENT_OBJECT_LOCATIONCHANGE)
                    {
                        if (idObject != 0 || idChild != 0 || hwnd == IntPtr.Zero)
                            return;
                        bool isTaskbarOrTray = _cachedTaskbarHwnds.Contains(hwnd) || _cachedRightAnchorHwnds.Contains(hwnd);
                        if (!isTaskbarOrTray)
                        {
                            IntPtr fg = GetForegroundWindow();
                            if (hwnd != fg)
                                return;
                            GetWindowThreadProcessId(hwnd, out uint locPid);
                            if (locPid == (uint)Environment.ProcessId)
                                return;
                        }

                        FullscreenOrGeometryChanged?.Invoke(isTaskbarOrTray);
                        return;
                    }

                    if (ExternalInteractionDetected != null &&
                        hwnd != IntPtr.Zero &&
                        (eventType == EVENT_SYSTEM_FOREGROUND ||
                         eventType == EVENT_SYSTEM_MENUSTART ||
                         eventType == EVENT_SYSTEM_CAPTURESTART ||
                         (eventType == EVENT_OBJECT_FOCUS && idObject == 0 && idChild == 0)))
                    {
                        GetWindowThreadProcessId(hwnd, out uint extPid);
                        if (extPid != 0 && extPid != (uint)Environment.ProcessId)
                        {
                            ExternalInteractionDetected.Invoke(hwnd);
                        }
                    }

                    if (eventType == EVENT_SYSTEM_FOREGROUND)
                    {
                        RefreshForegroundLocationHook();
                    }
                    else if (eventType == EVENT_OBJECT_FOCUS)
                    {
                        if (idObject != 0 || idChild != 0 || hwnd == IntPtr.Zero)
                            return;
                        if (!_wasShellOverlayOpen && !IsTaskbarOrChild(hwnd))
                            return;
                    }
                    else if (eventType == EVENT_OBJECT_CLOAKED || eventType == EVENT_OBJECT_UNCLOAKED)
                    {
                        if (idObject != 0 || idChild != 0 || hwnd == IntPtr.Zero)
                            return;
                        IntPtr fg = GetForegroundWindow();
                        if (!_wasShellOverlayOpen && !IsShellOverlayWindow(hwnd) && hwnd != fg)
                            return;
                    }

                    FullscreenOrGeometryChanged?.Invoke(false);

                    bool anyVisible = false;
                    foreach (var w in GetAliveTrackedWidgets())
                    {
                        if (w.IsVisible)
                        {
                            anyVisible = true;
                            break;
                        }
                    }
                    if (!anyVisible)
                        return;

                    bool shellOpen = IsShellOverlayOpen();
                    if (shellOpen)
                    {
                        _wasShellOverlayOpen = true;
                        _shellWatchTicks = 0;
                        if (_shellWatchTimer != null && !_shellWatchTimer.IsEnabled)
                            _shellWatchTimer.Start();
                        return;
                    }

                    bool justClosedShell = _wasShellOverlayOpen;
                    _wasShellOverlayOpen = false;
                    _shellWatchTimer?.Stop();
                    _shellWatchTicks = 0;

                    bool isPlainAppSwitch =
                        eventType == EVENT_SYSTEM_FOREGROUND ||
                        eventType == EVENT_SYSTEM_CAPTURESTART ||
                        eventType == EVENT_SYSTEM_CAPTUREEND;
                    if (!justClosedShell && isPlainAppSwitch && !IsTaskbarOrChild(hwnd) && !IsShellOverlayWindow(hwnd))
                    {
                        var aliveWidgets = GetAliveTrackedWidgets();
                        if (NeedsZOrderCorrection(aliveWidgets))
                            EnsureWidgetsAboveTaskbar(aliveWidgets);
                        return;
                    }

                    TriggerReanchorSequence(forceFirstPass: justClosedShell);
                }
                catch
                {
                    // Never allow WinEvent callback exceptions to terminate the WPF message loop
                }
            };

            _hookFg = SetWinEventHook(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookMenuStart = SetWinEventHook(EVENT_SYSTEM_MENUSTART, EVENT_SYSTEM_MENUSTART, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookMenu = SetWinEventHook(EVENT_SYSTEM_MENUEND, EVENT_SYSTEM_MENUEND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookCaptureStart = SetWinEventHook(EVENT_SYSTEM_CAPTURESTART, EVENT_SYSTEM_CAPTURESTART, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookCapture = SetWinEventHook(EVENT_SYSTEM_CAPTUREEND, EVENT_SYSTEM_CAPTUREEND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookMoveSize = SetWinEventHook(EVENT_SYSTEM_MOVESIZEEND, EVENT_SYSTEM_MOVESIZEEND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookDialogEnd = SetWinEventHook(EVENT_SYSTEM_DIALOGEND, EVENT_SYSTEM_DIALOGEND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookSwitch = SetWinEventHook(EVENT_SYSTEM_SWITCHEND, EVENT_SYSTEM_SWITCHEND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookMinStart = SetWinEventHook(EVENT_SYSTEM_MINIMIZESTART, EVENT_SYSTEM_MINIMIZESTART, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookMinEnd = SetWinEventHook(EVENT_SYSTEM_MINIMIZEEND, EVENT_SYSTEM_MINIMIZEEND, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookFocus = SetWinEventHook(EVENT_OBJECT_FOCUS, EVENT_OBJECT_FOCUS, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            _hookCloak = SetWinEventHook(EVENT_OBJECT_CLOAKED, EVENT_OBJECT_UNCLOAKED, IntPtr.Zero, _winEventProc, 0, 0, WINEVENT_HOOK_FLAGS);
            RefreshTaskbarLocationHooks();
            RefreshForegroundLocationHook();
        }

        public static void UninstallHooks()
        {
            _reanchorTimer?.Stop();
            _reanchorTimer = null;
            _shellWatchTimer?.Stop();
            _shellWatchTimer = null;
            _displayTopologyTimer?.Stop();
            _displayTopologyTimer = null;
            if (_widgetHwndSource != null)
            {
                try { _widgetHwndSource.RemoveHook(OnWidgetWindowProc); } catch { }
                _widgetHwndSource = null;
                _taskbarHookedHwnd = IntPtr.Zero;
            }
            if (_displayEventsSubscribed)
            {
                SystemEvents.DisplaySettingsChanged -= OnDisplaySettingsChanged;
                _displayEventsSubscribed = false;
            }
            FullscreenOrGeometryChanged = null;
            DisplayTopologyChanged = null;
            DisplaySettingsChangedImmediate = null;
            ExternalInteractionDetected = null;
            if (_hookFg != IntPtr.Zero) { UnhookWinEvent(_hookFg); _hookFg = IntPtr.Zero; }
            if (_hookMenuStart != IntPtr.Zero) { UnhookWinEvent(_hookMenuStart); _hookMenuStart = IntPtr.Zero; }
            if (_hookMenu != IntPtr.Zero) { UnhookWinEvent(_hookMenu); _hookMenu = IntPtr.Zero; }
            if (_hookCaptureStart != IntPtr.Zero) { UnhookWinEvent(_hookCaptureStart); _hookCaptureStart = IntPtr.Zero; }
            if (_hookCapture != IntPtr.Zero) { UnhookWinEvent(_hookCapture); _hookCapture = IntPtr.Zero; }
            if (_hookMoveSize != IntPtr.Zero) { UnhookWinEvent(_hookMoveSize); _hookMoveSize = IntPtr.Zero; }
            if (_hookDialogEnd != IntPtr.Zero) { UnhookWinEvent(_hookDialogEnd); _hookDialogEnd = IntPtr.Zero; }
            if (_hookSwitch != IntPtr.Zero) { UnhookWinEvent(_hookSwitch); _hookSwitch = IntPtr.Zero; }
            if (_hookMinStart != IntPtr.Zero) { UnhookWinEvent(_hookMinStart); _hookMinStart = IntPtr.Zero; }
            if (_hookMinEnd != IntPtr.Zero) { UnhookWinEvent(_hookMinEnd); _hookMinEnd = IntPtr.Zero; }
            if (_hookFocus != IntPtr.Zero) { UnhookWinEvent(_hookFocus); _hookFocus = IntPtr.Zero; }
            if (_hookFgLocation != IntPtr.Zero) { UnhookWinEvent(_hookFgLocation); _hookFgLocation = IntPtr.Zero; }
            if (_hookCloak != IntPtr.Zero) { UnhookWinEvent(_hookCloak); _hookCloak = IntPtr.Zero; }
            foreach (IntPtr h in _hookTaskbarLocations)
            {
                if (h != IntPtr.Zero) UnhookWinEvent(h);
            }
            _hookTaskbarLocations.Clear();
            _hookedTaskbarThreads.Clear();
            _hookedFgHwnd = IntPtr.Zero;
            _hookedFgPid = 0;
            _hookedFgTid = 0;
            _winEventProc = null;
        }

        private static bool IsTaskbarAboveWidget(IntPtr widgetHwnd, IntPtr taskbarHwnd)
        {
            IntPtr cur = widgetHwnd;
            int guard = 0;
            while (cur != IntPtr.Zero && guard++ < 4096)
            {
                cur = GetWindow(cur, GW_HWNDPREV);
                if (cur == taskbarHwnd)
                    return true;
            }
            return false;
        }

        private static bool NeedsZOrderCorrection(IEnumerable<Window> widgets)
        {
            foreach (var w in widgets)
            {
                if (w == null || !w.IsVisible) continue;
                var h = new WindowInteropHelper(w).Handle;
                if (h == IntPtr.Zero) continue;
                if (!IsWindowVisible(h)) return true;
                if ((GetWindowLong(h, GWL_EXSTYLE) & WS_EX_TOPMOST) == 0) return true;
                IntPtr tb = ResolveTaskbarForWindow(w, w is TaskbarWidgetWindow tw ? tw.TargetTaskbarHwnd : default);
                if (tb != IntPtr.Zero && IsTaskbarAboveWidget(h, tb)) return true;
            }
            return false;
        }

        public static bool EnsureWidgetsAboveTaskbar(IEnumerable<Window> widgets, bool allowReshowFallback = false)
        {
            if (_isEnsuringAboveTaskbar) return false;
            _isEnsuringAboveTaskbar = true;
            bool liftedAny = false;
            try
            {
                if (IsShellOverlayOpen())
                {
                    _wasShellOverlayOpen = true;
                    _shellWatchTicks = 0;
                    if (_shellWatchTimer != null && !_shellWatchTimer.IsEnabled)
                        _shellWatchTimer.Start();
                    return false;
                }

                bool justClosedShell = _wasShellOverlayOpen;
                _wasShellOverlayOpen = false;
                _shellWatchTimer?.Stop();
                _shellWatchTicks = 0;

                bool forceReassert = _forceReassertOnNextPass || justClosedShell;
                _forceReassertOnNextPass = false;

                const uint flags = SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER;
                var grouped = new Dictionary<IntPtr, List<(Window Win, IntPtr Handle, bool WasHidden)>>();
                foreach (var w in widgets)
                {
                    if (w == null || !w.IsVisible) continue;
                    var h = new WindowInteropHelper(w).Handle;
                    if (h == IntPtr.Zero) continue;
                    bool wasHidden = !IsWindowVisible(h);
                    if (wasHidden)
                    {
                        ShowWindow(h, SW_SHOWNOACTIVATE);
                        liftedAny = true;
                    }
                    IntPtr tb = ResolveTaskbarForWindow(w, w is TaskbarWidgetWindow tw ? tw.TargetTaskbarHwnd : default);
                    if (!grouped.TryGetValue(tb, out var list))
                    {
                        list = new List<(Window Win, IntPtr Handle, bool WasHidden)>();
                        grouped[tb] = list;
                    }
                    list.Add((w, h, wasHidden));
                }

                foreach (var kv in grouped)
                {
                    IntPtr tbHwnd = kv.Key;
                    var items = kv.Value;
                    bool anyNeedsLift = forceReassert;
                    if (!anyNeedsLift)
                    {
                        for (int i = 0; i < items.Count; i++)
                        {
                            IntPtr h = items[i].Handle;
                            bool lostTop = (GetWindowLong(h, GWL_EXSTYLE) & WS_EX_TOPMOST) == 0;
                            bool belowTb = tbHwnd != IntPtr.Zero && IsTaskbarAboveWidget(h, tbHwnd);
                            if (lostTop || belowTb || items[i].WasHidden)
                            {
                                anyNeedsLift = true;
                                break;
                            }
                        }
                    }
                    if (!anyNeedsLift) continue;

                    liftedAny = true;
                    // Lift all widgets on this taskbar together in one atomic batch
                    for (int i = 0; i < items.Count; i++)
                    {
                        IntPtr h = items[i].Handle;
                        if ((GetWindowLong(h, GWL_EXSTYLE) & WS_EX_TOPMOST) == 0)
                        {
                            items[i].Win.Topmost = true;
                            ConfigureTaskbarOverlayStyles(items[i].Win);
                        }
                        uint swpFlags = flags | (IsWindowVisible(h) ? 0u : SWP_SHOWWINDOW);
                        SetWindowPos(h, HWND_TOPMOST, 0, 0, 0, 0, swpFlags);
                    }

                    if (tbHwnd != IntPtr.Zero)
                    {
                        bool anyStillBelow = false;
                        for (int i = 0; i < items.Count; i++)
                        {
                            if (IsTaskbarAboveWidget(items[i].Handle, tbHwnd))
                            {
                                anyStillBelow = true;
                                break;
                            }
                        }
                        if (anyStillBelow)
                        {
                            IntPtr anchorHandle = items[items.Count - 1].Handle;
                            SetWindowPos(tbHwnd, anchorHandle, 0, 0, 0, 0, flags);
                            for (int i = 0; i < items.Count; i++)
                            {
                                IntPtr h = items[i].Handle;
                                uint swpFlags = flags | (IsWindowVisible(h) ? 0u : SWP_SHOWWINDOW);
                                SetWindowPos(h, HWND_TOPMOST, 0, 0, 0, 0, swpFlags);
                            }
                        }
                    }
                }
            }
            catch
            {
                // Ignore transient Z-order failures if a window is closing
            }
            finally
            {
                _isEnsuringAboveTaskbar = false;
            }
            return liftedAny;
        }

        public static void EnsureWidgetAboveTaskbar(Window window, IntPtr explicitTaskbarHwnd = default, bool allowReshowFallback = true)
        {
            if (_isEnsuringAboveTaskbar) return;
            _isEnsuringAboveTaskbar = true;
            try
            {
                var handle = new WindowInteropHelper(window).Handle;
                if (handle == IntPtr.Zero) return;

                if (IsShellOverlayOpen())
                {
                    _wasShellOverlayOpen = true;
                    _shellWatchTicks = 0;
                    if (_shellWatchTimer != null && !_shellWatchTimer.IsEnabled)
                        _shellWatchTimer.Start();
                    return;
                }

                bool justClosedShell = _wasShellOverlayOpen;
                _wasShellOverlayOpen = false;
                _shellWatchTimer?.Stop();
                _shellWatchTicks = 0;

                bool forceReassert = _forceReassertOnNextPass || justClosedShell;
                _forceReassertOnNextPass = false;

                if (!IsWindowVisible(handle) && window.IsVisible)
                    ShowWindow(handle, SW_SHOWNOACTIVATE);

                IntPtr taskbarHwnd = ResolveTaskbarForWindow(window, explicitTaskbarHwnd);
                bool lostTopMost = (GetWindowLong(handle, GWL_EXSTYLE) & WS_EX_TOPMOST) == 0;
                bool taskbarAbove = taskbarHwnd != IntPtr.Zero && IsTaskbarAboveWidget(handle, taskbarHwnd);
                if (taskbarHwnd == IntPtr.Zero || lostTopMost || taskbarAbove || forceReassert)
                {
                    const uint flags = SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER;
                    SetWindowPos(handle, HWND_TOPMOST, 0, 0, 0, 0, flags | SWP_SHOWWINDOW);
                    if (taskbarHwnd != IntPtr.Zero && (forceReassert || IsTaskbarAboveWidget(handle, taskbarHwnd)))
                    {
                        SetWindowPos(taskbarHwnd, handle, 0, 0, 0, 0, flags);
                        SetWindowPos(handle, HWND_TOPMOST, 0, 0, 0, 0, flags | SWP_SHOWWINDOW);
                    }

                    lostTopMost = (GetWindowLong(handle, GWL_EXSTYLE) & WS_EX_TOPMOST) == 0;
                    if (lostTopMost || (taskbarHwnd != IntPtr.Zero && IsTaskbarAboveTaskbarCheck(handle, taskbarHwnd)))
                    {
                        window.Topmost = false;
                        window.Topmost = true;
                        ConfigureTaskbarOverlayStyles(window);
                        SetWindowPos(handle, HWND_TOPMOST, 0, 0, 0, 0, flags | SWP_SHOWWINDOW);
                        if (taskbarHwnd != IntPtr.Zero)
                            SetWindowPos(taskbarHwnd, handle, 0, 0, 0, 0, flags);
                    }

                    IntPtr fgRoot = GetRootWindowSafe(GetForegroundWindow());
                    _lastReshowByHwnd.TryGetValue(handle, out DateTime lastReshow);
                    if (allowReshowFallback &&
                        taskbarHwnd != IntPtr.Zero &&
                        IsTaskbarAboveWidget(handle, taskbarHwnd) &&
                        (forceReassert || fgRoot != taskbarHwnd) &&
                        (DateTime.UtcNow - lastReshow).TotalMilliseconds >= 2500)
                    {
                        _lastReshowByHwnd[handle] = DateTime.UtcNow;
                        window.Hide();
                        window.Show();
                        if (window.IsVisible && window.Opacity < 0.99)
                            window.Opacity = 1.0;
                        ConfigureTaskbarOverlayStyles(window);
                        var refreshedHandle = new WindowInteropHelper(window).Handle;
                        if (refreshedHandle != IntPtr.Zero)
                        {
                            SetWindowPos(refreshedHandle, HWND_TOPMOST, 0, 0, 0, 0, flags | SWP_SHOWWINDOW);
                            SetWindowPos(taskbarHwnd, refreshedHandle, 0, 0, 0, 0, flags);
                        }
                    }
                }
            }
            catch
            {
                // Ignore transient Z-order failures if a window is closing
            }
            finally
            {
                _isEnsuringAboveTaskbar = false;
            }
        }

        private static bool IsTaskbarAboveTaskbarCheck(IntPtr widgetHwnd, IntPtr taskbarHwnd) =>
            IsTaskbarAboveWidget(widgetHwnd, taskbarHwnd);

        public static void ForceTopMostAboveTaskbar(Window window)
        {
            var handle = new WindowInteropHelper(window).Handle;
            if (handle == IntPtr.Zero) return;
            SetWindowPos(handle, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER | SWP_SHOWWINDOW);
        }

        public static void AllowSetForegroundWindowForProcess(int processId)
        {
            try
            {
                if (processId > 0)
                    AllowSetForegroundWindow(processId);
            }
            catch
            {
                // Ignore foreground allowance failures
            }
        }

        public static void BringWindowToNormalTopNoActivate(Window window)
        {
            try
            {
                var handle = new WindowInteropHelper(window).Handle;
                if (handle == IntPtr.Zero) return;
                SetWindowPos(handle, HWND_TOP, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER);
            }
            catch
            {
                // Ignore transient Z-order failures
            }
        }

        public static bool IsWindowCoveredByForeignWindow(Window window)
        {
            try
            {
                var handle = new WindowInteropHelper(window).Handle;
                if (handle == IntPtr.Zero || !GetWindowRect(handle, out RECT winRect))
                    return false;

                IntPtr cur = handle;
                int guard = 0;
                while (cur != IntPtr.Zero && guard++ < 4096)
                {
                    cur = GetWindow(cur, GW_HWNDPREV);
                    if (cur == IntPtr.Zero || !IsWindowVisible(cur) || IsIconic(cur) || IsWindowCloaked(cur))
                        continue;

                    GetWindowThreadProcessId(cur, out uint pid);
                    if (pid == (uint)Environment.ProcessId)
                        continue;
                    if (_cachedTaskbarHwnds.Contains(cur) || IsTaskbarOrChild(cur))
                        continue;
                    if (!GetWindowRect(cur, out RECT r) || r.Right <= r.Left || r.Bottom <= r.Top)
                        continue;

                    if (r.Left < winRect.Right && r.Right > winRect.Left &&
                        r.Top < winRect.Bottom && r.Bottom > winRect.Top)
                    {
                        return true;
                    }
                }
            }
            catch
            {
                // Ignore transient inspection errors
            }
            return false;
        }

        public static bool IsFullscreenAppActive(IntPtr targetMonitorHandle)
        {
            if (targetMonitorHandle == IntPtr.Zero)
                return false;

            IntPtr fgHwnd = GetForegroundWindow();
            bool fgValidApp = false;
            if (fgHwnd != IntPtr.Zero && IsWindowVisible(fgHwnd) && !IsIconic(fgHwnd))
            {
                if (IsWindowCloaked(fgHwnd))
                    return false;

                GetWindowThreadProcessId(fgHwnd, out uint fgPid);
                if (fgPid == (uint)Environment.ProcessId || IsShellOverlayWindow(fgHwnd) || IsTaskbarOrChild(fgHwnd))
                    return false;

                string cls = GetWindowClassName(fgHwnd);
                string rootCls = GetWindowClassName(GetRootWindowSafe(fgHwnd));
                if (string.Equals(cls, "Progman", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(cls, "WorkerW", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(rootCls, "Progman", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(rootCls, "WorkerW", StringComparison.OrdinalIgnoreCase))
                {
                    return false;
                }
                fgValidApp = true;
            }

            IntPtr fgMon = fgHwnd != IntPtr.Zero ? MonitorFromWindow(fgHwnd, MONITOR_DEFAULTTONEAREST) : IntPtr.Zero;

            if (SHQueryUserNotificationState(out var state) == 0 &&
                (state == QUERY_USER_NOTIFICATION_STATE.QUNS_RUNNING_D3D_FULL_SCREEN ||
                 state == QUERY_USER_NOTIFICATION_STATE.QUNS_PRESENTATION_MODE))
            {
                if (fgHwnd == IntPtr.Zero || fgMon == IntPtr.Zero || fgMon == targetMonitorHandle)
                    return true;
            }

            if (!fgValidApp || fgMon != targetMonitorHandle)
                return false;

            var mi = new MONITORINFO { cbSize = Marshal.SizeOf<MONITORINFO>() };
            if (GetMonitorInfo(fgMon, ref mi) && GetWindowRect(fgHwnd, out RECT fgRect))
            {
                return fgRect.Left <= mi.rcMonitor.Left + 1 &&
                       fgRect.Top <= mi.rcMonitor.Top + 1 &&
                       fgRect.Right >= mi.rcMonitor.Right - 1 &&
                       fgRect.Bottom >= mi.rcMonitor.Bottom - 1;
            }

            return false;
        }

        public static bool IsWindowsTaskbarDark()
        {
            try
            {
                using var key = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize");
                object? val = key?.GetValue("SystemUsesLightTheme");
                if (val is int intVal) return intVal == 0;
            }
            catch { }
            return true;
        }

        public static bool TryGetTaskbarMetricsPhysical(
            IntPtr taskbarHwnd,
            IntPtr targetMonitorHandle,
            out int taskbarLeftPhys,
            out int taskbarTopPhys,
            out int taskbarRightPhys,
            out int taskbarBottomPhys,
            out int rightAnchorLeftPhys,
            out double tbScale)
        {
            taskbarLeftPhys = 0;
            taskbarTopPhys = 0;
            taskbarRightPhys = 0;
            taskbarBottomPhys = 0;
            rightAnchorLeftPhys = 0;
            tbScale = 1.0;

            if (taskbarHwnd == IntPtr.Zero || !GetWindowRect(taskbarHwnd, out RECT rect))
                return false;

            IntPtr mon = targetMonitorHandle != IntPtr.Zero
                ? targetMonitorHandle
                : MonitorFromWindow(taskbarHwnd, MONITOR_DEFAULTTONEAREST);
            uint dpi = GetMonitorEffectiveDpi(mon, taskbarHwnd);
            tbScale = dpi > 0 ? dpi / 96.0 : 1.0;

            taskbarLeftPhys = rect.Left;
            taskbarTopPhys = rect.Top;
            taskbarRightPhys = rect.Right;
            taskbarBottomPhys = rect.Bottom;

            bool isPrimaryTb = string.Equals(GetWindowClassName(taskbarHwnd), "Shell_TrayWnd", StringComparison.OrdinalIgnoreCase);
            IntPtr anchorHwnd = ResolveRightAnchorHwnd(taskbarHwnd, isPrimaryTb);
            if (anchorHwnd != IntPtr.Zero)
                _cachedRightAnchorHwnds.Add(anchorHwnd);

            int fallbackWidthPhys = (int)Math.Round((isPrimaryTb ? 220.0 : 70.0) * tbScale);
            rightAnchorLeftPhys = rect.Right - fallbackWidthPhys;
            if (anchorHwnd != IntPtr.Zero &&
                GetWindowRect(anchorHwnd, out RECT anchorRect) &&
                anchorRect.Right > anchorRect.Left &&
                anchorRect.Left > rect.Left + (int)Math.Round(64 * tbScale) &&
                anchorRect.Right <= rect.Right + 8)
            {
                rightAnchorLeftPhys = anchorRect.Left;
            }
            return true;
        }

        private static bool TryComputeTaskbarAnchorPhysicalPosition(
            Window window,
            IntPtr taskbarHwnd,
            IntPtr targetMonitorHandle,
            TaskbarAlignment alignment,
            int leftOffsetPx,
            int rightOffsetPx,
            out int physLeft,
            out int physTop,
            out int physWidth,
            out int physHeight,
            out double tbScale,
            int siblingOffsetPhysPx = 0,
            int shiftPhysX = 0,
            int shiftPhysY = 0)
        {
            physLeft = 0;
            physTop = 0;
            physWidth = 0;
            physHeight = 0;
            tbScale = 1.0;

            if (taskbarHwnd == IntPtr.Zero || !GetWindowRect(taskbarHwnd, out RECT rect))
                return false;

            IntPtr mon = targetMonitorHandle != IntPtr.Zero
                ? targetMonitorHandle
                : MonitorFromWindow(taskbarHwnd, MONITOR_DEFAULTTONEAREST);
            uint dpi = GetMonitorEffectiveDpi(mon, taskbarHwnd);
            tbScale = dpi > 0 ? dpi / 96.0 : 1.0;

            double visualScaleX = tbScale;
            double visualScaleY = tbScale;
            var ps = PresentationSource.FromVisual(window);
            if (ps?.CompositionTarget != null)
            {
                var transform = ps.CompositionTarget.TransformToDevice;
                if (transform.M11 > 0.1 && double.IsFinite(transform.M11))
                    visualScaleX = transform.M11;
                if (transform.M22 > 0.1 && double.IsFinite(transform.M22))
                    visualScaleY = transform.M22;
            }

            double widgetHeightDip = !double.IsNaN(window.Height) && window.Height > 0
                ? window.Height
                : (!double.IsNaN(window.ActualHeight) && window.ActualHeight > 0 ? window.ActualHeight : 40.0);
            physHeight = Math.Max(1, (int)Math.Round(widgetHeightDip * tbScale, MidpointRounding.AwayFromZero));
            int centerHeight = Math.Abs(visualScaleY - tbScale) < 0.02
                ? physHeight
                : Math.Max(1, (int)Math.Round(widgetHeightDip * visualScaleY, MidpointRounding.AwayFromZero));

            int taskbarHeight = rect.Bottom - rect.Top;
            physTop = rect.Top + Math.Max(0, (taskbarHeight - centerHeight) / 2);

            double widgetWidthDip = !double.IsNaN(window.ActualWidth) && window.ActualWidth > 0
                ? window.ActualWidth
                : 0.0;
            if (widgetWidthDip <= 0)
            {
                window.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity));
                widgetWidthDip = !double.IsNaN(window.DesiredSize.Width) && window.DesiredSize.Width > 0
                    ? window.DesiredSize.Width
                    : 140.0;
            }
            physWidth = Math.Max(1, (int)Math.Round(widgetWidthDip * visualScaleX, MidpointRounding.AwayFromZero));

            double outerMarginDip = window is TaskbarWidgetWindow twMargin
                ? twMargin.CurrentOuterMarginDip
                : WidgetLayoutPolicy.DefaultOuterMarginDip;
            int outerMarginPhys = (int)Math.Round(outerMarginDip * tbScale, MidpointRounding.AwayFromZero);
            int extraMarginPhys = Math.Max(0, outerMarginPhys - (int)Math.Round(1.0 * tbScale, MidpointRounding.AwayFromZero));
            int minLeftPhys = rect.Left + (int)Math.Round(4.0 * tbScale);
            int anchorLeftPhys = rect.Right;
            if (alignment == TaskbarAlignment.Right)
            {
                bool isPrimaryTb = string.Equals(GetWindowClassName(taskbarHwnd), "Shell_TrayWnd", StringComparison.OrdinalIgnoreCase);
                IntPtr anchorHwnd = ResolveRightAnchorHwnd(taskbarHwnd, isPrimaryTb);
                if (anchorHwnd != IntPtr.Zero)
                    _cachedRightAnchorHwnds.Add(anchorHwnd);

                int fallbackWidthPhys = (int)Math.Round((isPrimaryTb ? 220.0 : 70.0) * tbScale);
                anchorLeftPhys = rect.Right - fallbackWidthPhys;
                if (anchorHwnd != IntPtr.Zero &&
                    GetWindowRect(anchorHwnd, out RECT anchorRect) &&
                    anchorRect.Right > anchorRect.Left &&
                    anchorRect.Left > rect.Left + (int)Math.Round(64 * tbScale) &&
                    anchorRect.Right <= rect.Right + 8)
                {
                    anchorLeftPhys = anchorRect.Left;
                }

                int clampedRightPhys = (int)Math.Round(Math.Clamp(rightOffsetPx, 0, 7680) * tbScale);
                physLeft = Math.Max(minLeftPhys - extraMarginPhys, anchorLeftPhys - clampedRightPhys - siblingOffsetPhysPx - physWidth + extraMarginPhys);
            }
            else
            {
                int clampedLeftPhys = (int)Math.Round(Math.Clamp(leftOffsetPx, 0, 7680) * tbScale);
                physLeft = rect.Left + clampedLeftPhys + siblingOffsetPhysPx - extraMarginPhys;
            }

            if (shiftPhysX != 0 || shiftPhysY != 0)
            {
                int minVisLeft = rect.Left + WidgetLayoutPolicy.VerticalEdgeReservePhysPx;
                int maxVisRight = alignment == TaskbarAlignment.Right
                    ? anchorLeftPhys - WidgetLayoutPolicy.VerticalEdgeReservePhysPx
                    : rect.Right - WidgetLayoutPolicy.VerticalEdgeReservePhysPx;
                physLeft = WidgetLayoutPolicy.ClampVisiblePositionPhysPx(
                    physLeft,
                    shiftPhysX,
                    physWidth,
                    outerMarginPhys,
                    minVisLeft,
                    maxVisRight);

                int minVisTop = rect.Top + WidgetLayoutPolicy.VerticalEdgeReservePhysPx;
                int maxVisBottom = rect.Bottom - WidgetLayoutPolicy.VerticalEdgeReservePhysPx;
                physTop = WidgetLayoutPolicy.ClampVisiblePositionPhysPx(
                    physTop,
                    shiftPhysY,
                    centerHeight,
                    outerMarginPhys,
                    minVisTop,
                    maxVisBottom);
            }

            if (window is TaskbarWidgetWindow tw)
            {
                tw.TargetMonitorDpi = dpi;
                tw.AnchoredLeftDip = physLeft / tbScale;
                tw.AnchoredTopDip = physTop / tbScale;
                tw.AnchoredWidthDip = widgetWidthDip;
                tw.AnchoredHeightDip = widgetHeightDip;
                tw.AnchoredMonitorScale = tbScale;
                tw.HasAnchoredBounds = true;
            }

            return true;
        }

        public static void PrePositionForTaskbar(Window window, IntPtr taskbarHwnd, TaskbarAlignment alignment, int leftOffsetPx, int rightOffsetPx, int siblingOffsetPhysPx = 0, int shiftPhysX = 0, int shiftPhysY = 0)
        {
            if (taskbarHwnd == IntPtr.Zero)
                taskbarHwnd = FindWindow("Shell_TrayWnd", null);
            if (taskbarHwnd == IntPtr.Zero) return;

            IntPtr targetMon = window is TaskbarWidgetWindow tw && tw.TargetMonitorHandle != IntPtr.Zero
                ? tw.TargetMonitorHandle
                : MonitorFromWindow(taskbarHwnd, MONITOR_DEFAULTTONEAREST);

            if (TryComputeTaskbarAnchorPhysicalPosition(window, taskbarHwnd, targetMon, alignment, leftOffsetPx, rightOffsetPx, out int physLeft, out int physTop, out int physWidth, out int physHeight, out double _, siblingOffsetPhysPx, shiftPhysX, shiftPhysY))
            {
                uint sysDpi = GetDpiForSystem();
                double sysScale = sysDpi > 0 ? sysDpi / 96.0 : 1.0;
                window.Left = physLeft / sysScale;
                window.Top = physTop / sysScale;

                try
                {
                    var preHandle = new WindowInteropHelper(window).EnsureHandle();
                    if (preHandle != IntPtr.Zero)
                    {
                        SetWindowPos(preHandle, IntPtr.Zero, physLeft, physTop, physWidth, physHeight, SWP_NOZORDER | SWP_NOACTIVATE | SWP_NOOWNERZORDER);
                    }
                }
                catch
                {
                    // Fallback to Left/Top placement if handle pre-creation fails
                }
            }
        }

        public static void AnchorToTaskbar(Window window, IntPtr taskbarHwnd, TaskbarAlignment alignment, int leftOffsetPx, int rightOffsetPx, bool allowReshowFallback = true, int siblingOffsetPhysPx = 0, int shiftPhysX = 0, int shiftPhysY = 0)
        {
            if (taskbarHwnd == IntPtr.Zero)
                taskbarHwnd = ResolveTaskbarForWindow(window, IntPtr.Zero);
            if (taskbarHwnd == IntPtr.Zero) return;

            IntPtr targetMon = window is TaskbarWidgetWindow tw && tw.TargetMonitorHandle != IntPtr.Zero
                ? tw.TargetMonitorHandle
                : MonitorFromWindow(taskbarHwnd, MONITOR_DEFAULTTONEAREST);

            if (!TryComputeTaskbarAnchorPhysicalPosition(window, taskbarHwnd, targetMon, alignment, leftOffsetPx, rightOffsetPx, out int physLeft, out int physTop, out int physWidth, out int physHeight, out double _, siblingOffsetPhysPx, shiftPhysX, shiftPhysY))
                return;

            var handle = new WindowInteropHelper(window).Handle;
            if (handle != IntPtr.Zero)
            {
                bool hasRect = GetWindowRect(handle, out RECT curRect) && curRect.Right > curRect.Left && curRect.Bottom > curRect.Top;
                int curW = hasRect ? (curRect.Right - curRect.Left) : 0;
                int curH = hasRect ? (curRect.Bottom - curRect.Top) : 0;
                bool posChanged = !hasRect || Math.Abs(curRect.Left - physLeft) >= 1 || Math.Abs(curRect.Top - physTop) >= 1;
                bool heightChanged = !hasRect || Math.Abs(curH - physHeight) >= 1;
                bool widthChanged = !hasRect || Math.Abs(curW - physWidth) >= 2;

                if (posChanged || heightChanged || widthChanged)
                {
                    if (heightChanged || widthChanged)
                    {
                        int targetW = widthChanged ? physWidth : curW;
                        int targetH = heightChanged ? physHeight : curH;
                        SetWindowPos(handle, IntPtr.Zero, physLeft, physTop, targetW, targetH, SWP_NOZORDER | SWP_NOACTIVATE | SWP_NOOWNERZORDER);
                    }
                    else
                    {
                        SetWindowPos(handle, IntPtr.Zero, physLeft, physTop, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_NOOWNERZORDER);
                    }
                }
            }

            EnsureWidgetAboveTaskbar(window, taskbarHwnd, allowReshowFallback);
        }

        public static void PositionPopupAboveSource(
            Window popup,
            Window? sourceWidget,
            IntPtr targetMonitorHandle,
            IntPtr targetTaskbarHwnd,
            TaskbarAlignment alignment,
            bool trayOnly)
        {
            if (!popup.IsVisible)
            {
                popup.Opacity = 0;
                popup.Left = -10000;
                popup.Top = -10000;
                popup.Show();
                popup.UpdateLayout();
                popup.Dispatcher.BeginInvoke(DispatcherPriority.Loaded, () =>
                {
                    if (!popup.IsVisible) return;
                    popup.UpdateLayout();
                    ApplyPopupPositionAboveSource(popup, sourceWidget, targetMonitorHandle, targetTaskbarHwnd, alignment, trayOnly);
                    popup.Opacity = 1;
                    popup.Activate();
                });
                return;
            }

            popup.UpdateLayout();
            ApplyPopupPositionAboveSource(popup, sourceWidget, targetMonitorHandle, targetTaskbarHwnd, alignment, trayOnly);
            popup.Opacity = 1;
            popup.Activate();
        }

        public static void ApplyPopupPositionAboveSource(
            Window popup,
            Window? sourceWidget,
            IntPtr targetMonitorHandle,
            IntPtr targetTaskbarHwnd,
            TaskbarAlignment alignment,
            bool trayOnly)
        {
            IntPtr mon = targetMonitorHandle;
            if (mon == IntPtr.Zero && sourceWidget != null)
            {
                var srcHandle = new WindowInteropHelper(sourceWidget).Handle;
                if (srcHandle != IntPtr.Zero)
                    mon = MonitorFromWindow(srcHandle, MONITOR_DEFAULTTONEAREST);
            }

            IntPtr tbHwnd = targetTaskbarHwnd;
            if (tbHwnd == IntPtr.Zero)
                tbHwnd = FindWindow("Shell_TrayWnd", null);
            if (mon == IntPtr.Zero && tbHwnd != IntPtr.Zero)
                mon = MonitorFromWindow(tbHwnd, MONITOR_DEFAULTTONEAREST);

            var mi = new MONITORINFO { cbSize = Marshal.SizeOf<MONITORINFO>() };
            if (mon == IntPtr.Zero || !GetMonitorInfo(mon, ref mi))
            {
                var area = SystemParameters.WorkArea;
                double w = popup.ActualWidth > 0 ? popup.ActualWidth : (!double.IsNaN(popup.Width) && popup.Width > 0 ? popup.Width : 492);
                double h = popup.ActualHeight > 0 ? popup.ActualHeight : (!double.IsNaN(popup.Height) && popup.Height > 0 ? popup.Height : 420);
                popup.Left = Math.Max(6, area.Right - w - 6);
                popup.Top = Math.Max(6, area.Bottom - h - 4);
                return;
            }

            var popHandle = new WindowInteropHelper(popup).Handle;
            if (popHandle == IntPtr.Zero)
                return;

            for (int pass = 0; pass < 2; pass++)
            {
                uint tbDpi = GetMonitorEffectiveDpi(mon, tbHwnd);
                double tbScale = tbDpi > 0 ? tbDpi / 96.0 : 1.0;

                var popSource = PresentationSource.FromVisual(popup);
                double rawScaleX = popSource?.CompositionTarget?.TransformToDevice.M11 ?? tbScale;
                double rawScaleY = popSource?.CompositionTarget?.TransformToDevice.M22 ?? tbScale;
                double scaleX = double.IsFinite(rawScaleX) && rawScaleX > 0.1 ? rawScaleX : tbScale;
                double scaleY = double.IsFinite(rawScaleY) && rawScaleY > 0.1 ? rawScaleY : tbScale;

                int popW = 0;
                int popH = 0;
                if (GetWindowRect(popHandle, out RECT popRect) && popRect.Right > popRect.Left && popRect.Bottom > popRect.Top)
                {
                    popW = popRect.Right - popRect.Left;
                    popH = popRect.Bottom - popRect.Top;
                }
                if (popW <= 0)
                {
                    double dipW = popup.ActualWidth > 0 ? popup.ActualWidth : (!double.IsNaN(popup.Width) ? popup.Width : 480);
                    popW = (int)Math.Round(dipW * scaleX);
                }
                if (popH <= 0)
                {
                    double dipH = popup.ActualHeight > 0 ? popup.ActualHeight : (!double.IsNaN(popup.Height) ? popup.Height : 420);
                    popH = (int)Math.Round(dipH * scaleY);
                }

                int marginX = (int)Math.Round(6 * scaleX);
                int marginY = (int)Math.Round(4 * scaleY);

                int desiredPhysLeft;
                if (trayOnly || sourceWidget == null)
                {
                    desiredPhysLeft = mi.rcWork.Right - popW - marginX;
                }
                else if (alignment == TaskbarAlignment.Right)
                {
                    desiredPhysLeft = mi.rcWork.Right - popW - marginX;
                }
                else
                {
                    // Always open flush to the far left of the target monitor regardless of which widget was clicked
                    desiredPhysLeft = mi.rcWork.Left + (int)Math.Round(4 * scaleX);
                }

                int minLeft = mi.rcWork.Left + (int)Math.Round(4 * scaleX);
                int maxLeft = Math.Max(minLeft, mi.rcWork.Right - popW - marginX);
                int finalLeft = Math.Clamp(desiredPhysLeft, minLeft, maxLeft);

                int minTop = mi.rcWork.Top + marginY;
                int finalTop = Math.Max(minTop, mi.rcWork.Bottom - popH - marginY);

                SetWindowPos(popHandle, IntPtr.Zero, finalLeft, finalTop, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_NOOWNERZORDER);

                if (pass == 0)
                {
                    popup.UpdateLayout();
                    var nextSource = PresentationSource.FromVisual(popup);
                    double nextScaleX = nextSource?.CompositionTarget?.TransformToDevice.M11 ?? scaleX;
                    double nextScaleY = nextSource?.CompositionTarget?.TransformToDevice.M22 ?? scaleY;
                    if (Math.Abs(nextScaleX - scaleX) < 0.01 && Math.Abs(nextScaleY - scaleY) < 0.01)
                        break;
                }
            }
        }

        public static void RepositionPopupTopAboveTaskbar(Window popup, IntPtr targetMonitorHandle, IntPtr targetTaskbarHwnd)
        {
            var popHandle = new WindowInteropHelper(popup).Handle;
            if (popHandle == IntPtr.Zero) return;

            IntPtr mon = targetMonitorHandle;
            if (mon == IntPtr.Zero)
                mon = MonitorFromWindow(popHandle, MONITOR_DEFAULTTONEAREST);

            IntPtr tbHwnd = targetTaskbarHwnd != IntPtr.Zero ? targetTaskbarHwnd : FindWindow("Shell_TrayWnd", null);
            var mi = new MONITORINFO { cbSize = Marshal.SizeOf<MONITORINFO>() };
            if (mon == IntPtr.Zero || !GetMonitorInfo(mon, ref mi))
                return;

            if (!GetWindowRect(popHandle, out RECT popRect) || popRect.Right <= popRect.Left || popRect.Bottom <= popRect.Top)
                return;

            uint tbDpi = GetMonitorEffectiveDpi(mon, tbHwnd);
            double tbScale = tbDpi > 0 ? tbDpi / 96.0 : 1.0;
            var popSource = PresentationSource.FromVisual(popup);
            double scaleX = popSource?.CompositionTarget?.TransformToDevice.M11 ?? tbScale;
            double scaleY = popSource?.CompositionTarget?.TransformToDevice.M22 ?? tbScale;
            if (!double.IsFinite(scaleX) || scaleX <= 0.1) scaleX = tbScale;
            if (!double.IsFinite(scaleY) || scaleY <= 0.1) scaleY = tbScale;

            int popW = popRect.Right - popRect.Left;
            int popH = popRect.Bottom - popRect.Top;
            int marginX = (int)Math.Round(6 * scaleX);
            int marginY = (int)Math.Round(4 * scaleY);

            int minLeft = mi.rcWork.Left + (int)Math.Round(4 * scaleX);
            int maxLeft = Math.Max(minLeft, mi.rcWork.Right - popW - marginX);
            int finalLeft = Math.Clamp(popRect.Left, minLeft, maxLeft);
            int minTop = mi.rcWork.Top + marginY;
            int finalTop = Math.Max(minTop, mi.rcWork.Bottom - popH - marginY);

            if (finalLeft != popRect.Left || finalTop != popRect.Top)
            {
                SetWindowPos(popHandle, IntPtr.Zero, finalLeft, finalTop, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_NOOWNERZORDER);
            }
        }

        public static void SetAutoStart(bool enable)
        {
            const string runKeyPath = @"Software\Microsoft\Windows\CurrentVersion\Run";
            using var key = Registry.CurrentUser.OpenSubKey(runKeyPath, true);
            if (key == null) return;
            if (key.GetValue("LibreTaskbar") != null)
                key.DeleteValue("LibreTaskbar", false);
            if (enable)
            {
                string? exePath = Environment.ProcessPath;
                if (!string.IsNullOrEmpty(exePath))
                {
                    string desired = $"\"{exePath}\"";
                    string? current = key.GetValue("LibreBar11") as string;
                    if (!string.Equals(current, desired, StringComparison.OrdinalIgnoreCase))
                        key.SetValue("LibreBar11", desired);
                }
            }
            else
            {
                if (key.GetValue("LibreBar11") != null)
                    key.DeleteValue("LibreBar11", false);
            }
        }

        public static void OpenWindowsTaskbarSettings()
        {
            try
            {
                Process.Start(new ProcessStartInfo("ms-settings:taskbar") { UseShellExecute = true });
            }
            catch
            {
                // Ignore if Windows URI handler is restricted
            }
        }
    }
}
