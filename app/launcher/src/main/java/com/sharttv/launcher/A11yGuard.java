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

    /** Re-arms the redirect when WRITE_SECURE_SETTINGS was granted; returns whether it is armed. */
    public static boolean ensure(Context c) {
        if (isArmed(c)) return true;
        try {
            ContentResolver cr = c.getContentResolver();
            String list = Settings.Secure.getString(cr, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
            if (list == null || list.isEmpty()) list = SERVICE;
            else if (!list.contains(SERVICE)) list = list + ":" + SERVICE;
            Settings.Secure.putString(cr, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, list);
            Settings.Secure.putString(cr, Settings.Secure.ACCESSIBILITY_ENABLED, "1");
            return isArmed(c);
        } catch (Throwable t) {
            return false;
        }
    }
}
