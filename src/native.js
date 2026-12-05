// Satu pintu ke plugin Capacitor.
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { BackgroundGeolocation } from '@capgo/background-geolocation';

export const isNative = Capacitor.isNativePlatform();
export { App, LocalNotifications, Filesystem, Directory, Encoding, Share, BackgroundGeolocation, SystemBars, SystemBarsStyle };
