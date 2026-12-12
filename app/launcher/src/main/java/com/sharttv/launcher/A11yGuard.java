package com.sharttv.launcher;

import android.content.ContentResolver;
import android.content.Context;
import android.provider.Settings;

/**
 * Keeps the HOME-redirect accessibility service armed.
 *
 * <p>This TV unbinds/clears the service when the APK is updated and occasionally after a power
 * cycle (observed on the VH21). Losing it means HOME falls back to launcherx and Shart TV stops
 * being the running launcher. With {@code WRITE_SECURE_SETTINGS} granted once over adb, the launcher
 * can re-arm its own service from {@link BootReceiver} and on every resume; without the grant these
 * methods are harmless no-ops.
 */
public final class A11yGuard {

    public static final String SERVICE = "com.sharttv.launcher/com.sharttv.launcher.HomeRedirectService";
    private static long lastToggle;

    private A11yGuard() {}

    public static boolean isArmed(Context c) {
        try {
            ContentResolver cr = c.getContentResolver();
            String on = Settings.Secure.getString(cr, Settings.Secure.ACCESSIBILITY_ENABLED);
            String list = Settings.Secure.getString(cr, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
            return "1".equals(on) && list != null && list.contains(SERVICE);
        } catch (Throwable t) {
            return false;
        }
    }

    /** Re-arms the redirect when WRITE_SECURE_SETTINGS was granted; returns whether it is healthy. */
    public static boolean ensure(Context c) {
        if (isArmed(c) && HomeRedirectService.connected) return true;
        if (isArmed(c)) {
            // Settings claim the service is enabled but the system is not bound to it (typical right
            // after an APK update). Toggling the component forces a fresh bind.
            rebind(c);
            return false;
        }
        try {
            ContentResolver cr = c.getContentResolver();
            String list = Settings.Secure.getString(cr, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
            if (list == null || list.isEmpty() || "null".equals(list)) list = SERVICE;
            else if (!list.contains(SERVICE)) list = list + ":" + SERVICE;
            Settings.Secure.putString(cr, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, list);
            Settings.Secure.putString(cr, Settings.Secure.ACCESSIBILITY_ENABLED, "1");
            return isArmed(c);
        } catch (Throwable t) {
            return false;
        }
    }

    /** Remove-then-re-add the service so AccessibilityManagerService creates a new binding. */
    public static void rebind(Context c) {
        long now = System.currentTimeMillis();
        if (now - lastToggle < 4000) return;
        lastToggle = now;
        final Context app = c.getApplicationContext();
        try {
            ContentResolver cr = app.getContentResolver();
            String list = Settings.Secure.getString(cr, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
            String without = removeService(list);
            Settings.Secure.putString(cr, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES,
                    without == null || without.isEmpty() ? null : without);
            Settings.Secure.putString(cr, Settings.Secure.ACCESSIBILITY_ENABLED, "0");
        } catch (Throwable t) {
            return;
        }
        new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> {
            try {
                ContentResolver cr = app.getContentResolver();
                String list = Settings.Secure.getString(cr, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
                String add = (list == null || list.isEmpty() || "null".equals(list))
                        ? SERVICE : list + ":" + SERVICE;
                Settings.Secure.putString(cr, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, add);
                Settings.Secure.putString(cr, Settings.Secure.ACCESSIBILITY_ENABLED, "1");
            } catch (Throwable ignored) {
                // no grant; the deploy script does the same toggle over adb
            }
        }, 700);
    }

    private static String removeService(String list) {
        if (list == null) return null;
        StringBuilder b = new StringBuilder();
        for (String s : list.split(":")) {
            if (s.isEmpty() || s.equals(SERVICE)) continue;
            if (b.length() > 0) b.append(':');
            b.append(s);
        }
        return b.toString();
    }
}
