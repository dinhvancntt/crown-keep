// Rewarded ads (AdMob) for the native app. In the browser there is no AdMob, so a short fake "ad" is shown instead.
import { Capacitor } from '@capacitor/core';
import {
  AdMob, AdmobConsentStatus, BannerAdPluginEvents, BannerAdPosition, BannerAdSize,
} from '@capacitor-community/admob';

/** Set by scripts/build.mjs: true only when built with REAL_ADS=1 (the Play Store release workflow). */
declare const __REAL_ADS__: boolean;
/**
 * true  = Google's TEST ads (all debug/test builds - safe on your own phone).
 * false = real ads from the Crown Keep AdMob account (release build only). Never tap real ads on your own device.
 * The AdMob App ID lives in android/app/src/main/res/values/strings.xml (admob_app_id).
 */
const USE_TEST_ADS = !__REAL_ADS__;

/**
 * Real ad units from the Crown Keep AdMob app (Android). Empty until the AdMob app is created:
 * while empty, even REAL_ADS builds fall back to Google's test units (never Snack Hero's units).
 * Also set admob_app_id in android/app/src/main/res/values/strings.xml.
 */
const REAL_UNITS = {
  rewarded: '',
  banner: '',
};
/** Google's official TEST ad unit ids. */
const TEST_UNITS = {
  android: { rewarded: 'ca-app-pub-3940256099942544/5224354917', banner: 'ca-app-pub-3940256099942544/9214589741' },
  ios: { rewarded: 'ca-app-pub-3940256099942544/1712485313', banner: 'ca-app-pub-3940256099942544/2435281174' },
};
function unitId(kind: 'rewarded' | 'banner'): string {
  const ios = Capacitor.getPlatform() === 'ios';
  if (USE_TEST_ADS || ios || !REAL_UNITS[kind]) return (ios ? TEST_UNITS.ios : TEST_UNITS.android)[kind];
  return REAL_UNITS[kind];
}

const native = Capacitor.isNativePlatform();
let ready: Promise<boolean> | null = null;
let loaded = false;
let loading: Promise<boolean> | null = null;
/** True where Google requires an in-app way to change ad consent (EEA/UK/CH). A 'privacy-options' window event fires when it turns on. */
let privacyRequired = false;
export const privacyOptionsRequired = () => privacyRequired;

/** Re-open Google's consent form so the player can change their ad choices. */
export async function showPrivacyOptions() {
  if (!native) return;
  try {
    await AdMob.showPrivacyOptionsForm();
  } catch (e) {
    console.warn('Privacy options form failed', e);
  }
}

async function init(): Promise<boolean> {
  if (!native) return true;
  try {
    await AdMob.initialize({ initializeForTesting: USE_TEST_ADS });
    // GDPR / UMP consent (shows a form only where the law requires it).
    let info = await AdMob.requestConsentInfo();
    if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) info = await AdMob.showConsentForm();
    privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED' /* PrivacyOptionsRequirementStatus.REQUIRED (enum not exported) */;
    if (privacyRequired) window.dispatchEvent(new Event('privacy-options'));
    return true;
  } catch (e) {
    console.warn('AdMob init failed', e);
    return false;
  }
}

function preload(): Promise<boolean> {
  if (!native) return Promise.resolve(true);
  if (loaded) return Promise.resolve(true);
  if (loading) return loading;
  const adId = unitId('rewarded');
  loading = AdMob.prepareRewardVideoAd({ adId, isTesting: USE_TEST_ADS })
    .then(() => { loaded = true; return true; })
    .catch((e) => { console.warn('Rewarded ad failed to load', e); return false; })
    .finally(() => { loading = null; });
  return loading;
}

/** Call once at startup: initializes AdMob and preloads the first rewarded ad. */
export function initAds() {
  ready ??= init();
  void ready.then((ok) => { if (ok) { void preload(); void showBanner(); } });
}

/** Tell the page how tall the banner is so the game view and buttons sit above it instead of under it. */
function setBannerHeight(px: number) {
  const root = document.documentElement.style;
  root.setProperty('--ad-h', `${Math.round(px)}px`);
  // Keep a touch-proof gap above the banner so a joystick drag can't slide onto the ad.
  root.setProperty('--ad-gap', px > 0 ? `${BANNER_GAP}px` : '0px');
  if (px > 0 && !document.getElementById('ad-gap')) {
    const gap = document.createElement('div');
    gap.id = 'ad-gap';
    // Swallow touches: nothing in the strip reacts, so a stray finger here does nothing.
    gap.addEventListener('pointerdown', (e) => e.preventDefault());
    document.body.appendChild(gap);
  }
  window.dispatchEvent(new Event('resize'));
}
/** Height (CSS px) of the empty strip between the play area and the banner ad. */
const BANNER_GAP = 28;

/** Banner at the bottom of the screen while playing. In the browser a grey placeholder bar stands in for it. */
async function showBanner() {
  if (!native) {
    const el = document.createElement('div');
    el.id = 'fake-banner';
    el.textContent = 'Banner ad (test)';
    document.body.appendChild(el);
    setBannerHeight(50);
    return;
  }
  try {
    await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (size) => setBannerHeight(size.height));
    await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => setBannerHeight(0));
    await AdMob.showBanner({
      adId: unitId('banner'),
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: USE_TEST_ADS,
    });
  } catch (e) {
    console.warn('Banner failed', e);
    setBannerHeight(0);
  }
}

/** Browser stand-in for an ad so the flow can be tested without a phone. */
function fakeAd(): Promise<boolean> {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.id = 'fake-ad';
    el.innerHTML = '<div>📺 Ad (test)</div><small>3</small>';
    document.body.appendChild(el);
    let n = 3;
    const t = setInterval(() => {
      n--;
      el.querySelector('small')!.textContent = String(n);
      if (n <= 0) { clearInterval(t); el.remove(); resolve(true); }
    }, 700);
  });
}

/** Show a rewarded ad. Resolves true only if the player watched it to the end and earned the reward. */
export async function showRewarded(): Promise<boolean> {
  if (!native) return fakeAd();
  if (!(await (ready ??= init()))) return false;
  if (!(await preload())) return false;
  loaded = false;
  try {
    const reward = await AdMob.showRewardVideoAd();
    return !!reward;
  } catch (e) {
    console.warn('Rewarded ad failed to show', e);
    return false;
  } finally {
    void preload(); // get the next one ready
  }
}
