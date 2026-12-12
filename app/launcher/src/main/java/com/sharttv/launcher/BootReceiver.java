package com.sharttv.launcher;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * After a reboot the TV may come up on launcherx with the HOME-redirect service unbound. Re-arm it
 * (when WRITE_SECURE_SETTINGS was granted) and try to bring Shart TV forward; the redirect then
 * keeps HOME here. Starting an activity from BOOT_COMPLETED may be denied by Android 12 background
 * launch rules — that is fine, the redirect handles it once launcherx draws.
 */
public class BootReceiver extends BroadcastReceiver {

    @Override public void onReceive(Context c, Intent intent) {
        if (intent == null) return;
        if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) {
            // An update is exactly when this TV drops the accessibility binding; toggle it back.
            A11yGuard.ensure(c);
            return;
        }
        if (!Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) return;
        A11yGuard.ensure(c);
        try {
            Intent home = new Intent(c, LauncherActivity.class)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                            | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
                            | Intent.FLAG_ACTIVITY_NO_ANIMATION);
            c.startActivity(home);
        } catch (Throwable ignored) {
            // background launch restrictions; the accessibility redirect still takes over on HOME
        }
    }
}
